import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { Markdown } from '../lib/markdown';
import { useUser, type Msg } from '../store/UserStore';
import { ErrorBox } from './ui';

interface Props {
  chatId: string; // ключ истории: id героя или 'assistant'
  endpoint: string;
  extraBody?: Record<string, unknown>;
  greeting: string;
  avatar: React.ReactNode;
  speakerName: string;
  suggestions: string[];
  placeholder?: string;
  markdown?: boolean;
}

const MAX_LEN = 3000;

export function ChatPanel({ chatId, endpoint, extraBody, greeting, avatar, speakerName, suggestions, placeholder, markdown }: Props) {
  const { state, update } = useUser();
  const messages: Msg[] = state.chats[chatId] || [];
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, loading, error]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const setMsgs = (fn: (m: Msg[]) => Msg[]) => update((s) => ({ ...s, chats: { ...s.chats, [chatId]: fn(s.chats[chatId] || []) } }));

  async function request(history: Msg[]) {
    setLoading(true);
    setError(null);
    abortRef.current = new AbortController();
    try {
      const r = await api<{ text: string }>(endpoint, {
        body: { ...extraBody, messages: history.map(({ role, text }) => ({ role, text })) },
        signal: abortRef.current.signal,
      });
      setMsgs((m) => [...m, { role: 'model', text: r.text, at: Date.now() }]);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setError(e instanceof ApiError ? e.message : 'Не удалось получить ответ. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  }

  function send(text?: string) {
    const t = (text ?? input).trim();
    if (!t || loading) return;
    if (t.length > MAX_LEN) {
      setError(`Сообщение слишком длинное: максимум ${MAX_LEN} символов.`);
      return;
    }
    const next = [...messages, { role: 'user' as const, text: t, at: Date.now() }];
    setMsgs(() => next);
    setInput('');
    request(next);
  }

  function retry() {
    if (messages.length && messages[messages.length - 1].role === 'user') request(messages);
  }

  function newConversation() {
    abortRef.current?.abort();
    update((s) => {
      const cur = s.chats[chatId] || [];
      const archive = cur.some((m) => m.role === 'user') ? [{ id: `${chatId}-${Date.now()}`, chatId, date: Date.now(), messages: cur }, ...s.archive].slice(0, 40) : s.archive;
      return { ...s, archive, chats: { ...s.chats, [chatId]: [] } };
    });
    setError(null);
    setLoading(false);
  }

  function clear() {
    abortRef.current?.abort();
    setMsgs(() => []);
    setError(null);
    setLoading(false);
    setConfirmClear(false);
  }

  return (
    <div className="chat">
      <div className="chat-toolbar">
        <div className="chat-who">
          <div className="chat-avatar">{avatar}</div>
          <div>
            <b>{speakerName}</b>
            <div className="small muted">{loading ? 'печатает…' : 'в сети'}</div>
          </div>
        </div>
        <div className="chat-actions">
          <button className="btn btn-sm" onClick={newConversation} disabled={!messages.length} title="Сохранить текущую беседу в истории и начать новую">
            ✚ Новый разговор
          </button>
          {confirmClear ? (
            <span className="chips">
              <button className="btn btn-sm btn-burgundy" onClick={clear}>Удалить переписку</button>
              <button className="btn btn-sm" onClick={() => setConfirmClear(false)}>Отмена</button>
            </span>
          ) : (
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirmClear(true)} disabled={!messages.length} title="Удалить переписку без сохранения">
              🗑 Очистить
            </button>
          )}
        </div>
      </div>

      <div className="chat-list" ref={listRef} aria-live="polite">
        <div className="bubble model">
          <div className="bubble-name">{speakerName}</div>
          {greeting}
        </div>
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.role === 'model' && <div className="bubble-name">{speakerName}</div>}
            {m.role === 'model' && markdown ? <Markdown text={m.text} /> : <div className="bubble-text">{m.text}</div>}
          </div>
        ))}
        {loading && (
          <div className="bubble model typing-bubble" aria-label="Печатает ответ">
            <span className="typing"><i /><i /><i /></span>
          </div>
        )}
        {error && <ErrorBox message={error} onRetry={messages[messages.length - 1]?.role === 'user' ? retry : undefined} />}
        {!messages.length && !loading && (
          <div className="chat-suggest">
            <div className="small muted">Начните с вопроса:</div>
            <div className="chips">
              {suggestions.map((s) => (
                <button key={s} className="chip" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          ref={taRef}
          className="textarea"
          rows={2}
          value={input}
          maxLength={MAX_LEN + 200}
          placeholder={placeholder || 'Напишите сообщение…'}
          aria-label="Ваше сообщение"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button className="btn btn-gold" type="submit" disabled={loading || !input.trim()}>
          {loading ? <span className="spinner" /> : 'Отправить ➤'}
        </button>
      </form>
      <div className="small muted chat-hint">Enter — отправить, Shift+Enter — новая строка · {input.length}/{MAX_LEN}</div>
    </div>
  );
}
