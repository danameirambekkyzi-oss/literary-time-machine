import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { questions, levelLabel, type Level, type Question, type Topic } from '../data/quiz';
import { Crumbs, PageHead } from '../components/ui';
import { shuffle, useTitle, plural } from '../lib/hooks';
import { useUser } from '../store/UserStore';

type Mode = Level | 'mixed';
const COUNTS = [10, 15, 20];

const topicLinks: Partial<Record<Topic, { to: string; label: string }>> = {
  'Авторы': { to: '/writers', label: 'Великие писатели' },
  'Произведения': { to: '/library', label: 'Электронная библиотека' },
  'Герои': { to: '/heroes', label: 'Ожившие герои' },
  'Сюжеты': { to: '/library', label: 'Краткие содержания в библиотеке' },
  'Цитаты': { to: '/heroes', label: 'Страницы героев' },
  'Эпохи': { to: '/eras', label: 'Литературные эпохи' },
  'Теория литературы': { to: '/dictionary', label: 'Литературный словарь' },
  'Мировая литература': { to: '/eras/renaissance', label: 'Эпохи мировой литературы' },
};

interface Prepared extends Question { order: number[] }

export default function QuizPage() {
  useTitle('Литературная викторина');
  const { state, update } = useUser();
  const [mode, setMode] = useState<Mode>('easy');
  const [count, setCount] = useState(10);
  const [set, setSet] = useState<Prepared[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);

  const pool = useMemo(() => questions.filter((q) => mode === 'mixed' || q.level === mode), [mode]);

  function start() {
    const qs = shuffle(pool).slice(0, Math.min(count, pool.length)).map((q) => ({ ...q, order: shuffle(q.options.map((_, k) => k)) }));
    setSet(qs);
    setI(0);
    setPicked(null);
    setAnswers([]);
  }

  function choose(k: number) {
    if (picked !== null || !set) return;
    setPicked(k);
    setAnswers((a) => [...a, k === set[i].answer]);
  }

  function next() {
    if (!set) return;
    if (i + 1 >= set.length) {
      const score = answers.filter(Boolean).length;
      update((s) => ({ ...s, quizResults: [{ date: Date.now(), level: mode === 'mixed' ? 'Смешанный' : levelLabel[mode], score, total: set.length, percent: Math.round((score / set.length) * 100) }, ...s.quizResults].slice(0, 50) }));
    }
    setI((x) => x + 1);
    setPicked(null);
  }

  const finished = set && i >= set.length;

  return (
    <div className="page">
      <Crumbs items={[{ label: 'Викторина' }]} />
      <PageHead eyebrow="Испытание знаний" title="Литературная викторина" lead="Вопросы по русской и мировой литературе: авторы, произведения, герои, сюжеты, цитаты, эпохи и теория. Каждый ответ сопровождается объяснением." />
      <div className="container quiz-wrap">
        {!set && (
          <div className="card card-corner quiz-setup">
            <h2>Настройте испытание</h2>
            <div className="field-group">
              <div className="small muted">Уровень сложности</div>
              <div className="chips">
                {(['easy', 'medium', 'hard', 'mixed'] as Mode[]).map((m) => (
                  <button key={m} className={`chip ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
                    {m === 'mixed' ? 'Смешанный' : levelLabel[m]} <small>({m === 'mixed' ? questions.length : questions.filter((q) => q.level === m).length})</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="field-group">
              <div className="small muted">Количество вопросов</div>
              <div className="chips">
                {COUNTS.map((n) => (
                  <button key={n} className={`chip ${count === n ? 'active' : ''}`} onClick={() => setCount(n)} disabled={n > pool.length && n !== COUNTS[0]}>
                    {n}
                  </button>
                ))}
              </div>
              {count > pool.length && <div className="small muted">В выбранном уровне {pool.length} вопросов — будут заданы все.</div>}
            </div>
            <button className="btn btn-gold btn-lg" onClick={start}>Начать викторину</button>
            {state.quizResults.length > 0 && (
              <div style={{ marginTop: 28 }}>
                <h3>Ваши последние результаты</h3>
                <ul className="results-list">
                  {state.quizResults.slice(0, 5).map((r) => (
                    <li key={r.date}><span>{new Date(r.date).toLocaleDateString('ru-RU')}</span><span>{r.level}</span><b>{r.score}/{r.total} · {r.percent}%</b></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {set && !finished && (
          <div className="card quiz-card" key={i}>
            <div className="quiz-top">
              <span className="badge">{set[i].topic}</span>
              <span className="badge burgundy">{levelLabel[set[i].level]}</span>
              <span className="small muted" style={{ marginLeft: 'auto' }}>Вопрос {i + 1} из {set.length} · Верных: {answers.filter(Boolean).length}</span>
            </div>
            <div className="quiz-progress"><div style={{ width: `${(i / set.length) * 100}%` }} /></div>
            <h2 className="quiz-q">{set[i].q}</h2>
            <div className="quiz-options">
              {set[i].order.map((k, n) => {
                const show = picked !== null;
                const cls = show ? (k === set[i].answer ? 'correct' : k === picked ? 'wrong' : 'dim') : '';
                return (
                  <button key={k} className={`option big ${cls}`} onClick={() => choose(k)} disabled={show}>
                    <span className="opt-letter">{'АБВГ'[n]}</span>{set[i].options[k]}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className={`alert ${picked === set[i].answer ? 'alert-ok' : 'alert-err'}`} style={{ marginTop: 18 }}>
                <div>
                  <b>{picked === set[i].answer ? '✓ Правильно!' : `✗ Неверно. Правильный ответ: «${set[i].options[set[i].answer]}».`}</b>
                  <div style={{ marginTop: 6 }}>{set[i].explain}</div>
                </div>
              </div>
            )}
            <div className="quiz-nav">
              <button className="btn btn-ghost btn-sm" onClick={() => setSet(null)}>Прервать</button>
              <button className="btn btn-gold" disabled={picked === null} onClick={next}>{i + 1 === set.length ? 'Узнать результат' : 'Следующий вопрос →'}</button>
            </div>
          </div>
        )}

        {set && finished && <QuizResult set={set} answers={answers} onRetry={start} onSetup={() => setSet(null)} />}
      </div>
    </div>
  );
}

function QuizResult({ set, answers, onRetry, onSetup }: { set: Prepared[]; answers: boolean[]; onRetry: () => void; onSetup: () => void }) {
  const score = answers.filter(Boolean).length;
  const pct = Math.round((score / set.length) * 100);
  const verdict = pct >= 90 ? ['Хранитель библиотеки', 'Блестящий результат — вы настоящий знаток литературы!'] : pct >= 70 ? ['Знаток эпох', 'Отличный уровень! Осталось закрепить несколько тем.'] : pct >= 50 ? ['Путешественник', 'Хорошая основа. Стоит повторить отмеченные темы.'] : ['Начинающий читатель', 'Не беда! Машина времени поможет — начните с рекомендованных разделов.'];
  const weak = new Map<Topic, number>();
  set.forEach((q, k) => !answers[k] && weak.set(q.topic, (weak.get(q.topic) || 0) + 1));
  return (
    <div className="card card-corner quiz-result reveal">
      <div className="result-ring" style={{ ['--p' as string]: pct }}>
        <div><b>{pct}%</b><span>{score} из {set.length}</span></div>
      </div>
      <div className="eyebrow" style={{ justifyContent: 'center' }}>Ваш титул</div>
      <h2>{verdict[0]}</h2>
      <p className="lead">{verdict[1]}</p>
      <p className="muted">Правильных ответов: {score} {plural(score, 'вопрос', 'вопроса', 'вопросов')} из {set.length}.</p>
      {weak.size > 0 ? (
        <div className="recommend">
          <h3>Рекомендуем повторить</h3>
          <ul>
            {[...weak.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => (
              <li key={t}>
                <b>{t}</b> — {n} {plural(n, 'ошибка', 'ошибки', 'ошибок')}. {topicLinks[t] && <Link to={topicLinks[t]!.to}>{topicLinks[t]!.label} →</Link>}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="ok-text">Ни одной ошибки — превосходно!</p>
      )}
      <details className="script" style={{ textAlign: 'left' }}>
        <summary>Разбор всех вопросов</summary>
        {set.map((q, k) => (
          <p key={k}><b>{answers[k] ? '✓' : '✗'} {q.q}</b><br />Ответ: {q.options[q.answer]}. <span className="muted">{q.explain}</span></p>
        ))}
      </details>
      <div className="chips" style={{ justifyContent: 'center', marginTop: 20 }}>
        <button className="btn btn-gold" onClick={onRetry}>↻ Пройти снова (новые вопросы)</button>
        <button className="btn" onClick={onSetup}>Сменить уровень</button>
      </div>
    </div>
  );
}
