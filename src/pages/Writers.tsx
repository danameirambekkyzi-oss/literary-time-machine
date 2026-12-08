import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { writers, writerById } from '../data/writers';
import { eras, eraById } from '../data/eras';
import { works } from '../data/library';
import { characters } from '../../shared/characters';
import { events, monthGen, typeLabel } from '../data/calendar';
import { Medallion } from '../components/Portrait';
import { Crumbs, FavButton, PageHead } from '../components/ui';
import { norm, useTitle } from '../lib/hooks';
import NotFound from './NotFound';

export function WritersPage() {
  useTitle('Великие писатели');
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const era = sp.get('era') || '';
  const sort = sp.get('sort') || 'chrono';
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n, { replace: true });
  };
  const list = useMemo(() => {
    const l = writers.filter((w) => (!q || norm(w.name).includes(norm(q))) && (!era || w.era === era));
    if (sort === 'name') l.sort((a, b) => a.sortName.localeCompare(b.sortName, 'ru'));
    else if (sort === 'era') l.sort((a, b) => eras.findIndex((e) => e.id === a.era) - eras.findIndex((e) => e.id === b.era) || a.born - b.born);
    else l.sort((a, b) => a.born - b.born);
    return l;
  }, [q, era, sort]);
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Великие писатели' }]} />
      <PageHead eyebrow="Портретная галерея" title="Великие писатели" lead="Русские и мировые классики: жизнь, судьба, главные книги и то, что каждый из них изменил в литературе." />
      <div className="container">
        <div className="toolbar">
          <input className="input" type="search" placeholder="Поиск по имени…" value={q} onChange={(e) => set('q', e.target.value)} aria-label="Поиск писателя" />
          <select className="select" value={era} onChange={(e) => set('era', e.target.value)} aria-label="Фильтр по эпохе">
            <option value="">Все эпохи</option>
            {eras.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <select className="select" value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Сортировка">
            <option value="chrono">По году рождения</option>
            <option value="name">По имени (А–Я)</option>
            <option value="era">По эпохе</option>
          </select>
          <span className="small muted" style={{ marginLeft: 'auto' }}>Найдено: {list.length}</span>
        </div>
        {list.length ? (
          <div className="grid grid-4">
            {list.map((w) => (
              <Link key={w.id} to={`/writers/${w.id}`} className="card hover writer-card">
                <div className="writer-fav"><FavButton kind="writers" id={w.id} /></div>
                <Medallion name={w.name} palette={w.palette} />
                <h3>{w.name}</h3>
                <div className="small gold">{w.years}</div>
                <div className="small muted">{w.country} · {eraById(w.era)?.name}</div>
                <p className="small" style={{ marginTop: 10 }}>{w.short}</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">Писатели не найдены.</div>
        )}
      </div>
    </div>
  );
}

export function WriterDetailPage() {
  const { id = '' } = useParams();
  const w = writerById(id);
  useTitle(w?.name ?? 'Писатель не найден');
  if (!w) return <NotFound />;
  const heroes = characters.filter((c) => c.authorId === w.id);
  const libWorks = works.filter((x) => x.authorId === w.id);
  const dates = events.filter((e) => e.writerId === w.id).sort((a, b) => a.year - b.year);
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Великие писатели', to: '/writers' }, { label: w.name }]} />
      <section className="writer-hero" style={{ ['--e1' as string]: w.palette[0], ['--e2' as string]: w.palette[1] }}>
        <div className="container writer-hero-inner">
          <Medallion name={w.name} palette={w.palette} years={w.years} size="lg" />
          <div>
            <div className="eyebrow">{w.country} · {eraById(w.era)?.name}</div>
            <h1>{w.name}</h1>
            <p className="lead">{w.short}</p>
            <div className="chips"><FavButton kind="writers" id={w.id} label /><Link to={`/eras/${w.era}`} className="btn">⌛ Эпоха: {eraById(w.era)?.name}</Link></div>
          </div>
        </div>
      </section>
      <div className="container detail-grid">
        <div className="detail-main">
          <section className="block"><h2>Биография</h2><p>{w.bio}</p></section>
          <section className="block"><h2>Особенности творчества</h2><p>{w.style}</p></section>
          <section className="block"><h2>Вклад в литературу</h2><p>{w.contribution}</p></section>
          <section className="block">
            <h2>Главные произведения</h2>
            <div className="chips">
              {w.works.map((t) => {
                const lw = libWorks.find((x) => x.title === t);
                return lw ? <Link key={t} to={`/library/${lw.id}`} className="chip active">📚 {t}</Link> : <span key={t} className="chip">{t}</span>;
              })}
            </div>
          </section>
          {heroes.length > 0 && (
            <section className="block">
              <h2>Ожившие герои автора</h2>
              <div className="chips">{heroes.map((c) => <Link key={c.id} to={`/heroes/${c.id}`} className="btn btn-sm">🎭 {c.name}</Link>)}</div>
            </section>
          )}
        </div>
        <aside className="detail-side">
          <div className="card"><h3>Интересные факты</h3><ul className="facts">{w.facts.map((f) => <li key={f}>{f}</li>)}</ul></div>
          {dates.length > 0 && (
            <div className="card">
              <h3>Даты календаря</h3>
              <ol className="events">{dates.map((d) => <li key={d.title}><b>{d.day} {monthGen[d.month - 1]} {d.year}</b><span>{typeLabel[d.type]}: {d.title}</span></li>)}</ol>
              <Link to="/calendar" className="small">Открыть календарь →</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
