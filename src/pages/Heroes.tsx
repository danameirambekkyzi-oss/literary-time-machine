import { useEffect, useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { characters, characterById } from '../../shared/characters';
import { eraById } from '../data/eras';
import { Portrait } from '../components/Portrait';
import { PresentationPlayer } from '../components/PresentationPlayer';
import { ChatPanel } from '../components/ChatPanel';
import { AiNotice, Crumbs, FavButton, PageHead } from '../components/ui';
import { norm, useTitle } from '../lib/hooks';
import { useUser } from '../store/UserStore';
import NotFound from './NotFound';

const authors = Array.from(new Set(characters.map((c) => c.author)));
const worksList = Array.from(new Set(characters.map((c) => c.work)));
const eraIds = Array.from(new Set(characters.map((c) => c.era)));

export function HeroesPage() {
  useTitle('Ожившие литературные герои');
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const author = sp.get('author') || '';
  const work = sp.get('work') || '';
  const era = sp.get('era') || '';
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n, { replace: true });
  };
  const list = useMemo(
    () => characters.filter((c) => (!q || norm(c.name).includes(norm(q)) || norm(c.shortName).includes(norm(q))) && (!author || c.author === author) && (!work || c.work === work) && (!era || c.era === era)),
    [q, author, work, era],
  );
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Ожившие герои' }]} />
      <PageHead eyebrow="Главный зал музея" title="Ожившие литературные герои" lead="Пять героев русской классики — от Пушкина до Толстого — ждут встречи. Откройте карточку, чтобы увидеть и услышать героя, а затем поговорить с ним." />
      <div className="container">
        <div className="toolbar">
          <input className="input" type="search" placeholder="Поиск по имени героя…" value={q} onChange={(e) => set('q', e.target.value)} aria-label="Поиск по имени" />
          <select className="select" value={author} onChange={(e) => set('author', e.target.value)} aria-label="Фильтр по автору">
            <option value="">Все авторы</option>
            {authors.map((a) => <option key={a}>{a}</option>)}
          </select>
          <select className="select" value={work} onChange={(e) => set('work', e.target.value)} aria-label="Фильтр по произведению">
            <option value="">Все произведения</option>
            {worksList.map((w) => <option key={w} value={w}>«{w}»</option>)}
          </select>
          <select className="select" value={era} onChange={(e) => set('era', e.target.value)} aria-label="Фильтр по эпохе">
            <option value="">Все эпохи</option>
            {eraIds.map((e) => <option key={e} value={e}>{eraById(e)?.name}</option>)}
          </select>
          {(q || author || work || era) && <button className="btn btn-sm btn-ghost" onClick={() => setSp({}, { replace: true })}>Сбросить ✕</button>}
          <span className="small muted" style={{ marginLeft: 'auto' }}>Найдено: {list.length} из {characters.length}</span>
        </div>
        {list.length ? (
          <div className="hero-grid">
            {list.map((c, i) => (
              <Link key={c.id} to={`/heroes/${c.id}`} className="hero-card reveal" style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}>
                <div className="hero-card-img"><Portrait c={c} /></div>
                <div className="hero-card-fav"><FavButton kind="characters" id={c.id} /></div>
                <div className="hero-card-body">
                  <span className="badge">{eraById(c.era)?.name}</span>
                  <h3>{c.name}</h3>
                  <div className="small gold">{c.author}</div>
                  <div className="small muted">«{c.work}»</div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">Героев по такому запросу не найдено. <button className="btn btn-sm" onClick={() => setSp({}, { replace: true })}>Сбросить фильтры</button></div>
        )}
      </div>
    </div>
  );
}

