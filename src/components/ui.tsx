import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useUser, type AppState } from '../store/UserStore';
import { useHealth } from '../lib/hooks';

export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="crumbs container" aria-label="Хлебные крошки">
      <Link to="/">⌂ Главная</Link>
      {items.map((it, i) => (
        <span key={i} style={{ display: 'contents' }}>
          <span className="sep">›</span>
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHead({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="page-head container">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </header>
  );
}

export function FavButton({ kind, id, label }: { kind: keyof AppState['favorites']; id: string; label?: boolean }) {
  const { isFavorite, toggleFavorite } = useUser();
  const on = isFavorite(kind, id);
  return (
    <button
      type="button"
      className={`btn ${label ? '' : 'icon-btn'} fav-btn ${on ? 'on' : ''}`}
      aria-pressed={on}
      aria-label={on ? 'Убрать из избранного' : 'Добавить в избранное'}
      title={on ? 'Убрать из избранного' : 'Добавить в избранное'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(kind, id);
      }}
    >
      <span aria-hidden="true">{on ? '★' : '☆'}</span>
      {label && (on ? 'В избранном' : 'В избранное')}
    </button>
  );
}

export function CopyButton({ text, label = 'Копировать' }: { text: string; label?: string }) {
  const [done, setDone] = useState<null | boolean>(null);
  return (
    <button
      type="button"
      className="btn btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
        } catch {
          setDone(false);
        }
        setTimeout(() => setDone(null), 2000);
      }}
    >
      {done === true ? '✓ Скопировано' : done === false ? 'Не удалось скопировать' : `⧉ ${label}`}
    </button>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="alert alert-err" role="alert">
      <span aria-hidden="true">⚠</span>
      <div style={{ flex: 1 }}>{message}</div>
      {onRetry && (
        <button className="btn btn-sm" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  );
}

/** Предупреждение, если Gemini API не подключён на сервере. */
export function AiNotice() {
  const h = useHealth();
  if (!h || h.ai) return null;
  return (
    <div className="alert alert-info" role="status" style={{ marginBottom: 20 }}>
      <span aria-hidden="true">ℹ</span>
      <div>
        <b>ИИ ещё не подключён на сервере.</b> Чтобы заработали ответы ИИ, задайте переменную окружения <code>GEMINI_API_KEY</code> на сервере (в Google AI Studio Build — в секретах приложения). Ключ хранится только на сервере и никогда не передаётся в браузер.
      </div>
    </div>
  );
}

export function Loader({ label = 'Загрузка…' }: { label?: string }) {
  return (
    <div className="center muted" style={{ padding: 60 }} role="status">
      <span className="spinner" /> <div style={{ marginTop: 12 }}>{label}</div>
    </div>
  );
}
