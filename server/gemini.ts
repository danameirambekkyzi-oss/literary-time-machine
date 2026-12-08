import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
/** Модели, заданные вручную (необязательно). Если не заданы или недоступны — сервер сам находит рабочие модели у Google. */
const ENV_MODELS = [process.env.GEMINI_MODEL, ...(process.env.GEMINI_FALLBACK_MODELS || '').split(',')]
  .map((m) => (m || '').trim())
  .filter(Boolean);
export const TEXT_MODEL = ENV_MODELS[0] || 'auto';
export const FALLBACK_MODELS: string[] = [];

const EXCLUDE = /tts|image|audio|live|embed|vision|computer|robotics|veo|imagen|aqa|learnlm|banana|exp-|thinking|gemma|nano|deep-?research|search/i;
let discovered: { text: string[]; tts: string[]; at: number; error?: string } | null = null;

function versionOf(name: string): number {
  const m = /gemini-(\d+(?:\.\d+)?)/.exec(name);
  return m ? parseFloat(m[1]) : 0;
}

/** Получить у Google список доступных этому ключу моделей и выбрать подходящие. Кэш на 1 час. */
export async function discoverModels(force = false): Promise<{ text: string[]; tts: string[]; error?: string }> {
  if (discovered && !force && Date.now() - discovered.at < 3600_000) return discovered;
  const all: { name: string; actions: string[] }[] = [];
  try {
    const pager: any = await ai().models.list({ config: { pageSize: 200 } });
    for await (const m of pager) all.push({ name: String(m.name || '').replace(/^models\//, ''), actions: m.supportedActions || [] });
  } catch (e) {
    const err = mapError(e);
    if (err.code === 'auth' || err.code === 'not_configured') throw err;
    discovered = { text: [], tts: [], at: Date.now(), error: err.message };
    return discovered;
  }
  const gen = all.filter((m) => m.actions.length === 0 || m.actions.includes('generateContent'));
  const score = (n: string) =>
    versionOf(n) * 10 + (/latest/.test(n) ? 1 : 0) - (/preview/.test(n) ? 0.5 : 0) - (/lite/.test(n) ? 3 : 0);
  let text = gen
    .map((m) => m.name)
    .filter((n) => /^gemini/.test(n) && /flash/.test(n) && !EXCLUDE.test(n))
    .sort((a, b) => score(b) - score(a));
  // старые поколения Google закрывает для новых пользователей — берём их, только если новых нет
  if (text.some((n) => versionOf(n) >= 3)) text = text.filter((n) => versionOf(n) >= 3);
  const tts = gen
    .map((m) => m.name)
    .filter((n) => /^gemini/.test(n) && /tts/.test(n))
    .sort((a, b) => versionOf(b) - versionOf(a) - (/flash/.test(b) ? 0.1 : 0) + (/flash/.test(a) ? 0.1 : 0));
  discovered = { text, tts, at: Date.now() };
  return discovered;
}

/** Перегруженные модели временно уходят в конец очереди; последняя успешная — в начало. */
const cooldown = new Map<string, number>();
const dead = new Set<string>();
let lastGood = '';
/** Модель перегружена или исчерпала лимит: в минуту — пауза 2 мин, за день — 1 час. */
export function markBusy(model: string, raw = '') {
  const daily = /per.?day|PerDay|daily/i.test(raw);
  cooldown.set(model, Date.now() + (daily ? 3600_000 : 120_000));
  if (lastGood === model) lastGood = '';
}
export function markDead(model: string) {
  dead.add(model);
  if (lastGood === model) lastGood = '';
}
export function markGood(model: string) {
  cooldown.delete(model);
  lastGood = model;
}

/** Порядок моделей для запроса: последняя успешная, заданные вручную, лучшие найденные; занятые — в конце. */
export async function candidateModels(): Promise<string[]> {
  const d = await discoverModels();
  const avail = new Set(d.text);
  const manual = d.text.length ? ENV_MODELS.filter((m) => avail.has(m)) : ENV_MODELS;
  let list = [...new Set([...(lastGood ? [lastGood] : []), ...manual, ...d.text])].filter((m) => !dead.has(m));
  if (!list.length) list = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
  const now = Date.now();
  const busy = (m: string) => (cooldown.get(m) || 0) > now;
  list = [...list.filter((m) => !busy(m)), ...list.filter(busy)];
  return list.slice(0, 8);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 45000);
export const TTS_MODEL = process.env.GEMINI_TTS_MODEL || '';
async function ttsModels(): Promise<string[]> {
  const d = await discoverModels().catch(() => ({ tts: [] as string[] }));
  const list = [TTS_MODEL, ...d.tts].filter(Boolean);
  return [...new Set(list)].slice(0, 3);
}

let client: GoogleGenAI | null = null;
export function aiConfigured(): boolean {
  return Boolean(apiKey);
}
function ai(): GoogleGenAI {
  if (!apiKey) throw new AiError('not_configured', 'ИИ не подключён: на сервере не задана переменная окружения GEMINI_API_KEY.');
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

export class AiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export interface ChatMsg {
  role: 'user' | 'model';
  text: string;
}

function mapError(e: unknown): AiError {
  if (e instanceof AiError) return e;
  const msg = String((e as Error)?.message || e);
  console.error('[gemini]', msg);
  if (/API_KEY_INVALID|API key not valid|API key expired|"code":\s*401|UNAUTHENTICATED/i.test(msg))
    return new AiError('auth', 'Ключ Gemini API недействителен или не имеет доступа к модели.');
  // 403 по конкретной модели — эта модель недоступна ключу, но другие могут работать
  if (/PERMISSION_DENIED|"code":\s*403/i.test(msg)) return new AiError('model', 'Эта модель Gemini недоступна для вашего ключа.');
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg))
    return new AiError('quota', 'Превышен лимит запросов к Gemini API. Попробуйте чуть позже.');
  if (/404|not found|NOT_FOUND/i.test(msg))
    return new AiError('model', 'Модель Gemini недоступна. Проверьте переменную GEMINI_MODEL на сервере.');
  if (/timeout|timed out|ETIMEDOUT|ECONNRESET|fetch failed/i.test(msg)) return new AiError('timeout', 'Сервис ИИ отвечает слишком долго. Повторите попытку.');
  if (/SAFETY|blocked/i.test(msg)) return new AiError('safety', 'Ответ был заблокирован фильтрами безопасности. Переформулируйте вопрос.');
  return new AiError('upstream', 'Сервис ИИ временно недоступен. Повторите попытку.');
}

async function generateOnce(model: string, opts: GenerateOpts): Promise<string> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await ai().models.generateContent({
      model,
      contents: opts.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      config: {
        systemInstruction: opts.system,
        temperature: opts.temperature ?? 0.8,
        // запас под «размышления» модели, чтобы ответ не обрезался
        maxOutputTokens: Math.max(opts.maxOutputTokens ?? 2048, 8192),
        abortSignal: ctl.signal,
      },
    });
    const text = res.text?.trim();
    if (!text) {
      const reason = res.candidates?.[0]?.finishReason || res.promptFeedback?.blockReason || '';
      if (/SAFETY|BLOCK|PROHIBITED/i.test(String(reason))) throw new AiError('safety', 'Ответ был заблокирован фильтрами безопасности. Переформулируйте вопрос.');
      throw new AiError('empty', 'Модель вернула пустой ответ.');
    }
    return text;
  } catch (e) {
    if (ctl.signal.aborted) throw new AiError('timeout', 'Сервис ИИ отвечает слишком долго.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

interface GenerateOpts {
  system: string;
  messages: ChatMsg[];
  temperature?: number;
  maxOutputTokens?: number;
}

/**
 * Надёжная генерация: до 3 попыток на модель с паузой (временные сбои, 429 в минуту, 5xx, таймаут),
 * затем переход на запасную модель. Ошибки ключа и фильтров безопасности не повторяются.
 */
export async function generate(opts: GenerateOpts): Promise<string> {
  let last: AiError | null = null;
  const started = Date.now();
  const models = await candidateModels();
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (Date.now() - started > 75_000) break;
      try {
        const text = await generateOnce(model, opts);
        markGood(model);
        return text;
      } catch (e) {
        last = mapError(e);
        const raw = String((e as Error)?.message || '');
        console.error(`[gemini] ${model} попытка ${attempt + 1}: ${last.code}`);
        if (last.code === 'auth' || last.code === 'not_configured' || last.code === 'safety') throw last;
        if (last.code === 'model') {
          markDead(model); // модель недоступна этому ключу — больше не пробуем
          break;
        }
        if (/503|UNAVAILABLE|high demand|overloaded|RESOURCE_EXHAUSTED|429/i.test(raw) || last.code === 'timeout') {
          markBusy(model, raw); // перегружена или лимит — не ждём, переходим к следующей модели
          break;
        }
        await sleep(600 + Math.random() * 400);
      }
    }
  }
  if (last?.code === 'model') discovered = null; // при следующем запросе список моделей обновится
  throw last ?? new AiError('upstream', 'Сервис ИИ временно недоступен. Повторите попытку.');
}

function findAudio(node: any, depth = 0): { data: string; mime?: string; rate?: number } | null {
  if (!node || typeof node !== 'object' || depth > 6) return null;
  if (node.type === 'audio' && typeof node.data === 'string') return { data: node.data, mime: node.mime_type, rate: node.sample_rate };
  if (node.inlineData?.data && /audio/.test(node.inlineData.mimeType || 'audio')) return { data: node.inlineData.data, mime: node.inlineData.mimeType };
  for (const v of Array.isArray(node) ? node : Object.values(node)) {
    const r = findAudio(v, depth + 1);
    if (r) return r;
  }
  return null;
}

function toPlayable(a: { data: string; mime?: string; rate?: number }): { data: Buffer; mime: string } {
  const raw = Buffer.from(a.data, 'base64');
  const mime = a.mime || '';
  if (/wav|mpeg|mp3|ogg|opus|aac/i.test(mime) && !/L16|pcm/i.test(mime)) return { data: raw, mime };
  const rate = a.rate || Number(/rate=(\d+)/.exec(mime)?.[1] || 24000);
  return { data: pcmToWav(raw, rate), mime: 'audio/wav' };
}

/**
 * Синтез речи Gemini TTS. Сначала используется Interactions API, при ошибке —
 * generateContent со speechConfig (для моделей/версий API, где он поддерживается).
 */
export async function synthesize(text: string, voice: string): Promise<{ data: Buffer; mime: string }> {
  const models = await ttsModels();
  if (!models.length) throw new AiError('model', 'Модель озвучивания Gemini недоступна для этого ключа.');
  let last: unknown = null;
  for (const model of models) {
    try {
      return await synthesizeWith(model, text, voice);
    } catch (e) {
      last = e;
      const err = mapError(e);
      if (err.code === 'auth' || err.code === 'not_configured') throw err;
    }
  }
  throw mapError(last);
}

async function synthesizeWith(model: string, text: string, voice: string): Promise<{ data: Buffer; mime: string }> {
  let firstError: unknown = null;
  try {
    const it: any = await (ai() as any).interactions.create({
      model,
      input: text,
      response_modalities: ['audio'],
      generation_config: { speech_config: [{ voice, language: 'ru' }] },
    });
    const a = findAudio(it?.outputs ?? it);
    if (a) return toPlayable(a);
    firstError = new AiError('empty', 'Сервис озвучивания не вернул аудио.');
  } catch (e) {
    if (e instanceof AiError && e.code === 'not_configured') throw e;
    firstError = e;
  }
  try {
    const res = await ai().models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
      },
    });
    const a = findAudio(res.candidates?.[0]?.content?.parts);
    if (!a) throw new AiError('empty', 'Сервис озвучивания не вернул аудио.');
    return toPlayable(a);
  } catch (e) {
    console.error(`[tts] ${model} interactions:`, scrub(String((firstError as Error)?.message || firstError)));
    throw e;
  }
}

