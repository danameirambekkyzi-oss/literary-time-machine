import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
export const TEXT_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
/** Запасные модели: если основная недоступна или исчерпала лимит, запрос уходит к следующей. */
export const FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS || 'gemini-flash-lite-latest')
  .split(',')
  .map((m) => m.trim())
  .filter((m) => m && m !== TEXT_MODEL);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 45000);
export const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';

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
  if (/API key|API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(msg))
    return new AiError('auth', 'Ключ Gemini API недействителен или не имеет доступа к модели.');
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
  for (const model of [TEXT_MODEL, ...FALLBACK_MODELS]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await generateOnce(model, opts);
      } catch (e) {
        last = mapError(e);
        console.error(`[gemini] ${model} попытка ${attempt + 1}: ${last.code}`);
        if (last.code === 'auth' || last.code === 'not_configured' || last.code === 'safety') throw last;
        if (last.code === 'model') break; // модель недоступна — сразу к запасной
        if (last.code === 'quota' && /per.?day|daily/i.test(String((e as Error)?.message))) break; // дневной лимит — к запасной
        await sleep(800 * 2 ** attempt + Math.random() * 400);
      }
    }
  }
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
  let firstError: unknown = null;
  try {
    const it: any = await (ai() as any).interactions.create({
      model: TTS_MODEL,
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
      model: TTS_MODEL,
      contents: [{ role: 'user', parts: [{ text }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: { languageCode: 'ru', voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
      },
    });
    const a = findAudio(res.candidates?.[0]?.content?.parts);
    if (!a) throw new AiError('empty', 'Сервис озвучивания не вернул аудио.');
    return toPlayable(a);
  } catch (e) {
    console.error('[tts] interactions:', String((firstError as Error)?.message || firstError).slice(0, 300));
    throw mapError(e);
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

/** Самопроверка одной модели: короткий реальный запрос. Ключ в ответ не попадает. */
export async function probe(model: string): Promise<{ model: string; ok: boolean; ms: number; detail: string }> {
  const t = Date.now();
  try {
    const text = await generateOnce(model, { system: 'Отвечай одним словом по-русски.', messages: [{ role: 'user', text: 'Скажи «работает».' }], maxOutputTokens: 256 });
    return { model, ok: true, ms: Date.now() - t, detail: text.slice(0, 60) };
  } catch (e) {
    return { model, ok: false, ms: Date.now() - t, detail: mapError(e).message };
  }
}
