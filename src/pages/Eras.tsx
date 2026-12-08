import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { eras, eraById, type QuizQ } from '../data/eras';
import { characters } from '../../shared/characters';
import { Crumbs, PageHead } from '../components/ui';
import { useTitle } from '../lib/hooks';
import { useUser } from '../store/UserStore';
import NotFound from './NotFound';

export function ErasPage() {
  useTitle('Литературные эпохи');
  const { state } = useUser();
  const [active, setActive] = useState(eras[0].id);
  const e = eraById(active)!;
  return (
    <div className="page">
      <Crumbs items={[{ label: 'Литературные эпохи' }]} />
      <PageHead eyebrow="Временная шкала" title="Литературные эпохи" lead="Выберите точку на шкале времени — и машина перенесёт вас в эпоху: её историю, идеи, авторов и произведения." />
      <div className="container">
        <div className="timeline" role="tablist" aria-label="Эпохи">
          <div className="timeline-line" />
          {eras.map((era) => (
            <button key={era.id} role="tab" aria-selected={active === era.id} className={`tl-node ${active === era.id ? 'active' : ''} ${state.eraProgress[era.id]?.visited ? 'visited' : ''}`} onClick={() => setActive(era.id)}>
              <span className="tl-dot">{era.symbol}</span>
              <span className="tl-name">{era.name}</span>
              <span className="tl-period">{era.period}</span>
            </button>
          ))}
        </div>

        <article key={e.id} className="era-preview card card-corner reveal" style={{ ['--e1' as string]: e.palette[0], ['--e2' as string]: e.palette[1] }}>
          <div className="era-preview-art" aria-hidden="true"><span>{e.symbol}</span></div>
          <div>
            <div className="eyebrow">{e.period}</div>
            <h2>{e.name}</h2>
            <p className="lead" style={{ fontSize: '1.2rem' }}>{e.short}</p>
            <p className="muted">«{e.motto}»</p>
            <div className="chips" style={{ margin: '14px 0 22px' }}>
              {e.authors.slice(0, 5).map((a) => <span key={a.name} className="badge">{a.name}</span>)}
            </div>
            <Link to={`/eras/${e.id}`} className="btn btn-gold">Открыть эпоху →</Link>
          </div>
        </article>

        <div className="grid grid-3" style={{ marginTop: 40 }}>
          {eras.map((era) => {
            const p = state.eraProgress[era.id];
            return (
              <Link key={era.id} to={`/eras/${era.id}`} className="card era-card" style={{ ['--e1' as string]: era.palette[0], ['--e2' as string]: era.palette[1] }}>
                <div className="era-card-top"><span aria-hidden="true">{era.symbol}</span>{p?.visited && <span className="badge ok">✓ Изучено{p.best != null ? ` · ${p.best}/${p.total}` : ''}</span>}</div>
                <h3>{era.name}</h3>
                <div className="small gold">{era.period}</div>
                <p className="small muted" style={{ marginTop: 10 }}>{era.short}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MiniQuiz({ eraId, quiz }: { eraId: string; quiz: QuizQ[] }) {
  const { update } = useUser();
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.map(() => null));
  const done = answers.every((a) => a !== null);
  const score = answers.filter((a, i) => a === quiz[i].answer).length;
  useEffect(() => {
    if (!done) return;
    update((s) => {
      const prev = s.eraProgress[eraId];
      return { ...s, eraProgress: { ...s.eraProgress, [eraId]: { visited: true, best: Math.max(prev?.best ?? 0, score), total: quiz.length } } };
    });
  }, [done]);
  return (
    <div className="mini-quiz">
      {quiz.map((q, i) => (
        <div key={i} className="mq-item">
          <p><b>{i + 1}. {q.q}</b></p>
          <div className="mq-options">
            {q.options.map((o, j) => {
              const chosen = answers[i] === j;
              const show = answers[i] !== null;
              const cls = show ? (j === q.answer ? 'correct' : chosen ? 'wrong' : 'dim') : '';
              return (
                <button key={j} className={`option ${cls}`} disabled={show} onClick={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}>
                  {o}
                </button>
              );
            })}
          </div>
          {answers[i] !== null && <p className={`small ${answers[i] === q.answer ? 'ok-text' : 'err-text'}`} style={{ marginTop: 8 }}>{answers[i] === q.answer ? '✓ Верно. ' : '✗ Неверно. '}{q.explain}</p>}
        </div>
      ))}
      {done && (
        <div className="alert alert-ok">
          <div style={{ flex: 1 }}>Результат: <b>{score} из {quiz.length}</b>. {score === quiz.length ? 'Блестяще — эпоха покорена!' : 'Перечитайте разделы выше и попробуйте снова.'}</div>
          <button className="btn btn-sm" onClick={() => setAnswers(quiz.map(() => null))}>Пройти снова</button>
        </div>
      )}
    </div>
  );
}

export function EraDetailPage() {
  const { id = '' } = useParams();
  const e = eraById(id);
  const { update } = useUser();
  useTitle(e?.name ?? 'Эпоха не найдена');
  useEffect(() => {
    if (!e) return;
    update((s) => (s.eraProgress[e.id]?.visited ? s : { ...s, eraProgress: { ...s.eraProgress, [e.id]: { ...s.eraProgress[e.id], visited: true } } }));
  }, [e?.id]);
  if (!e) return <NotFound />;
  const idx = eras.findIndex((x) => x.id === e.id);
  const prev = eras[idx - 1], next = eras[idx + 1];
  const heroes = characters.filter((c) => c.era === e.id);

  return (
    <div className="page">
      <Crumbs items={[{ label: 'Литературные эпохи', to: '/eras' }, { label: e.name }]} />
      <section className="era-banner" style={{ ['--e1' as string]: e.palette[0], ['--e2' as string]: e.palette[1] }}>
        <div className="container">
          <div className="eyebrow">{e.period}</div>
          <h1>{e.name}</h1>
          <p className="lead">{e.short}</p>
          <p className="era-motto">«{e.motto}»</p>
        </div>
        <div className="era-banner-sym" aria-hidden="true">{e.symbol}</div>
      </section>

      <div className="container detail-grid">
        <div className="detail-main">
          <section className="block">
            <h2>Исторический контекст</h2>
            <p>{e.context}</p>
          </section>
          <section className="block">
            <h2>Особенности литературы</h2>
            <ul className="fancy-list">{e.features.map((f) => <li key={f}>{f}</li>)}</ul>
          </section>
          <section className="block">
            <h2>Известные авторы</h2>
            <div className="grid grid-2">
              {e.authors.map((a) => {
                const inner = (<><b>{a.name}</b><p className="small muted" style={{ margin: '4px 0 0' }}>{a.note}</p>{a.writerId && <span className="small gold">Страница автора →</span>}</>);
                return a.writerId ? <Link key={a.name} to={`/writers/${a.writerId}`} className="card mini-card">{inner}</Link> : <div key={a.name} className="card mini-card">{inner}</div>;
              })}
            </div>
          </section>
          <section className="block">
            <h2>Ключевые произведения</h2>
            <div className="works-list">
              {e.works.map((w) => (
                <div key={w.title} className="work-row"><span className="work-title">«{w.title}»</span><span className="muted small">{w.author}</span><span className="small">{w.note}</span></div>
              ))}
            </div>
          </section>
          {heroes.length > 0 && (
            <section className="block">
              <h2>Герои эпохи в нашем музее</h2>
              <div className="chips">{heroes.map((c) => <Link key={c.id} to={`/heroes/${c.id}`} className="chip">🎭 {c.name}</Link>)}</div>
            </section>
          )}
          <section className="block">
            <h2>Проверьте себя</h2>
            <MiniQuiz eraId={e.id} quiz={e.quiz} />
          </section>
        </div>
        <aside className="detail-side">
          <div className="card">
            <h3>Ключевые события</h3>
            <ol className="events">{e.events.map((ev) => <li key={ev.year + ev.text}><b>{ev.year}</b><span>{ev.text}</span></li>)}</ol>
          </div>
          <div className="card">
            <h3>Интересные факты</h3>
            <ul className="facts">{e.facts.map((f) => <li key={f}>{f}</li>)}</ul>
          </div>
          <div className="era-nav">
            {prev ? <Link to={`/eras/${prev.id}`} className="btn btn-sm">← {prev.name}</Link> : <span />}
            {next ? <Link to={`/eras/${next.id}`} className="btn btn-sm">{next.name} →</Link> : <span />}
          </div>
        </aside>
      </div>
    </div>
  );
}
