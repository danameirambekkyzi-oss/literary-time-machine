import { useState } from 'react';
import { Link } from 'react-router-dom';
import { characters, characterById } from '../../shared/characters';
import { writerById } from '../data/writers';
import { workById } from '../data/library';
import { eras } from '../data/eras';
import { Crumbs, ErrorBox, PageHead } from '../components/ui';
import { Portrait } from '../components/Portrait';
import { useTitle } from '../lib/hooks';
import { achievements, useUser } from '../store/UserStore';
import { ApiError } from '../lib/api';

function AuthForm() {
  const { login, register } = useUser();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === 'register' && name.trim().length < 2) return setError('Укажите имя (не короче 2 символов).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Укажите корректный e-mail.');
    if (password.length < 6) return setError('Пароль должен быть не короче 6 символов.');
    setLoading(true);
    try {
      mode === 'login' ? await login(email, password) : await register(name, email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось выполнить вход.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card card-corner auth" onSubmit={submit}>
      <div className="chips" role="tablist">
        <button type="button" className={`chip ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Вход</button>
        <button type="button" className={`chip ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>Регистрация</button>
      </div>
      <h3 style={{ marginTop: 18 }}>{mode === 'login' ? 'Войдите в кабинет' : 'Создайте аккаунт'}</h3>
      <p className="small muted">После входа избранное, история бесед и результаты сохраняются на сервере и доступны с любого устройства. Сейчас данные хранятся в этом браузере (гостевой режим).</p>
      {mode === 'register' && <label className="field"><span>Имя</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>}
      <label className="field"><span>E-mail</span><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <label className="field"><span>Пароль</span><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
      {error && <ErrorBox message={error} />}
      <button className="btn btn-gold" type="submit" disabled={loading} style={{ width: '100%' }}>{loading ? <span className="spinner" /> : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}</button>
    </form>
  );
}

export default function ProfilePage() {
  useTitle('Личный кабинет');
  const { state, user, logout, syncStatus, update } = useUser();
  const ach = achievements(state);
  const visitedEras = eras.filter((e) => state.eraProgress[e.id]?.visited).length;
  const [openChat, setOpenChat] = useState<string | null>(null);
  const activeChats = Object.entries(state.chats).filter(([, m]) => m.length);
  const nameOf = (id: string) => (id === 'assistant' ? 'Помощник студента' : characterById(id)?.name ?? id);

  return (
    <div className="page">
      <Crumbs items={[{ label: 'Личный кабинет' }]} />
      <PageHead eyebrow="Читательский билет" title={user ? `Здравствуйте, ${user.name}!` : 'Личный кабинет'} lead={user ? 'Ваш прогресс, избранное и история бесед синхронизируются с сервером.' : 'Вы в гостевом режиме: прогресс сохраняется в этом браузере. Войдите, чтобы сохранить его в аккаунте.'}>
        {user && (
          <div className="chips">
            <span className={`badge ${syncStatus === 'synced' ? 'ok' : syncStatus === 'error' ? 'burgundy' : 'warn'}`}>{syncStatus === 'synced' ? '✓ Синхронизировано' : syncStatus === 'saving' ? '… Сохранение' : syncStatus === 'error' ? '⚠ Ошибка синхронизации' : 'Локально'}</span>
            <span className="small muted">{user.email}</span>
            <button className="btn btn-sm" onClick={logout}>Выйти</button>
          </div>
        )}
      </PageHead>
      <div className="container profile-grid">
        <div className="profile-main">
          <section className="block">
            <h2>Прогресс изучения эпох</h2>
            <div className="era-progress">
              {eras.map((e) => {
                const p = state.eraProgress[e.id];
                const pct = p?.visited ? (p.best != null && p.total ? 50 + (p.best / p.total) * 50 : 50) : 0;
                return (
                  <Link key={e.id} to={`/eras/${e.id}`} className="ep-row">
                    <span>{e.symbol} {e.name}</span>
                    <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                    <span className="small muted">{p?.visited ? (p.best != null ? `тест ${p.best}/${p.total}` : 'изучено') : 'не открыто'}</span>
                  </Link>
                );
              })}
            </div>
            <p className="small muted">Открыто эпох: {visitedEras} из {eras.length}. Мини-викторина эпохи добавляет оставшиеся 50%.</p>
          </section>

          <section className="block">
            <h2>Достижения <span className="small muted">{ach.filter((a) => a.done).length}/{ach.length}</span></h2>
            <div className="grid grid-4">
              {ach.map((a) => (
                <div key={a.id} className={`card ach ${a.done ? 'done' : ''}`}>
                  <div className="ach-icon" aria-hidden="true">{a.icon}</div>
                  <b>{a.title}</b>
                  <span className="small muted">{a.text}</span>
                  {a.done && <span className="badge ok">Получено</span>}
                </div>
              ))}
            </div>
          </section>

          <section className="block">
            <h2>Избранное</h2>
            <h3 className="small gold">Персонажи</h3>
            {state.favorites.characters.length ? (
              <div className="fav-heroes">
                {state.favorites.characters.map((id) => characterById(id)).filter(Boolean).map((c) => (
                  <Link key={c!.id} to={`/heroes/${c!.id}`} className="fav-hero"><Portrait c={c!} /><span>{c!.name}</span></Link>
                ))}
              </div>
            ) : <p className="small muted">Пока пусто. Нажмите ☆ на карточке героя.</p>}
            <h3 className="small gold">Писатели</h3>
            {state.favorites.writers.length ? <div className="chips">{state.favorites.writers.map((id) => writerById(id)).filter(Boolean).map((w) => <Link key={w!.id} to={`/writers/${w!.id}`} className="chip">✒ {w!.name}</Link>)}</div> : <p className="small muted">Пока пусто.</p>}
            <h3 className="small gold">Произведения</h3>
            {state.favorites.works.length ? <div className="chips">{state.favorites.works.map((id) => workById(id)).filter(Boolean).map((w) => <Link key={w!.id} to={`/library/${w!.id}`} className="chip">📚 «{w!.title}»</Link>)}</div> : <p className="small muted">Пока пусто.</p>}
          </section>

          <section className="block">
            <h2>История общения с героями</h2>
            {activeChats.length === 0 && state.archive.length === 0 && <p className="small muted">Вы ещё ни с кем не говорили. <Link to="/heroes">Выберите героя →</Link></p>}
            {activeChats.length > 0 && (
              <>
                <h3 className="small gold">Текущие беседы</h3>
                <div className="chips">
                  {activeChats.map(([id, m]) => (
                    <Link key={id} to={id === 'assistant' ? '/assistant' : `/heroes/${id}/chat`} className="chip">💬 {nameOf(id)} · {m.length} сообщ.</Link>
                  ))}
                </div>
              </>
            )}
            {state.archive.length > 0 && (
              <>
                <h3 className="small gold" style={{ marginTop: 18 }}>Архив разговоров</h3>
                <div className="archive">
                  {state.archive.map((a) => (
                    <div key={a.id} className="card archive-item">
                      <div className="archive-head">
                        <button className="btn btn-sm btn-ghost" onClick={() => setOpenChat(openChat === a.id ? null : a.id)} aria-expanded={openChat === a.id}>{openChat === a.id ? '▾' : '▸'} {nameOf(a.chatId)}</button>
                        <span className="small muted">{new Date(a.date).toLocaleString('ru-RU')} · {a.messages.length} сообщ.</span>
                        <button className="btn btn-sm btn-ghost" onClick={() => update((s) => ({ ...s, archive: s.archive.filter((x) => x.id !== a.id) }))} aria-label="Удалить из архива">🗑</button>
                      </div>
                      {openChat === a.id && (
                        <div className="archive-body">
                          {a.messages.map((m, i) => <p key={i} className="small"><b className={m.role === 'user' ? 'gold' : ''}>{m.role === 'user' ? 'Вы' : nameOf(a.chatId)}:</b> {m.text}</p>)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="block">
            <h2>Результаты викторин</h2>
            {state.quizResults.length ? (
              <ul className="results-list">
                {state.quizResults.slice(0, 10).map((r) => <li key={r.date}><span>{new Date(r.date).toLocaleDateString('ru-RU')}</span><span>{r.level}</span><b>{r.score}/{r.total} · {r.percent}%</b></li>)}
              </ul>
            ) : <p className="small muted">Результатов пока нет. <Link to="/quiz">Пройти викторину →</Link></p>}
          </section>
        </div>
        <aside className="profile-side">
          {!user && <AuthForm />}
          <div className="card">
            <h3>Статистика</h3>
            <ul className="stat-list">
              <li><span>Открыто героев</span><b>{state.visitedCharacters.length}/{characters.length}</b></li>
              <li><span>Прослушано презентаций</span><b>{state.presentations.length}</b></li>
              <li><span>Эпох изучено</span><b>{visitedEras}/{eras.length}</b></li>
              <li><span>Викторин пройдено</span><b>{state.quizResults.length}</b></li>
              <li><span>Анализов текста</span><b>{state.labRuns}</b></li>
              <li><span>Переводов</span><b>{state.translations}</b></li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
