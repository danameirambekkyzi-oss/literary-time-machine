import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { characterById } from '../shared/characters';
import { aiConfigured, generate, synthesize, probe, discoverModels, candidateModels, AiError, TEXT_MODEL, type ChatMsg } from './gemini';
import { buildCharacterPrompt, ASSISTANT_PROMPT, buildAnalysisPrompt, ANALYSIS_TYPES, buildTranslatePrompt } from './prompts';
import * as store from './store';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));

/* ---------- Ограничение частоты запросов к ИИ ---------- */
const hits = new Map<string, number[]>();
function rateLimit(limit: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= limit) {
      res.status(429).json({ error: 'Слишком много запросов. Подождите минуту и попробуйте снова.' });
      return;
    }
    arr.push(now);
    hits.set(key, arr);
    next();
  };
}
const aiLimit = rateLimit(30, 60_000);

function cleanMessages(input: unknown, maxMsgs = 30, maxLen = 4000): ChatMsg[] {
  if (!Array.isArray(input)) throw new AiError('bad_request', 'Некорректный формат сообщений.');
  const msgs = input
    .filter((m) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
    .slice(-maxMsgs)
    .map((m) => ({ role: m.role, text: String(m.text).slice(0, maxLen) })) as ChatMsg[];
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw new AiError('bad_request', 'Сообщение не может быть пустым.');
  return msgs;
}

function sendError(res: Response, e: unknown) {
  if (e instanceof AiError) {
    const status = e.code === 'not_configured' ? 503 : e.code === 'bad_request' ? 400 : e.code === 'quota' ? 429 : 502;
    res.status(status).json({ error: e.message, code: e.code });
  } else {
    console.error(e);
    res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
  }
}

/* ---------- API ---------- */
app.get('/api/health', async (_req, res) => {
  let tts = false;
  if (aiConfigured()) {
    try {
      tts = (await discoverModels()).tts.length > 0;
    } catch {
      tts = false;
    }
  }
  res.json({ ok: true, ai: aiConfigured(), model: aiConfigured() ? TEXT_MODEL : null, tts });
});

/** Страница самопроверки ИИ: /api/selftest — делает настоящий короткий запрос к каждой модели. */
app.get('/api/selftest', rateLimit(3, 60_000), async (_req, res) => {
  const esc = (x: string) => x.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  let rows = '';
  let anyOk = false;
  if (!aiConfigured()) {
    rows = '<p class="bad">❌ Ключ GEMINI_API_KEY на сервере не задан. Добавьте его в настройках хостинга (Environment) и перезапустите сервис.</p>';
  } else {
    let found = '';
    try {
      const d = await discoverModels(true);
      found = d.error
        ? `<p class="bad">Список моделей получить не удалось: ${esc(d.error)}</p>`
        : `<p>Найдено моделей для текста: ${d.text.length} (${esc(d.text.slice(0, 6).join(', ') || '—')}); для озвучки: ${d.tts.length} (${esc(d.tts.slice(0, 3).join(', ') || '—')}).</p>`;
    } catch (e) {
      found = `<p class="bad">❌ ${esc((e as Error).message)}</p>`;
    }
    const models = await candidateModels().catch(() => [] as string[]);
    // проверяем по очереди и останавливаемся на первой рабочей модели — бережём лимит запросов
    const results: Awaited<ReturnType<typeof probe>>[] = [];
    for (const m of models.slice(0, 5)) {
      const r = await probe(m);
      results.push(r);
      if (r.ok) break;
    }
    anyOk = results.some((r) => r.ok);
    rows = found + results
      .map((r, i) => `<p class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✅' : '❌'} <b>${esc(r.model)}</b>${i ? ' (запасная)' : ' (первая в очереди)'} — ${r.ok ? `отвечает за ${r.ms} мс: «${esc(r.detail)}»` : esc(r.detail)}</p>`)
      .join('');
  }
  const verdict = aiConfigured() ? (anyOk ? '<h2 class="ok">✅ ИИ-чат работает</h2><p>Если какая-то модель помечена ❌, чат просто использует другую — это нормально.</p>' : '<h2 class="bad">ИИ-чат сейчас не отвечает</h2>') : '<h2 class="bad">ИИ не подключён</h2>';
  res.set('Cache-Control', 'no-store').type('html').send(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Проверка ИИ</title>
<style>body{background:#0c0806;color:#ece1cb;font:17px/1.6 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px}h1{color:#e5c98c;font-family:Georgia,serif}.ok{color:#9fd39a}.bad{color:#f0a597}a{color:#e5c98c}</style>
<h1>Литературная машина времени — проверка ИИ</h1>${verdict}${rows}<p><a href="/">← На сайт</a></p></html>`);
});

app.post('/api/chat/character', aiLimit, async (req, res) => {
  try {
    const c = characterById(String(req.body?.characterId || ''));
    if (!c) throw new AiError('bad_request', 'Персонаж не найден.');
    const messages = cleanMessages(req.body?.messages);
    const text = await generate({ system: buildCharacterPrompt(c), messages, temperature: 0.85, maxOutputTokens: 1200 });
    res.json({ text });
  } catch (e) {
    sendError(res, e);
  }
});

app.post('/api/assistant', aiLimit, async (req, res) => {
  try {
    const messages = cleanMessages(req.body?.messages, 30, 8000);
    const text = await generate({ system: ASSISTANT_PROMPT, messages, temperature: 0.6, maxOutputTokens: 3000 });
    res.json({ text });
  } catch (e) {
    sendError(res, e);
  }
});

app.post('/api/analyze', aiLimit, async (req, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    if (text.length < 20) throw new AiError('bad_request', 'Вставьте текст длиной не менее 20 символов.');
    if (text.length > 20000) throw new AiError('bad_request', 'Текст слишком длинный: максимум 20 000 символов.');
    const types = (Array.isArray(req.body?.types) ? req.body.types : []).filter((t: string) => t in ANALYSIS_TYPES);
    if (!types.length) throw new AiError('bad_request', 'Выберите хотя бы один тип анализа.');
    const mode = req.body?.mode === 'detailed' ? 'detailed' : 'brief';
    const result = await generate({
      system: buildAnalysisPrompt(types, mode),
      messages: [{ role: 'user', text: `Текст для анализа:\n"""\n${text}\n"""` }],
      temperature: 0.4,
      maxOutputTokens: mode === 'detailed' ? 6000 : 2500,
    });
    res.json({ text: result });
  } catch (e) {
    sendError(res, e);
  }
});

app.post('/api/translate', aiLimit, async (req, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    const from = String(req.body?.from || '');
    const to = String(req.body?.to || '');
    const style = String(req.body?.style || 'literary');
    const langs = ['ru', 'kk', 'en'];
    if (!text) throw new AiError('bad_request', 'Введите текст для перевода.');
    if (text.length > 8000) throw new AiError('bad_request', 'Текст слишком длинный: максимум 8 000 символов.');
    if (!langs.includes(from) || !langs.includes(to) || from === to) throw new AiError('bad_request', 'Выберите разные исходный язык и язык перевода.');
    const out = await generate({
      system: buildTranslatePrompt(from, to, style),
      messages: [{ role: 'user', text }],
      temperature: 0.4,
      maxOutputTokens: 4000,
    });
    const m = /===ПЕРЕВОД===\s*([\s\S]*?)(?:===КОММЕНТАРИЙ===\s*([\s\S]*))?$/.exec(out);
    res.json({ translation: (m?.[1] ?? out).trim(), notes: (m?.[2] ?? '').trim() });
  } catch (e) {
    sendError(res, e);
  }
});

/* Озвучивание презентации героя (Gemini TTS), с кэшем в памяти */
const ttsCache = new Map<string, { data: Buffer; mime: string }>();
app.post('/api/tts', rateLimit(10, 60_000), async (req, res) => {
  try {
    const c = characterById(String(req.body?.characterId || ''));
    if (!c) throw new AiError('bad_request', 'Персонаж не найден.');
    const idx = Number(req.body?.part ?? -1);
    const text = idx >= 0 ? c.presentation.script[idx] : c.presentation.script.join('\n\n');
    if (!text) throw new AiError('bad_request', 'Фрагмент не найден.');
    const key = `${c.id}:${idx}`;
    let audio = ttsCache.get(key);
    if (!audio) {
      const styled = `Прочитай по-русски выразительно, как актёр исторического фильма, от лица героя (${c.name}), в характере: ${c.traits.slice(0, 3).join(', ')}.\n\n${text}`;
      audio = await synthesize(styled, c.voice.gemini);
      ttsCache.set(key, audio);
    }
    res.setHeader('Content-Type', audio.mime);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.send(audio.data);
  } catch (e) {
    sendError(res, e);
  }
});

/* ---------- Авторизация ---------- */
const tokenOf = (req: Request) => (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || undefined;
const authLimit = rateLimit(15, 60_000);

app.post('/api/auth/register', authLimit, (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || String(name).trim().length < 2) return void res.status(400).json({ error: 'Укажите имя (не короче 2 символов).' });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return void res.status(400).json({ error: 'Укажите корректный e-mail.' });
  if (!password || String(password).length < 6) return void res.status(400).json({ error: 'Пароль должен быть не короче 6 символов.' });
  try {
    const { user, token } = store.register(String(name).slice(0, 60), String(email), String(password));
    res.json({ user: store.publicUser(user), token, state: user.state });
  } catch (e) {
    res.status(409).json({ error: (e as Error).message });
  }
});

app.post('/api/auth/login', authLimit, (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return void res.status(400).json({ error: 'Введите e-mail и пароль.' });
  try {
    const { user, token } = store.login(String(email), String(password));
    res.json({ user: store.publicUser(user), token, state: user.state });
  } catch (e) {
    res.status(401).json({ error: (e as Error).message });
  }
});

app.get('/api/auth/me', (req, res) => {
  const u = store.userByToken(tokenOf(req));
  if (!u) return void res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
  res.json({ user: store.publicUser(u), state: u.state });
});

app.post('/api/auth/logout', (req, res) => {
  store.logout(tokenOf(req));
  res.json({ ok: true });
});

app.put('/api/profile/state', (req, res) => {
  const u = store.userByToken(tokenOf(req));
  if (!u) return void res.status(401).json({ error: 'Требуется вход.' });
  store.saveState(u.id, req.body?.state ?? null);
  res.json({ ok: true });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Маршрут API не найден.' });
});

/* ---------- Фронтенд ---------- */
async function start() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const dist = path.resolve('dist');
    if (!fs.existsSync(dist)) console.warn('Папка dist не найдена — выполните npm run build');
    app.use(express.static(dist, { maxAge: '7d', index: false }));
    app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LITERARY TIME MACHINE AI → http://localhost:${PORT}  (ИИ: ${aiConfigured() ? 'подключён' : 'нет ключа GEMINI_API_KEY'})`);
  });
}
start();
