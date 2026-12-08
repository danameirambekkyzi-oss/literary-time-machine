import { useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { Markdown } from '../lib/markdown';
import { AiNotice, CopyButton, Crumbs, ErrorBox, PageHead } from '../components/ui';
import { ChatPanel } from '../components/ChatPanel';
import { useTitle } from '../lib/hooks';
import { useUser } from '../store/UserStore';

const ANALYSIS = [
  ['theme', 'Тема'], ['idea', 'Идея'], ['plot', 'Сюжет'], ['composition', 'Композиция'], ['characters', 'Система персонажей'],
  ['conflict', 'Конфликт'], ['devices', 'Художественные средства'], ['genre', 'Жанр'], ['position', 'Авторская позиция'], ['problems', 'Проблематика'],
] as const;

const SAMPLE = `Белеет парус одинокой
В тумане моря голубом!..
Что ищет он в стране далекой?
Что кинул он в краю родном?..

Играют волны — ветер свищет,
И мачта гнется и скрыпит…
Увы! он счастия не ищет
И не от счастия бежит!

Под ним струя светлей лазури,
Над ним луч солнца золотой…
А он, мятежный, просит бури,
Как будто в бурях есть покой!`;

export function LabPage() {
  useTitle('Литературная лаборатория AI');
  const { update } = useUser();
  const [text, setText] = useState('');
  const [types, setTypes] = useState<string[]>(['theme', 'idea', 'devices']);
  const [mode, setMode] = useState<'brief' | 'detailed'>('brief');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState('');
  const resRef = useRef<HTMLDivElement>(null);

  const toggle = (t: string) => setTypes((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));

  async function run() {
    setError(null);
    if (text.trim().length < 20) return setError('Вставьте текст длиной не менее 20 символов.');
    if (!types.length) return setError('Выберите хотя бы один тип анализа.');
    setLoading(true);
    setResult('');
    try {
      const r = await api<{ text: string }>('/api/analyze', { body: { text, types, mode } });
      setResult(r.text);
      update((s) => ({ ...s, labRuns: s.labRuns + 1 }));
      setTimeout(() => resRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Не удалось выполнить анализ.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <Crumbs items={[{ label: 'Литературная лаборатория AI' }]} />
      <PageHead eyebrow="Кабинет литературоведа" title="Литературная лаборатория AI" lead="Вставьте стихотворение, отрывок прозы или сцену из пьесы — ИИ разберёт тему, идею, композицию, конфликт, систему образов и художественные средства." />
      <div className="container">
        <AiNotice />
        <div className="lab-grid">
          <div className="card">
            <label className="field">
              <span>Текст для анализа</span>
              <textarea className="textarea" style={{ minHeight: 280 }} value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} placeholder="Вставьте литературный текст или фрагмент…" />
            </label>
            <div className="lab-meta">
              <span className="small muted">{text.length.toLocaleString('ru-RU')} / 20 000</span>
              <button className="btn btn-sm btn-ghost" onClick={() => setText(SAMPLE)}>Вставить пример (Лермонтов, «Парус»)</button>
              {text && <button className="btn btn-sm btn-ghost" onClick={() => setText('')}>Очистить</button>}
            </div>
          </div>
          <div className="card">
            <h3>Тип анализа</h3>
            <div className="chips">
              {ANALYSIS.map(([id, label]) => (
                <button key={id} className={`chip ${types.includes(id) ? 'active' : ''}`} onClick={() => toggle(id)} aria-pressed={types.includes(id)}>{types.includes(id) ? '✓ ' : ''}{label}</button>
              ))}
            </div>
            <div className="chips" style={{ marginTop: 10 }}>
              <button className="btn btn-sm btn-ghost" onClick={() => setTypes(ANALYSIS.map(([id]) => id))}>Выбрать все</button>
              <button className="btn btn-sm btn-ghost" onClick={() => setTypes([])}>Снять все</button>
            </div>
            <h3 style={{ marginTop: 22 }}>Режим ответа</h3>
            <div className="chips">
              <button className={`chip ${mode === 'brief' ? 'active' : ''}`} onClick={() => setMode('brief')}>Краткий</button>
              <button className={`chip ${mode === 'detailed' ? 'active' : ''}`} onClick={() => setMode('detailed')}>Подробный</button>
            </div>
            <button className="btn btn-gold btn-lg" style={{ marginTop: 24, width: '100%' }} onClick={run} disabled={loading}>
              {loading ? <><span className="spinner" /> Анализирую…</> : '🔬 Анализировать'}
            </button>
          </div>
        </div>
        {error && <div style={{ marginTop: 20 }}><ErrorBox message={error} onRetry={text.trim().length >= 20 && types.length ? run : undefined} /></div>}
        {loading && (
          <div className="card result-card" style={{ marginTop: 24 }}>
            <div className="skeleton" /><div className="skeleton short" /><div className="skeleton" /><div className="skeleton short" />
          </div>
        )}
        {result && !loading && (
          <div className="card result-card" ref={resRef} style={{ marginTop: 24 }}>
            <div className="result-head">
              <h2>Результат анализа</h2>
              <div className="chips">
                <CopyButton text={result} />
                <button className="btn btn-sm" onClick={run}>↻ Повторить</button>
              </div>
            </div>
            <Markdown text={result} />
            <p className="small muted" style={{ marginTop: 20 }}>Анализ выполнен ИИ. Проверяйте цитаты и выводы по тексту — это основа для собственной работы, а не готовый ответ.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function AssistantPage() {
  useTitle('ИИ-помощник студента');
  return (
    <div className="page">
      <Crumbs items={[{ label: 'ИИ-помощник студента' }]} />
      <PageHead eyebrow="Наставник в библиотеке" title="ИИ-помощник студента" lead="Помогает изучать литературу и русский язык: планы сочинений, пересказы, разбор произведений, подготовка к экзаменам и объяснение сложного простыми словами." />
      <div className="container assistant-grid">
        <div>
          <AiNotice />
          <ChatPanel
            chatId="assistant"
            endpoint="/api/assistant"
            greeting="Здравствуйте! Я ваш помощник по литературе и русскому языку. Могу составить план сочинения, сделать пересказ, объяснить термин, разобрать произведение или подготовить вопросы к экзамену. С чего начнём?"
            avatar={<span className="assistant-ava">🎓</span>}
            speakerName="Помощник студента"
            markdown
            suggestions={[
              'Составь план сочинения по «Отцам и детям»',
              'Кратко перескажи «Грозу» Островского',
              'Объясни простыми словами, что такое «лишний человек»',
              'Составь 10 вопросов для самопроверки по «Евгению Онегину»',
              'Чем метафора отличается от сравнения?',
              'Как подготовиться к экзамену по литературе XIX века?',
            ]}
            placeholder="Задайте учебный вопрос…"
          />
        </div>
        <aside className="card">
          <h3>Что умеет помощник</h3>
          <ul className="fancy-list small">
            <li>Планы сочинений и эссе</li>
            <li>Краткие и подробные пересказы</li>
            <li>Анализ произведений и образов</li>
            <li>Объяснение терминов и правил</li>
            <li>Вопросы и тесты для самопроверки</li>
            <li>Подготовка к ЕГЭ, ЕНТ и сессии</li>
            <li>Проверка текстов на ошибки</li>
          </ul>
          <p className="small muted">Совет: просите «подробно», если нужен развёрнутый ответ, или «кратко» — для шпаргалки.</p>
        </aside>
      </div>
    </div>
  );
}

const LANGS = [
  ['ru', 'Русский'],
  ['kk', 'Қазақша (казахский)'],
  ['en', 'English (английский)'],
] as const;

export function TranslatorPage() {
  useTitle('Литературный переводчик AI');
  const { update } = useUser();
  const [from, setFrom] = useState('ru');
  const [to, setTo] = useState('kk');
  const [style, setStyle] = useState('literary');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<{ translation: string; notes: string; source: string } | null>(null);
  const [compare, setCompare] = useState(true);

  async function run() {
    setError(null);
    if (!text.trim()) return setError('Введите текст для перевода.');
    if (from === to) return setError('Выберите разные языки.');
    setLoading(true);
    try {
      const r = await api<{ translation: string; notes: string }>('/api/translate', { body: { text, from, to, style } });
      setRes({ ...r, source: text });
      update((s) => ({ ...s, translations: s.translations + 1 }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Не удалось выполнить перевод.');
    } finally {
      setLoading(false);
    }
  }
  const swap = () => {
    setFrom(to);
    setTo(from);
    if (res) setText(res.translation);
  };

  return (
    <div className="page">
      <Crumbs items={[{ label: 'Литературный переводчик AI' }]} />
      <PageHead eyebrow="Мост между языками" title="Литературный переводчик AI" lead="Художественный перевод между русским, казахским и английским языками с сохранением смысла, стиля, образности и устойчивых выражений." />
      <div className="container">
        <AiNotice />
        <div className="card">
          <div className="tr-bar">
            <select className="select" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Исходный язык">{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <button className="btn icon-btn" onClick={swap} aria-label="Поменять языки местами" title="Поменять языки">⇄</button>
            <select className="select" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Язык перевода">{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <select className="select" value={style} onChange={(e) => setStyle(e.target.value)} aria-label="Тип перевода">
              <option value="literary">Художественный</option>
              <option value="faithful">Близкий к оригиналу</option>
              <option value="poetic">Поэтический (с ритмом и рифмой)</option>
            </select>
          </div>
          <label className="field" style={{ marginTop: 16 }}>
            <span>Исходный текст</span>
            <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} maxLength={8000} placeholder="Например: «Мороз и солнце; день чудесный!»" />
          </label>
          <div className="lab-meta">
            <span className="small muted">{text.length} / 8000</span>
            <button className="btn btn-sm btn-ghost" onClick={() => { setFrom('ru'); setText('Мороз и солнце; день чудесный!\nЕще ты дремлешь, друг прелестный —\nПора, красавица, проснись:\nОткрой сомкнуты негой взоры\nНавстречу северной Авроры,\nЗвездою севера явись!'); }}>Пример: Пушкин, «Зимнее утро»</button>
            <button className="btn btn-gold" onClick={run} disabled={loading} style={{ marginLeft: 'auto' }}>{loading ? <><span className="spinner" /> Перевожу…</> : '🌐 Перевести'}</button>
          </div>
        </div>
        {error && <div style={{ marginTop: 20 }}><ErrorBox message={error} onRetry={text.trim() ? run : undefined} /></div>}
        {res && !loading && (
          <div className="card result-card" style={{ marginTop: 24 }}>
            <div className="result-head">
              <h2>Перевод</h2>
              <div className="chips">
                <button className={`chip ${compare ? 'active' : ''}`} onClick={() => setCompare((c) => !c)}>⇆ Сравнить с оригиналом</button>
                <CopyButton text={res.translation} label="Копировать перевод" />
              </div>
            </div>
            <div className={compare ? 'compare' : ''}>
              {compare && <div className="compare-col"><div className="small gold">Оригинал</div><div className="pre">{res.source}</div></div>}
              <div className="compare-col"><div className="small gold">Перевод</div><div className="pre">{res.translation}</div></div>
            </div>
            {res.notes && (
              <div style={{ marginTop: 20 }}>
                <h3>Комментарий переводчика</h3>
                <Markdown text={res.notes} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
