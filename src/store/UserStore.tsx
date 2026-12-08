import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, setToken } from '../lib/api';

export interface Msg {
  role: 'user' | 'model';
  text: string;
  at: number;
}
export interface ArchivedChat {
  id: string;
  chatId: string;
  date: number;
  messages: Msg[];
}
export interface QuizResult {
  date: number;
  level: string;
  score: number;
  total: number;
  percent: number;
}
export interface AppState {
  favorites: { characters: string[]; writers: string[]; works: string[] };
  chats: Record<string, Msg[]>;
  archive: ArchivedChat[];
  quizResults: QuizResult[];
  eraProgress: Record<string, { visited: boolean; best?: number; total?: number }>;
  visitedCharacters: string[];
  presentations: string[];
  labRuns: number;
  translations: number;
}
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

const empty = (): AppState => ({
  favorites: { characters: [], writers: [], works: [] },
  chats: {},
  archive: [],
  quizResults: [],
  eraProgress: {},
  visitedCharacters: [],
  presentations: [],
  labRuns: 0,
  translations: 0,
});

const LS_KEY = 'ltm.state.v1';
function load(): AppState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) };
  } catch {
    /* повреждённые данные */
  }
  return empty();
}

const uniq = (a: string[]) => Array.from(new Set(a));
function merge(local: AppState, remote: Partial<AppState> | null): AppState {
  if (!remote) return local;
  const r = { ...empty(), ...remote };
  const eraProgress = { ...r.eraProgress };
  for (const [k, v] of Object.entries(local.eraProgress)) {
    const o = eraProgress[k];
    eraProgress[k] = { visited: v.visited || !!o?.visited, best: Math.max(v.best ?? 0, o?.best ?? 0) || undefined, total: v.total ?? o?.total };
  }
  return {
    favorites: {
      characters: uniq([...r.favorites.characters, ...local.favorites.characters]),
      writers: uniq([...r.favorites.writers, ...local.favorites.writers]),
      works: uniq([...r.favorites.works, ...local.favorites.works]),
    },
    chats: { ...local.chats, ...r.chats },
    archive: [...r.archive, ...local.archive.filter((a) => !r.archive.some((b) => b.id === a.id))].slice(0, 40),
    quizResults: [...r.quizResults, ...local.quizResults.filter((a) => !r.quizResults.some((b) => b.date === a.date))].sort((a, b) => b.date - a.date).slice(0, 50),
    eraProgress,
    visitedCharacters: uniq([...r.visitedCharacters, ...local.visitedCharacters]),
    presentations: uniq([...r.presentations, ...local.presentations]),
    labRuns: Math.max(r.labRuns, local.labRuns),
    translations: Math.max(r.translations, local.translations),
  };
}

interface Ctx {
  state: AppState;
  user: User | null;
  update: (fn: (s: AppState) => AppState) => void;
  toggleFavorite: (kind: keyof AppState['favorites'], id: string) => void;
  isFavorite: (kind: keyof AppState['favorites'], id: string) => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  syncStatus: 'local' | 'synced' | 'saving' | 'error';
}

const UserCtx = createContext<Ctx | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(load);
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSync] = useState<Ctx['syncStatus']>('local');
  const timer = useRef<number | null>(null);
  const ready = useRef(false);

  useEffect(() => {
    if (!getToken()) {
      ready.current = true;
      return;
    }
    api<{ user: User; state: AppState | null }>('/api/auth/me')
      .then((r) => {
        setUser(r.user);
        setState((s) => merge(s, r.state));
        setSync('synced');
      })
      .catch(() => setToken(null))
      .finally(() => (ready.current = true));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {
      /* хранилище переполнено */
    }
    if (!user || !ready.current) return;
    setSync('saving');
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      api('/api/profile/state', { method: 'PUT', body: { state } })
        .then(() => setSync('synced'))
        .catch(() => setSync('error'));
    }, 1200);
  }, [state, user]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);

  const toggleFavorite = useCallback((kind: keyof AppState['favorites'], id: string) => {
    setState((s) => {
      const list = s.favorites[kind];
      return { ...s, favorites: { ...s.favorites, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } };
    });
  }, []);
  const isFavorite = useCallback((kind: keyof AppState['favorites'], id: string) => state.favorites[kind].includes(id), [state.favorites]);

  const finishAuth = (r: { user: User; token: string; state: AppState | null }) => {
    setToken(r.token);
    setUser(r.user);
    setState((s) => merge(s, r.state));
    setSync('saving');
  };
  const login = async (email: string, password: string) => finishAuth(await api('/api/auth/login', { body: { email, password } }));
  const register = async (name: string, email: string, password: string) => finishAuth(await api('/api/auth/register', { body: { name, email, password } }));
  const logout = () => {
    api('/api/auth/logout', { body: {} }).catch(() => {});
    setToken(null);
    setUser(null);
    setSync('local');
  };

  const value = useMemo(() => ({ state, user, update, toggleFavorite, isFavorite, login, register, logout, syncStatus }), [state, user, update, toggleFavorite, isFavorite, syncStatus]);
  return <UserCtx.Provider value={value}>{children}</UserCtx.Provider>;
}

export function useUser() {
  const c = useContext(UserCtx);
  if (!c) throw new Error('UserProvider missing');
  return c;
}

export interface Achievement {
  id: string;
  title: string;
  text: string;
  icon: string;
  done: boolean;
}
export function achievements(s: AppState): Achievement[] {
  const chatted = Object.entries(s.chats).filter(([k, v]) => k !== 'assistant' && v.some((m) => m.role === 'user')).length + s.archive.filter((a) => a.chatId !== 'assistant').length;
  const eras = Object.values(s.eraProgress).filter((e) => e.visited).length;
  const best = Math.max(0, ...s.quizResults.map((q) => q.percent));
  const favs = s.favorites.characters.length + s.favorites.writers.length + s.favorites.works.length;
  return [
    { id: 'portal', title: 'Сквозь портал', text: 'Откройте первую литературную эпоху', icon: '⌛', done: eras >= 1 },
    { id: 'traveler', title: 'Путешественник во времени', text: 'Посетите все 7 эпох', icon: '🧭', done: eras >= 7 },
    { id: 'gallery', title: 'Знакомство с героями', text: 'Откройте страницы 5 героев', icon: '🎭', done: s.visitedCharacters.length >= 5 },
    { id: 'all-heroes', title: 'Весь пантеон', text: 'Откройте страницы всех 5 героев', icon: '👑', done: s.visitedCharacters.length >= 5 },
    { id: 'listener', title: 'Зритель премьеры', text: 'Прослушайте презентацию героя', icon: '🎬', done: s.presentations.length >= 1 },
    { id: 'speaker', title: 'Собеседник', text: 'Поговорите с героем', icon: '💬', done: chatted >= 1 },
    { id: 'salon', title: 'Хозяин салона', text: 'Поговорите с 5 разными героями', icon: '🕯', done: chatted >= 5 },
    { id: 'quiz', title: 'Эрудит', text: 'Наберите 80% и больше в викторине', icon: '🏆', done: best >= 80 },
    { id: 'lab', title: 'Литературовед', text: 'Проведите анализ текста в лаборатории', icon: '🔬', done: s.labRuns >= 1 },
    { id: 'translator', title: 'Толмач', text: 'Выполните литературный перевод', icon: '🌐', done: s.translations >= 1 },
    { id: 'collector', title: 'Коллекционер', text: 'Добавьте 5 элементов в избранное', icon: '★', done: favs >= 5 },
  ];
}
