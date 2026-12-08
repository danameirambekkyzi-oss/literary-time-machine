import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
export const TEXT_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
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
  if (/SAFETY|blocked/i.test(msg)) return new AiError('safety', 'Ответ был заблокирован фильтрами безопасности. Переформулируйте вопрос.');
  return new AiError('upstream', 'Сервис ИИ временно недоступен. Повторите попытку.');
}

export async function generate(opts: {
  system: string;
  messages: ChatMsg[];
  temperature?: number;
  maxOutputTokens?: number;
}): Promise<string> {
  try {
    const res = await ai().models.generateContent({
      model: TEXT_MODEL,
      contents: opts.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      config: {
        systemInstruction: opts.system,
        temperature: opts.temperature ?? 0.8,
        maxOutputTokens: opts.maxOutputTokens ?? 2048,
      },
    });
    const text = res.text?.trim();
    if (!text) throw new AiError('empty', 'Модель вернула пустой ответ. Попробуйте переформулировать запрос.');
    return text;
  } catch (e) {
    throw mapError(e);
  }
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
