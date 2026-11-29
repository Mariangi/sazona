import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../auth/middleware.js';
import { dictationLimit } from '../auth/rateLimits.js';
import { recipeFromAudioRequestSchema } from '@sasona/shared';
import { recipeFromAudio, NoSpeechError, NoRecipeError } from '../services/recipeDictation.js';
import { DeepSeekNotConfiguredError } from '../services/deepseekClient.js';

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

function decodeWav(dataUri: string): Buffer | null {
  const prefix = 'data:audio/wav;base64,';
  if (!dataUri.startsWith(prefix)) return null;
  const audio = Buffer.from(dataUri.slice(prefix.length), 'base64');
  const isWav = audio.length > 44
    && audio.toString('ascii', 0, 4) === 'RIFF'
    && audio.toString('ascii', 8, 12) === 'WAVE';
  return isWav && audio.length <= MAX_AUDIO_BYTES ? audio : null;
}

export function recipeDictationRoutes(app: FastifyInstance) {
  app.post('/api/recipes/from-audio', { preHandler: authMiddleware, config: dictationLimit }, async (request, reply) => {
    const parsed = recipeFromAudioRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ message: parsed.error.errors[0].message, statusCode: 400 });
    }

    const audio = decodeWav(parsed.data.audioBase64);
    if (!audio) {
      return reply.status(400).send({ message: 'Formato de audio inválido', statusCode: 400 });
    }

    try {
      return await recipeFromAudio(audio);
    } catch (err) {
      if (err instanceof DeepSeekNotConfiguredError) {
        request.log.error(err, 'DeepSeek no configurado');
        return reply.status(503).send({ message: 'El dictado de recetas todavía no está configurado en el servidor', statusCode: 503 });
      }
      if (err instanceof NoSpeechError) {
        return reply.status(422).send({ message: 'No escuchamos nada, revisá el micrófono y probá de nuevo', statusCode: 422 });
      }
      if (err instanceof NoRecipeError) {
        return reply.status(422).send({ message: 'No reconocimos una receta en el audio, probá contar los ingredientes y los pasos', statusCode: 422 });
      }
      request.log.warn(err, 'Fallo al dictar la receta');
      return reply.status(502).send({ message: 'No se pudo procesar el audio, intentá de nuevo', statusCode: 502 });
    }
  });
}
