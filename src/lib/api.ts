export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

const TOKEN_KEY = 'ltm.token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export const DEMO = Boolean(import.meta.env.VITE_DEMO);
export const DEMO_MSG = 'Это пробная (демо) версия без сервера: функции ИИ, регистрация и вход работают только после запуска сервера с ключом GEMINI_API_KEY. Гостевой режим доступен.';

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  if (DEMO) throw new ApiError(DEMO_MSG, 503, 'demo');
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  let res: Response;
  try {
    res = await fetch(path, { method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'), headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, signal: opts.signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError('Нет связи с сервером. Проверьте подключение к интернету.', 0);
  }
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json().catch(() => ({})) : null;
  if (!res.ok) throw new ApiError(data?.error || `Ошибка сервера (${res.status}).`, res.status, data?.code);
  return data as T;
}

export interface Health { ok: boolean; ai: boolean; model: string | null; tts?: boolean }
let healthPromise: Promise<Health> | null = null;
export function getHealth(): Promise<Health> {
  if (DEMO) return Promise.resolve({ ok: true, ai: false, model: null });
  if (!healthPromise) healthPromise = api<Health>('/api/health').catch(() => ({ ok: false, ai: false, model: null }));
  return healthPromise;
}

export interface MediaManifest {
  portraits: Record<string, { src: string; focus?: string }>;
  videos: Record<string, { src: string; poster?: string }>;
  audio: Record<string, string>;
}
let mediaPromise: Promise<MediaManifest> | null = null;
export function getMedia(): Promise<MediaManifest> {
  if (!mediaPromise)
    mediaPromise = fetch(DEMO ? 'media/manifest.json' : '/media/manifest.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: any) => ({ portraits: m.portraits || {}, videos: m.videos || {}, audio: m.audio || {} }))
      .then((m: MediaManifest) => (DEMO ? fixPaths(m) : m))
      .catch(() => ({ portraits: {}, videos: {}, audio: {} }));
  return mediaPromise;
}

const rel = (u: string) => (u.startsWith('/') ? u.slice(1) : u);
function fixPaths(m: MediaManifest): MediaManifest {
  const portraits = Object.fromEntries(Object.entries(m.portraits).map(([k, v]) => [k, { ...v, src: rel(v.src) }]));
  const videos = Object.fromEntries(Object.entries(m.videos).map(([k, v]) => [k, { src: rel(v.src), poster: v.poster && rel(v.poster) }]));
  const audio = Object.fromEntries(Object.entries(m.audio).map(([k, v]) => [k, rel(v)]));
  return { portraits, videos, audio };
}
