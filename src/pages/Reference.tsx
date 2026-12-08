import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { terms } from '../data/dictionary';
import { works, workById } from '../data/library';
import { eras, eraById } from '../data/eras';
import { characters } from '../../shared/characters';
import { events, monthGen, monthNames, typeLabel, type EventType } from '../data/calendar';
import { Crumbs, FavButton, PageHead } from '../components/ui';
import { norm, useTitle } from '../lib/hooks';
import NotFound from './NotFound';

/* ---------------- Словарь ---------------- */
export function DictionaryPage() {
  useTitle('Литературный словарь');
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const [cat, setCat] = useState('');
  const [letter, setLetter] = useState('');
  const sorted = useMemo(() => [...terms].sort((a, b) => a.term.localeCompare(b.term, 'ru')), []);
  const letters = useMemo(() => Array.from(new Set(sorted.map((t) => t.term[0].toUpperCase()))), [sorted]);
  const cats = Array.from(new Set(terms.map((t) => t.category)));
  const list = sorted.filter((t) => (!q || norm(t.term).includes(norm(q)) || norm(t.definition).includes(norm(q))) && (!cat || t.category === cat) && (!letter || t.term[0].toUpperCase() === letter));
  const groups = list.reduce<Record<string, typeof list>>((acc, t) => ((acc[t.term[0].toUpperCase()] ||= []).push(t), acc), {});
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Литературный словарь' }]} />
      <PageHead eyebrow="Глоссарий" title="Литературный словарь" lead={`${terms.length} терминов теории литературы — с определениями и примерами из классики.`} />
      <div className="container">
        <div className="toolbar">
          <input className="input" type="search" placeholder="Найти термин…" value={q} onChange={(e) => setSp(e.target.value ? { q: e.target.value } : {}, { replace: true })} aria-label="Поиск термина" />
          <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Категория">
            <option value="">Все категории</option>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
          <span className="small muted" style={{ marginLeft: 'auto' }}>Найдено: {list.length}</span>
        </div>
        <div className="alphabet" role="toolbar" aria-label="Алфавитный указатель">
          <button className={`chip ${!letter ? 'active' : ''}`} onClick={() => setLetter('')}>Все</button>
          {letters.map((l) => <button key={l} className={`chip ${letter === l ? 'active' : ''}`} onClick={() => setLetter(letter === l ? '' : l)}>{l}</button>)}
        </div>
        {list.length === 0 && <div className="empty">Термин не найден. Попробуйте спросить <Link to="/assistant">ИИ-помощника</Link>.</div>}
        {Object.entries(groups).map(([l, items]) => (
          <section key={l} className="dict-group">
            <div className="dict-letter">{l}</div>
            <div className="grid grid-2">
              {items.map((t) => (
                <article key={t.term} className="card term-card">
                  <div className="term-head"><h3>{t.term}</h3><span className="badge">{t.category}</span></div>
                  <p>{t.definition}</p>
                  <p className="term-example"><span className="gold small">Пример: </span>{t.example}</p>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Библиотека ---------------- */
export function LibraryPage() {
  useTitle('Электронная библиотека');
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const by = sp.get('by') || 'all';
  const genre = sp.get('genre') || '';
  const era = sp.get('era') || '';
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n, { replace: true });
  };
  const genres = Array.from(new Set(works.map((w) => w.genre))).sort((a, b) => a.localeCompare(b, 'ru'));
  const list = works.filter((w) => {
    const nq = norm(q);
    const match = !q || (by === 'title' ? norm(w.title).includes(nq) : by === 'author' ? norm(w.author).includes(nq) : norm(`${w.title} ${w.author} ${w.heroes.join(' ')}`).includes(nq));
    return match && (!genre || w.genre === genre) && (!era || w.era === era);
  });
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Электронная библиотека' }]} />
      <PageHead eyebrow="Книжные залы" title="Электронная библиотека" lead="Каталог русской и мировой литературы: краткое содержание, главные герои и ссылки на легальные открытые тексты." />
      <div className="container">
        <div className="toolbar">
          <input className="input" type="search" placeholder="Поиск…" value={q} onChange={(e) => set('q', e.target.value)} aria-label="Поиск по библиотеке" />
          <select className="select" value={by} onChange={(e) => set('by', e.target.value === 'all' ? '' : e.target.value)} aria-label="Искать по">
            <option value="all">Везде</option>
            <option value="title">По названию</option>
            <option value="author">По автору</option>
          </select>
          <select className="select" value={genre} onChange={(e) => set('genre', e.target.value)} aria-label="Жанр">
            <option value="">Все жанры</option>
            {genres.map((g) => <option key={g}>{g}</option>)}
          </select>
          <select className="select" value={era} onChange={(e) => set('era', e.target.value)} aria-label="Эпоха">
            <option value="">Все эпохи</option>
            {eras.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <span className="small muted" style={{ marginLeft: 'auto' }}>Найдено: {list.length}</span>
        </div>
        {list.length ? (
          <div className="grid grid-3">
            {list.map((w) => (
              <Link key={w.id} to={`/library/${w.id}`} className="card hover book-card">
                <div className="book-spine" aria-hidden="true" />
                <div className="book-top"><span className="badge">{w.genre}</span><FavButton kind="works" id={w.id} /></div>
                <h3>«{w.title}»</h3>
                <div className="small gold">{w.author}{w.year ? ` · ${w.year}` : ''}</div>
                <p className="small muted" style={{ marginTop: 10 }}>{w.summary}</p>
                <div className="small">{w.access === 'public' ? <span className="ok-text">● Открытый текст</span> : <span className="muted">● Защищено авторским правом</span>}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">Ничего не найдено. <button className="btn btn-sm" onClick={() => setSp({}, { replace: true })}>Сбросить</button></div>
        )}
      </div>
    </div>
  );
}

export function WorkDetailPage() {
  const { id = '' } = useParams();
  const w = workById(id);
  useTitle(w ? `«${w.title}»` : 'Произведение не найдено');
  if (!w) return <NotFound />;
  const heroes = characters.filter((c) => c.workId === w.id);
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Электронная библиотека', to: '/library' }, { label: `«${w.title}»` }]} />
      <div className="container detail-grid" style={{ paddingTop: 24 }}>
        <div className="detail-main">
          <div className="eyebrow">{w.genre} · {eraById(w.era)?.name}</div>
          <h1>«{w.title}»</h1>
          <p className="lead">{w.author}{w.year ? `, ${w.year}` : ''}</p>
          <div className="chips" style={{ margin: '16px 0 28px' }}>
            <FavButton kind="works" id={w.id} label />
            {w.authorId && <Link className="btn" to={`/writers/${w.authorId}`}>✒ Об авторе</Link>}
          </div>
          <section className="block"><h2>Краткое содержание</h2><p>{w.summary}</p></section>
          <section className="block"><h2>Описание</h2><p>{w.description}</p></section>
          <section className="block">
            <h2>Главные герои</h2>
            <div className="chips">{w.heroes.map((h) => <span key={h} className="badge">{h}</span>)}</div>
          </section>
          {heroes.length > 0 && (
            <section className="block">
              <h2>Поговорите с героями</h2>
              <div className="chips">{heroes.map((c) => <Link key={c.id} to={`/heroes/${c.id}`} className="btn btn-sm">🎭 {c.name}</Link>)}</div>
            </section>
          )}
        </div>
        <aside className="detail-side">
          <div className="card">
            <h3>Читать текст</h3>
            {w.access === 'public' && w.openSource ? (
              <>
                <p className="small">Произведение находится в общественном достоянии. Ссылка ведёт на поиск по открытому легальному источнику:</p>
                <a className="btn btn-gold" href={w.openSource.url} target="_blank" rel="noopener noreferrer">📖 {w.openSource.label} ↗</a>
              </>
            ) : (
              <p className="small muted">Текст защищён авторским правом, поэтому полный текст здесь не публикуется. Его можно найти в легальных электронных библиотеках и книжных магазинах или в публичной библиотеке.</p>
            )}
          </div>
          <div className="card">
            <h3>Изучить глубже</h3>
            <div className="chips">
              <Link to="/lab" className="btn btn-sm">🔬 Анализ фрагмента</Link>
              <Link to="/assistant" className="btn btn-sm">🎓 Спросить помощника</Link>
              <Link to={`/eras/${w.era}`} className="btn btn-sm">⌛ Эпоха</Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Календарь ---------------- */
const TYPES: EventType[] = ['birth', 'death', 'publication', 'premiere', 'event'];
const typeIcon: Record<EventType, string> = { birth: '✦', death: '✝', publication: '📜', premiere: '🎭', event: '★' };

export function CalendarPage() {
  useTitle('Литературный календарь');
  const [sp, setSp] = useSearchParams();
  const now = new Date();
  const month = Number(sp.get('month') || now.getMonth() + 1);
  const yearQ = sp.get('year') || '';
  const [types, setTypes] = useState<EventType[]>(TYPES);
  const [selDay, setSelDay] = useState<number | null>(null);
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n, { replace: true });
    setSelDay(null);
  };
  const years = Array.from(new Set(events.map((e) => e.year))).sort((a, b) => a - b);
  const monthEvents = events.filter((e) => e.month === month && types.includes(e.type) && (!yearQ || e.year === Number(yearQ))).sort((a, b) => a.day - b.day || a.year - b.year);
  const shown = selDay ? monthEvents.filter((e) => e.day === selDay) : monthEvents;
  // сетка месяца (неделя с понедельника; год для сетки — текущий)
  const first = new Date(now.getFullYear(), month - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(now.getFullYear(), month, 0).getDate();
  const byDay = new Map<number, number>();
  monthEvents.forEach((e) => byDay.set(e.day, (byDay.get(e.day) || 0) + 1));
  const isToday = (d: number) => now.getMonth() + 1 === month && now.getDate() === d;

  return (
    <div className="page">
      <Crumbs items={[{ label: 'Литературный календарь' }]} />
      <PageHead eyebrow="Хронограф" title="Исторический литературный календарь" lead="Дни рождения и памяти писателей, первые публикации, премьеры спектаклей и литературные праздники. Даты — по новому стилю." />
      <div className="container">
        <div className="toolbar">
          <button className="btn icon-btn" onClick={() => set('month', String(month === 1 ? 12 : month - 1))} aria-label="Предыдущий месяц">‹</button>
          <select className="select" value={month} onChange={(e) => set('month', e.target.value)} aria-label="Месяц">
            {monthNames.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <button className="btn icon-btn" onClick={() => set('month', String(month === 12 ? 1 : month + 1))} aria-label="Следующий месяц">›</button>
          <select className="select" value={yearQ} onChange={(e) => set('year', e.target.value)} aria-label="Год события">
            <option value="">Все годы</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <div className="chips">
            {TYPES.map((t) => (
              <button key={t} className={`chip ${types.includes(t) ? 'active' : ''}`} onClick={() => setTypes((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))}>{typeIcon[t]} {typeLabel[t]}</button>
            ))}
          </div>
        </div>
        <div className="cal-layout">
          <div className="card cal">
            <h2 className="cal-title">{monthNames[month - 1]}</h2>
            <div className="cal-grid">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
              {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}
              {Array.from({ length: days }).map((_, i) => {
                const d = i + 1;
                const n = byDay.get(d);
                return (
                  <button key={d} className={`cal-day ${n ? 'has' : ''} ${selDay === d ? 'sel' : ''} ${isToday(d) ? 'today' : ''}`} onClick={() => n && setSelDay(selDay === d ? null : d)} disabled={!n} aria-label={`${d} ${monthGen[month - 1]}${n ? `, событий: ${n}` : ''}`}>
                    {d}{n && <span className="cal-dot">{n}</span>}
                  </button>
                );
              })}
            </div>
            <p className="small muted" style={{ marginTop: 12 }}>Сетка дней показана для {now.getFullYear()} года. Нажмите на отмеченный день, чтобы увидеть его события.</p>
          </div>
          <div>
            <div className="cal-list-head">
              <h3>{selDay ? `${selDay} ${monthGen[month - 1]}` : `События: ${monthNames[month - 1].toLowerCase()}`}</h3>
              {selDay && <button className="btn btn-sm" onClick={() => setSelDay(null)}>Весь месяц</button>}
            </div>
            {shown.length ? (
              <div className="cal-events">
                {shown.map((e) => (
                  <article key={e.title + e.year} className={`card event-card type-${e.type}`}>
                    <div className="event-date"><b>{e.day}</b><span>{monthGen[e.month - 1]}</span><small>{e.year}</small></div>
                    <div>
                      <span className="badge">{typeIcon[e.type]} {typeLabel[e.type]}</span>
                      <h3>{e.title}</h3>
                      <p className="small muted" style={{ margin: 0 }}>{e.text}</p>
                      {e.writerId && <Link to={`/writers/${e.writerId}`} className="small">Об авторе →</Link>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty">В этом месяце нет событий по выбранным фильтрам.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
