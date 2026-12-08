/**
 * Простое файловое хранилище пользователей (data/db.json).
 * Подходит для демонстрации и одиночного сервера. Для продакшена замените
 * реализацию этого модуля на базу данных (Firestore, PostgreSQL и т. п.) —
 * интерфейс функций останется тем же.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
  state: unknown;
}
interface Db {
  users: UserRecord[];
  sessions: Record<string, { userId: string; expires: number }>;
}

const DB_PATH = path.resolve(process.env.DATA_DIR || 'data', 'db.json');
let db: Db = { users: [], sessions: {} };
try {
  db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
} catch {
  /* новая база */
}
let saveTimer: NodeJS.Timeout | null = null;
function persist() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      fs.writeFileSync(DB_PATH, JSON.stringify(db));
    } catch (e) {
      console.error('[store] не удалось сохранить базу', e);
    }
  }, 300);
}

const hashPw = (pw: string, salt: string) => crypto.scryptSync(pw, salt, 64).toString('hex');
const SESSION_MS = 1000 * 60 * 60 * 24 * 30;

export function publicUser(u: UserRecord) {
  return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt };
}

export function register(name: string, email: string, password: string) {
  email = email.trim().toLowerCase();
  if (db.users.some((u) => u.email === email)) throw new Error('Пользователь с таким e-mail уже зарегистрирован.');
  const salt = crypto.randomBytes(16).toString('hex');
  const u: UserRecord = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email,
    salt,
    hash: hashPw(password, salt),
    createdAt: new Date().toISOString(),
    state: null,
  };
  db.users.push(u);
  persist();
  return { user: u, token: createSession(u.id) };
}

export function login(email: string, password: string) {
  const u = db.users.find((x) => x.email === email.trim().toLowerCase());
  if (!u) throw new Error('Неверный e-mail или пароль.');
  const h = hashPw(password, u.salt);
  if (!crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(u.hash, 'hex'))) throw new Error('Неверный e-mail или пароль.');
  return { user: u, token: createSession(u.id) };
}

function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId, expires: Date.now() + SESSION_MS };
  persist();
  return token;
}

export function userByToken(token?: string) {
  if (!token) return null;
  const s = db.sessions[token];
  if (!s || s.expires < Date.now()) return null;
  return db.users.find((u) => u.id === s.userId) ?? null;
}

export function logout(token?: string) {
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    persist();
  }
}

export function saveState(userId: string, state: unknown) {
  const u = db.users.find((x) => x.id === userId);
  if (u) {
    u.state = state;
    persist();
  }
}
