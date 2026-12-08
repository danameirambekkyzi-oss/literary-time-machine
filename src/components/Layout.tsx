import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { search, type SearchItem } from '../lib/search';
import { useUser } from '../store/UserStore';
import { DEMO } from '../lib/api';

export const NAV = [
  { to: '/eras', label: 'Эпохи', icon: '⌛' },
  { to: '/heroes', label: 'Герои', icon: '🎭' },
  { to: '/writers', label: 'Писатели', icon: '✒' },
  { to: '/quiz', label: 'Викторина', icon: '🏆' },
  { to: '/lab', label: 'Лаборатория', icon: '🔬' },
  { to: '/assistant', label: 'Помощник', icon: '🎓' },
];
export const NAV_MORE = [
  { to: '/library', label: 'Электронная библиотека', icon: '📚' },
  { to: '/dictionary', label: 'Литературный словарь', icon: '📖' },
  { to: '/calendar', label: 'Литературный календарь', icon: '📅' },
  { to: '/translator', label: 'Переводчик AI', icon: '🌐' },
];

export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3dca6" />
          <stop offset="1" stopColor="#9b7633" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="none" stroke="url(#lg-gold)" strokeWidth="2" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="url(#lg-gold)" strokeWidth="1" strokeDasharray="2 4" />
      <path d="M20 20 H44 L34 32 L44 44 H20 L30 32 Z" fill="none" stroke="url(#lg-gold)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 42 H40 L32 35 Z" fill="url(#lg-gold)" />
    </svg>
  );
}

function GlobalSearch({ onDone, className = '' }: { onDone?: () => void; className?: string }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const nav = useNavigate();
  const results: SearchItem[] = q.trim().length > 1 ? search(q, 7) : [];
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const go = (url: string) => {
    nav(url);
    setQ('');
    setOpen(false);
    onDone?.();
  };
  return (
    <div className={`search-wrap ${className}`} ref={box}>
      <form
        className="search-box"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (results[sel] && open) go(results[sel].url);
          else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <span aria-hidden="true" className="gold">⌕</span>
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setSel(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Поиск по сайту…"
          aria-label="Поиск по сайту"
        />
      </form>
      {open && q.trim().length > 1 && (
        <div className="search-pop" role="listbox">
          {results.length ? (
            results.map((r, i) => (
              <a key={r.url + r.title} href={r.url} className={i === sel ? 'sel' : ''} onClick={(e) => { e.preventDefault(); go(r.url); }} role="option" aria-selected={i === sel}>
                <span className="t">{r.type}</span>
                <span>
                  <div>{r.title}</div>
                  <div className="small muted">{r.subtitle}</div>
                </span>
              </a>
            ))
          ) : (
            <div className="small muted" style={{ padding: 12 }}>Ничего не найдено</div>
          )}
          {results.length > 0 && (
            <a href="#" onClick={(e) => { e.preventDefault(); go(`/search?q=${encodeURIComponent(q.trim())}`); }} className="small gold" style={{ justifyContent: 'center' }}>
              Все результаты →
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export function Layout() {
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const loc = useLocation();
  const { user } = useUser();
  useEffect(() => {
    setMenu(false);
    setMore(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [loc.pathname]);
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : '';
  }, [menu]);

  return (
    <>
      <a href="#main" className="sr-only">Перейти к содержанию</a>
      {DEMO && (
        <div className="demo-bar" role="note">
          Пробная версия: всё работает, кроме ИИ-чатов, лаборатории, переводчика и входа в аккаунт. Им нужен сервер с ключом Gemini. Прогресс сохраняется в гостевом режиме.
        </div>
      )}
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo" aria-label="LITERARY TIME MACHINE AI — на главную">
            <LogoMark />
            <span className="logo-text">
              <b>LITERARY TIME MACHINE AI</b>
              <span>Литературная машина времени</span>
            </span>
          </Link>
          <nav className="nav" aria-label="Основное меню">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to}>{n.label}</NavLink>
            ))}
            <div className="nav-more">
              <button className="navlink" aria-expanded={more} onClick={() => setMore((m) => !m)}>Ещё ▾</button>
              {more && (
                <div className="nav-dropdown" onMouseLeave={() => setMore(false)}>
                  {NAV_MORE.map((n) => (
                    <NavLink key={n.to} to={n.to}><span aria-hidden="true">{n.icon}</span>{n.label}</NavLink>
                  ))}
                </div>
              )}
            </div>
          </nav>
          <div className="header-actions">
            <GlobalSearch className="desktop" />
            <Link to="/profile" className="btn btn-sm" title="Личный кабинет">
              <span aria-hidden="true">◉</span>
              <span className="hide-sm">{user ? user.name.split(' ')[0] : 'Кабинет'}</span>
            </Link>
            <button className="btn icon-btn burger" aria-label={menu ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              {menu ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </header>
      {menu && (
        <div className="mobile-menu">
          <GlobalSearch onDone={() => setMenu(false)} />
          <nav aria-label="Мобильное меню" style={{ marginTop: 18 }}>
            <NavLink to="/" end><span aria-hidden="true">⌂</span>Главная</NavLink>
            {[...NAV, ...NAV_MORE].map((n) => (
              <NavLink key={n.to} to={n.to}><span aria-hidden="true">{n.icon}</span>{n.label}</NavLink>
            ))}
            <NavLink to="/profile"><span aria-hidden="true">◉</span>Личный кабинет</NavLink>
          </nav>
        </div>
      )}
      <main id="main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link to="/" className="logo"><LogoMark /><span className="logo-text"><b>LITERARY TIME MACHINE AI</b><span>Литературная машина времени</span></span></Link>
              <p className="muted small" style={{ marginTop: 14, maxWidth: 360 }}>
                Путешествие сквозь эпохи: история, литература и искусственный интеллект. Образовательный проект — цифровой литературный музей будущего.
              </p>
            </div>
            <div>
              <h4>Путешествие</h4>
              <ul>{NAV.slice(0, 3).map((n) => <li key={n.to}><Link to={n.to}>{n.label}</Link></li>)}<li><Link to="/calendar">Календарь</Link></li></ul>
            </div>
            <div>
              <h4>Обучение</h4>
              <ul><li><Link to="/quiz">Викторина</Link></li><li><Link to="/dictionary">Словарь</Link></li><li><Link to="/library">Библиотека</Link></li><li><Link to="/assistant">Помощник студента</Link></li></ul>
            </div>
            <div>
              <h4>ИИ-инструменты</h4>
              <ul><li><Link to="/lab">Лаборатория анализа</Link></li><li><Link to="/translator">Переводчик</Link></li><li><Link to="/heroes">Разговор с героем</Link></li><li><Link to="/profile">Личный кабинет</Link></li></ul>
            </div>
          </div>
          <div className="divider">✦</div>
          <p className="small muted center" style={{ margin: 0 }}>
            Ответы ИИ-героев — художественная интерпретация на основе произведений; сверяйтесь с текстом оригинала. Полные тексты защищённых авторским правом произведений не публикуются.
          </p>
        </div>
      </footer>
    </>
  );
}