function pcmToWav(pcm: Buffer, sampleRate: number, channels = 1, bits = 16): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bits) / 8;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE((channels * bits) / 8, 32);
  header.writeUInt16LE(bits, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

/** Убрать из текста ошибки всё, похожее на ключ. */
export function scrub(x: string): string {
  return x.replace(/AIza[0-9A-Za-z_-]{10,}/g, '***').replace(/key=[^&\s"]+/gi, 'key=***').slice(0, 700);
}

/** Самопроверка одной модели: короткий реальный запрос. Ключ в ответ не попадает. */
export async function probe(model: string): Promise<{ model: string; ok: boolean; ms: number; detail: string }> {
  const t = Date.now();
  try {
    const text = await generateOnce(model, { system: 'Отвечай одним словом по-русски.', messages: [{ role: 'user', text: 'Скажи «работает».' }], maxOutputTokens: 256 });
    markGood(model);
    return { model, ok: true, ms: Date.now() - t, detail: text.slice(0, 60) };
  } catch (e) {
    const raw = String((e as Error)?.message);
    if (/503|UNAVAILABLE|high demand|429/i.test(raw)) markBusy(model, raw);
    if (mapError(e).code === 'model') markDead(model);
    return { model, ok: false, ms: Date.now() - t, detail: `${mapError(e).message} [${scrub(String((e as Error)?.message || e))}]` };
  }
}
