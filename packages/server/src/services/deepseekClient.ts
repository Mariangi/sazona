const API_BASE = 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-flash';

class DeepSeekNotConfiguredError extends Error {}
class DeepSeekError extends Error {}

function getApiKey(): string {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new DeepSeekNotConfiguredError('DEEPSEEK_API_KEY no configurada');
  }
  return apiKey;
}

async function post(path: string, init: { headers?: Record<string, string>; body: string | FormData }, timeoutMs: number): Promise<unknown> {
  const apiKey = getApiKey();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { ...init.headers, Authorization: `Bearer ${apiKey}` },
      body: init.body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    throw new DeepSeekError(`No se pudo conectar con DeepSeek: ${(err as Error).name}`);
  }

  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    throw new DeepSeekError(`DeepSeek respondió ${res.status}: ${detail}`);
  }

  try {
    return await res.json();
  } catch (err) {
    throw new DeepSeekError(`No se pudo leer la respuesta de DeepSeek: ${(err as Error).name}`);
  }
}

interface JsonRequest {
  system: string;
  user: string;
  maxTokens: number;
  timeoutMs: number;
}

/** Pide una respuesta en modo JSON y la devuelve ya parseada (sin validar su forma). */
export async function askDeepSeekJson({ system, user, maxTokens, timeoutMs }: JsonRequest): Promise<unknown> {
  async function ask(): Promise<string> {
    const data = (await post('/chat/completions', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
        thinking: { type: 'disabled' },
        temperature: 0.2,
        max_tokens: maxTokens,
      }),
    }, timeoutMs)) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content?.trim() ?? '';
  }

  // El modo JSON a veces devuelve el contenido vacío: se reintenta una vez.
  const content = (await ask()) || (await ask());

  try {
    return JSON.parse(content);
  } catch {
    throw new DeepSeekError('La respuesta de DeepSeek no es JSON válido');
  }
}

/** Transcribe un WAV PCM de 16 bits (hasta 120 s y 8 MiB). El idioma lo detecta DeepSeek. */
export async function transcribeWav(audio: Buffer, timeoutMs: number): Promise<string> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: 'audio/wav' }), 'audio.wav');

  const data = (await post('/v1/tools/asr', { body: form }, timeoutMs)) as { text?: unknown };
  if (typeof data.text !== 'string') {
    throw new DeepSeekError('Respuesta de transcripción con formato inesperado');
  }
  return data.text.trim();
}

export { DeepSeekNotConfiguredError, DeepSeekError };