export function HeroDetailPage() {
  const { id = '' } = useParams();
  const c = characterById(id);
  const { update } = useUser();
  useTitle(c?.name ?? 'Герой не найден');
  useEffect(() => {
    if (c) update((s) => (s.visitedCharacters.includes(c.id) ? s : { ...s, visitedCharacters: [...s.visitedCharacters, c.id] }));
  }, [c?.id]);
  if (!c) return <NotFound />;
  const sameWork = characters.filter((x) => x.workId === c.workId && x.id !== c.id);
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Ожившие герои', to: '/heroes' }, { label: c.name }]} />
      <section className="char-hero">
        <div className="char-hero-bg"><Portrait c={c} eager /></div>
        <div className="char-hero-shade" />
        <div className="container char-hero-content">
          <div className="eyebrow">{c.author} · «{c.work}» · {c.year}</div>
          <h1>{c.name}</h1>
          <p className="lead">{c.tagline}</p>
          {c.quote && (
            <blockquote className="char-quote">«{c.quote.text}»<cite>{c.quote.source}</cite></blockquote>
          )}
          <div className="hero-cta">
            <a href="#presentation" className="btn btn-gold btn-lg">▶ Увидеть и услышать героя</a>
            <Link to={`/heroes/${c.id}/chat`} className="btn btn-burgundy btn-lg">💬 Поговорить с героем</Link>
            <FavButton kind="characters" id={c.id} label />
          </div>
        </div>
      </section>

      <div className="container detail-grid">
        <div className="detail-main">
          <section className="block">
            <h2>Биография</h2>
            <p>{c.bio}</p>
          </section>
          <section className="block">
            <h2>Характеристика</h2>
            <p>{c.characteristic}</p>
            <div className="chips">{c.traits.map((t) => <span key={t} className="badge burgundy">{t}</span>)}</div>
          </section>
          <section className="block" id="presentation">
            <h2>Видеопрезентация героя</h2>
            <p className="muted small">Сцена: {c.presentation.setting} Костюм: {c.presentation.costume}</p>
            <PresentationPlayer c={c} />
            <details className="script">
              <summary>Текст презентации</summary>
              {c.presentation.script.map((l, i) => <p key={i}>{l}</p>)}
            </details>
            <div style={{ marginTop: 20 }}>
              <Link to={`/heroes/${c.id}/chat`} className="btn btn-burgundy btn-lg">💬 Поговорить с героем</Link>
            </div>
          </section>
          <section className="block">
            <h2>Жизненные события</h2>
            <ol className="timeline-v">{c.events.map((e) => <li key={e}>{e}</li>)}</ol>
          </section>
          <section className="block">
            <h2>Литературный контекст</h2>
            <p>{c.context}</p>
          </section>
        </div>
        <aside className="detail-side">
          <div className="card">
            <h3>Отношения с персонажами</h3>
            <ul className="relations">{c.relations.map((r) => <li key={r.name}><b>{r.name}</b><span>{r.text}</span></li>)}</ul>
          </div>
          <div className="card">
            <h3>Произведение</h3>
            <p className="small"><b>«{c.work}»</b><br />{c.author}, {c.year}</p>
            <div className="chips">
              <Link to={`/library/${c.workId}`} className="btn btn-sm">📚 В библиотеке</Link>
              <Link to={`/writers/${c.authorId}`} className="btn btn-sm">✒ Об авторе</Link>
              <Link to={`/eras/${c.era}`} className="btn btn-sm">⌛ Эпоха</Link>
            </div>
          </div>
          {sameWork.length > 0 && (
            <div className="card">
              <h3>Из того же произведения</h3>
              <div className="chips">{sameWork.map((x) => <Link key={x.id} to={`/heroes/${x.id}`} className="chip">{x.name}</Link>)}</div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

const SUGGEST: Record<string, string[]> = {
  bazarov: ['Что такое нигилизм?', 'Почему вы спорили с Павлом Петровичем?', 'Вы любили Одинцову?'],
  tatiana: ['Почему вы написали Онегину первой?', 'Почему вы отказали Онегину в финале?', 'Расскажите о своей няне'],
  pechorin: ['Зачем вы похитили Бэлу?', 'Почему вам всегда скучно?', 'Верите ли вы в судьбу?'],
  raskolnikov: ['В чём состояла ваша теория?', 'Почему вы признались?', 'Что для вас значит Соня?'],
  sonya: ['Где вы берёте силы?', 'Почему вы поехали в Сибирь?', 'Как вы относитесь к Родиону?'],
  bolkonsky: ['Что вы поняли под небом Аустерлица?', 'Почему вы не простили Наташу?', 'Что такое настоящая слава?'],
  pierre: ['В чём смысл жизни?', 'Что вы узнали от Каратаева?', 'Зачем вы остались в Москве?'],
  natasha: ['Расскажите о первом бале', 'Как вы увлеклись Анатолем?', 'Что для вас счастье?'],
};

export function HeroChatPage() {
  const { id = '' } = useParams();
  const c = characterById(id);
  useTitle(c ? `Разговор: ${c.name}` : 'Герой не найден');
  if (!c) return <NotFound />;
  const suggestions = SUGGEST[c.id] ?? ['Расскажите о себе', `Что для вас главное в «${c.work}»?`, 'О чём вы больше всего жалеете?'];
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Ожившие герои', to: '/heroes' }, { label: c.name, to: `/heroes/${c.id}` }, { label: 'Разговор' }]} />
      <div className="container chat-page">
        <aside className="chat-side">
          <div className="chat-side-portrait"><Portrait c={c} eager /></div>
          <h2>{c.name}</h2>
          <p className="small gold">{c.author} · «{c.work}»</p>
          <p className="small muted">{c.tagline}</p>
          <div className="chips">{c.traits.slice(0, 4).map((t) => <span key={t} className="badge">{t}</span>)}</div>
          <Link to={`/heroes/${c.id}`} className="btn btn-sm" style={{ marginTop: 18 }}>← Вернуться на страницу героя</Link>
          <p className="small muted" style={{ marginTop: 18 }}>Герой отвечает на основе текста произведения. Если чего-то в книге нет, он скажет об этом. Сверяйте цитаты с оригиналом.</p>
        </aside>
        <div>
          <AiNotice />
          <ChatPanel
            chatId={c.id}
            endpoint="/api/chat/character"
            extraBody={{ characterId: c.id }}
            greeting={c.greeting}
            avatar={<Portrait c={c} />}
            speakerName={c.name}
            suggestions={suggestions}
            placeholder={`Спросите ${c.gender === 'f' ? 'героиню' : 'героя'} о чём угодно…`}
          />
        </div>
      </div>
    </div>
  );
}
