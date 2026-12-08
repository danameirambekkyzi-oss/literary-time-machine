import { Link, useSearchParams } from 'react-router-dom';
import { search } from '../lib/search';
import { Crumbs, PageHead } from '../components/ui';
import { useTitle } from '../lib/hooks';

export default function SearchPage() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  useTitle(q ? `Поиск: ${q}` : 'Поиск');
  const res = search(q, 200);
  const groups = res.reduce<Record<string, typeof res>>((a, r) => ((a[r.type] ||= []).push(r), a), {});
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Поиск' }]} />
      <PageHead eyebrow="Каталог музея" title="Поиск по сайту" lead="Герои, писатели, эпохи, книги, термины и даты — всё в одном месте." />
      <div className="container">
        <input className="input" style={{ maxWidth: 560, marginBottom: 28 }} type="search" autoFocus value={q} onChange={(e) => setSp(e.target.value ? { q: e.target.value } : {}, { replace: true })} placeholder="Например: Онегин, ямб, 1812…" aria-label="Поисковый запрос" />
        {q.trim().length < 2 ? (
          <p className="muted">Введите минимум 2 символа.</p>
        ) : res.length === 0 ? (
          <div className="empty">По запросу «{q}» ничего не найдено.</div>
        ) : (
          Object.entries(groups).map(([t, items]) => (
            <section key={t} className="block">
              <h2>{t} <span className="small muted">({items.length})</span></h2>
              <div className="grid grid-3">
                {items.map((r) => (
                  <Link key={r.url + r.title} to={r.url} className="card hover"><b>{r.title}</b><div className="small muted">{r.subtitle}</div></Link>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
