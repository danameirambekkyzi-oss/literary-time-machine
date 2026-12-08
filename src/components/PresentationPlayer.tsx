import { useEffect, useMemo, useRef, useState } from 'react';
import type { Character } from '../../shared/types';
import { ApiError, getToken } from '../lib/api';
import { useHealth, useMedia } from '../lib/hooks';
import { useUser } from '../store/UserStore';
import { Portrait } from './Portrait';

type Source = 'file' | 'gemini' | 'browser';

function buildVtt(lines: string[], duration: number) {
  const total = lines.reduce((s, l) => s + l.length, 0);
  let t = 0;
  const fmt = (s: number) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = (s % 60).toFixed(3);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${sec.padStart(6, '0')}`;
  };
  return 'WEBVTT\n\n' + lines.map((l, i) => {
    const d = (l.length / total) * duration;
    const cue = `${i + 1}\n${fmt(t)} --> ${fmt(t + d)}\n${l}\n`;
    t += d;
    return cue;
  }).join('\n');
}

export function PresentationPlayer({ c }: { c: Character }) {
  const media = useMedia();
  const health = useHealth();
  const { update } = useUser();
  const lines = c.presentation.script;
  const video = media?.videos[c.id];
  const audioFile = media?.audio[c.id];

  const [source, setSource] = useState<Source | null>(null);
  const [idx, setIdx] = useState(-1); // -1 — титульная карточка
  const [playing, setPlaying] = useState(false);
  const [loadingLine, setLoadingLine] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subs, setSubs] = useState(true);
  const [frac, setFrac] = useState(0);
  const [vttUrl, setVttUrl] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<number, string>());
  const playingRef = useRef(false);
  const idxRef = useRef(-1);
  const sourceRef = useRef<Source | null>(null);
  playingRef.current = playing;
  idxRef.current = idx;
  sourceRef.current = source;

  const ruVoice = useRef<SpeechSynthesisVoice | null>(null);
  const [browserVoiceOk, setBrowserVoiceOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!('speechSynthesis' in window)) { setBrowserVoiceOk(false); return; }
    const pick = () => {
      const vs = speechSynthesis.getVoices();
      const ru = vs.filter((v) => v.lang?.toLowerCase().startsWith('ru'));
      ruVoice.current = ru.find((v) => /google|natural|premium|milena|yuri|irina|pavel|svetlana|dmitry/i.test(v.name)) || ru[0] || null;
      setBrowserVoiceOk(vs.length ? Boolean(ru.length) : null);
    };
    pick();
    speechSynthesis.addEventListener('voiceschanged', pick);
    return () => speechSynthesis.removeEventListener('voiceschanged', pick);
  }, []);

  // выбор источника по умолчанию
  useEffect(() => {
    if (source || !media || !health) return;
    setSource(audioFile ? 'file' : health.ai && health.tts !== false ? 'gemini' : 'browser');
  }, [media, health, audioFile, source]);

  // остановка при уходе со страницы / смене героя
  useEffect(() => () => stopAll(), [c.id]);
  useEffect(() => () => { cache.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  function stopAll() {
    audioRef.current?.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  async function fetchLine(i: number): Promise<string> {
    const hit = cache.current.get(i);
    if (hit) return hit;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
    const res = await fetch('/api/tts', { method: 'POST', headers, body: JSON.stringify({ characterId: c.id, part: i }) });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(data.error || 'Не удалось синтезировать голос.', res.status);
    }
    const url = URL.createObjectURL(await res.blob());
    cache.current.set(i, url);
    return url;
  }

  function markWatched() {
    update((s) => (s.presentations.includes(c.id) ? s : { ...s, presentations: [...s.presentations, c.id] }));
  }

  async function playLine(i: number) {
    stopAll();
    if (i >= lines.length) {
      setPlaying(false);
      setIdx(lines.length - 1);
      setFrac(1);
      markWatched();
      return;
    }
    setIdx(i);
    setFrac(0);
    setError(null);
    const src = sourceRef.current;
    if (src === 'gemini') {
      try {
        setLoadingLine(true);
        const url = await fetchLine(i);
        if (!playingRef.current || idxRef.current !== i) return;
        const a = audioRef.current!;
        a.src = url;
        a.onended = () => playingRef.current && playLine(i + 1);
        a.ontimeupdate = () => a.duration && setFrac(a.currentTime / a.duration);
        await a.play();
        if (i + 1 < lines.length) fetchLine(i + 1).catch(() => {});
      } catch (e) {
        if ('speechSynthesis' in window) {
          // голос ИИ недоступен — без остановки продолжаем голосом браузера
          sourceRef.current = 'browser';
          setSource('browser');
          setError('Голос ИИ сейчас недоступен — включён голос браузера.');
          playLine(i);
          return;
        }
        setPlaying(false);
        setError(`${(e as Error).message} Включите субтитры, чтобы читать текст.`);
      } finally {
        setLoadingLine(false);
      }
    } else if (src === 'browser') {
      if (!('speechSynthesis' in window)) {
        setPlaying(false);
        setError('Ваш браузер не поддерживает синтез речи. Включите субтитры или используйте голос ИИ.');
        return;
      }
      const u = new SpeechSynthesisUtterance(lines[i]);
      u.lang = 'ru-RU';
      if (ruVoice.current) u.voice = ruVoice.current;
      u.pitch = c.voice.pitch;
      u.rate = c.voice.rate;
      u.onboundary = (ev) => setFrac(Math.min(1, ev.charIndex / lines[i].length));
      u.onend = () => playingRef.current && idxRef.current === i && playLine(i + 1);
      u.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        setPlaying(false);
        setError('Голос браузера недоступен: в системе не найден синтезатор русской речи. Субтитры работают — листайте реплики кнопками ⏮ ⏭ или выберите «Голос ИИ».');
      };
      speechSynthesis.speak(u);
    }
  }

  // файл озвучки целиком: синхронизация субтитров по длине реплик
  const cum = useMemo(() => {
    const total = lines.reduce((s, l) => s + l.length, 0);
    let acc = 0;
    return lines.map((l) => (acc += l.length / total));
  }, [lines]);

  function toggle() {
    if (source === 'file') {
      const a = audioRef.current!;
      if (playing) { a.pause(); setPlaying(false); return; }
      if (!a.src) a.src = audioFile!;
      a.ontimeupdate = () => {
        if (!a.duration) return;
        const p = a.currentTime / a.duration;
        const i = cum.findIndex((x) => p <= x);
        setIdx(i < 0 ? lines.length - 1 : i);
        const prev = i > 0 ? cum[i - 1] : 0;
        setFrac((p - prev) / ((cum[i] ?? 1) - prev));
      };
      a.onended = () => { setPlaying(false); markWatched(); };
      a.play().then(() => setPlaying(true)).catch(() => setError('Не удалось воспроизвести аудиофайл.'));
      return;
    }
    if (playing) {
      setPlaying(false);
      stopAll();
      return;
    }
    setPlaying(true);
    playingRef.current = true;
    const start = idx < 0 || (idx === lines.length - 1 && frac >= 1) ? 0 : idx;
    playLine(start);
  }

  function jump(i: number) {
    if (source === 'file') return;
    const n = Math.max(0, Math.min(lines.length - 1, i));
    if (playing) playLine(n);
    else { stopAll(); setIdx(n); setFrac(0); }
  }

  function changeSource(s: Source) {
    stopAll();
    setPlaying(false);
    setSource(s);
    setError(null);
    if (audioRef.current) audioRef.current.removeAttribute('src');
  }

  // Видео: субтитры WebVTT из сценария
  function onVideoMeta(e: React.SyntheticEvent<HTMLVideoElement>) {
    const d = e.currentTarget.duration;
    if (!d || !isFinite(d)) return;
    const url = URL.createObjectURL(new Blob([buildVtt(lines, d)], { type: 'text/vtt' }));
    setVttUrl(url);
  }

  const progress = idx < 0 ? 0 : ((idx + frac) / lines.length) * 100;

  if (video) {
    return (
      <div className="player">
        <div className="stage video-stage">
          <video controls playsInline preload="metadata" poster={video.poster} onLoadedMetadata={onVideoMeta} onEnded={markWatched}>
            <source src={video.src} />
            {vttUrl && <track kind="subtitles" srcLang="ru" label="Русские субтитры" src={vttUrl} default />}
            Ваш браузер не поддерживает видео.
          </video>
        </div>
        <div className="player-meta"><span className="badge ok">● Видеопрезентация</span><span className="small muted">Русские субтитры включены</span></div>
      </div>
    );
  }

  return (
    <div className="player">
      <div className={`stage ${playing ? 'is-playing' : ''}`}>
        <div className="stage-bg" style={{ background: `radial-gradient(circle at 50% 45%, ${c.palette[1]}, ${c.palette[0]} 55%, #050403)` }}><Portrait c={c} eager fit="contain" /></div>
        <div className="stage-shade" />
        <div className="stage-candle" aria-hidden="true" />
        <div className="letterbox top" /><div className="letterbox bottom" />
        <div className="stage-badge"><span className="badge warn">◉ Аудиопрезентация</span></div>
        {idx < 0 ? (
          <div className="title-card">
            <div className="eyebrow">{c.author} · «{c.work}»</div>
            <h3>{c.name}</h3>
            <p className="small">{c.presentation.setting}</p>
            <button className="btn btn-gold btn-lg" onClick={toggle} disabled={!source}>▶ Увидеть и услышать героя</button>
          </div>
        ) : (
          subs && <div className="subtitle" aria-live="polite"><span>{lines[idx]}</span></div>
        )}
        {loadingLine && <div className="stage-loading"><span className="spinner" /> Голос готовится…</div>}
      </div>

      <div className="player-controls">
        <button className="btn icon-btn" onClick={() => jump(idx - 1)} disabled={source === 'file' || idx <= 0} aria-label="Предыдущая реплика">⏮</button>
        <button className="btn btn-gold icon-btn play" onClick={toggle} disabled={!source} aria-label={playing ? 'Пауза' : 'Воспроизвести'}>{playing ? '❚❚' : '▶'}</button>
        <button className="btn icon-btn" onClick={() => jump(idx + 1)} disabled={source === 'file' || idx >= lines.length - 1} aria-label="Следующая реплика">⏭</button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${progress}%` }} />
          {lines.map((_, i) => (
            <button key={i} className="tick" style={{ left: `${(i / lines.length) * 100}%` }} onClick={() => jump(i)} aria-label={`Реплика ${i + 1}`} />
          ))}
        </div>
        <span className="small muted">{Math.max(0, idx + 1)}/{lines.length}</span>
        <button className={`chip ${subs ? 'active' : ''}`} onClick={() => setSubs((s) => !s)} aria-pressed={subs}>CC Субтитры</button>
      </div>

      <div className="player-meta">
        <label className="small muted" htmlFor={`src-${c.id}`}>Голос:</label>
        <select id={`src-${c.id}`} className="select" style={{ width: 'auto', minHeight: 38 }} value={source ?? ''} onChange={(e) => changeSource(e.target.value as Source)}>
          {audioFile && <option value="file">Студийная запись</option>}
          <option value="gemini" disabled={health ? !health.ai || health.tts === false : true}>Голос ИИ (Gemini TTS){health && (!health.ai || health.tts === false) ? ' — недоступен' : ''}</option>
          <option value="browser">Голос браузера</option>
        </select>
        {source === 'browser' && browserVoiceOk === false && <span className="small" style={{ color: 'var(--err)' }}>В системе нет русского голоса — доступны субтитры.</span>}
      </div>
      {error && <div className="alert alert-err" role="alert" style={{ marginTop: 12 }}>⚠ {error}</div>}
      <p className="small muted" style={{ marginTop: 12 }}>
        Видеоролик с ожившим героем для этой страницы пока не подключён. Сейчас звучит озвученный сценарий от первого лица с русскими субтитрами.
        Видео подключается одной строкой в <code>public/media/manifest.json</code> — плеер переключится на него автоматически.
      </p>
      <audio ref={audioRef} preload="none" hidden />
    </div>
  );
}
