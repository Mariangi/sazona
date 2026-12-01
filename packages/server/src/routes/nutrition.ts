import { FastifyInstance } from 'fastify';
import { db, schema } from '../db/index.js';
import { saveImageFromDataUri } from '../services/images.js';
import { authMiddleware } from '../auth/middleware.js';
import { geminiLimit } from '../auth/rateLimits.js';
import { analyzeMealRequestSchema, analyzeMealTextRequestSchema, createNutritionLogSchema, nutritionGoalSchema } from '@sasona/shared';
import { analyzeMealFromText, DeepSeekNotConfiguredError, NoFoodError } from '../services/nutritionText.js';
import { analyzeMealFromImage, GeminiNotConfiguredError, GeminiRecognitionError } from '../services/nutritionAnalysis.js';
import { eq, desc, and } from 'drizzle-orm';


export function nutritionRoutes(app: FastifyInstance) {
  app.post('/api/nutrition/analyze', { preHandler: authMiddleware, config: geminiLimit }, async (request, reply) => {
    const parsed = analyzeMealRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ message: 'Datos inválidos', statusCode: 400 });
    }

    const matches = parsed.data.imageBase64.match(/^data:(image\/\w+);base64,(.+)$/);
    if (!matches) {
      return reply.status(400).send({ message: 'Formato de imagen inválido', statusCode: 400 });
    }
    const [, mimeType, base64Data] = matches;

    try {
      const analysis = await analyzeMealFromImage(base64Data, mimeType);
      return analysis;
    } catch (err) {
      if (err instanceof GeminiNotConfiguredError) {
        request.log.error(err, 'Gemini no configurado');
        return reply.status(500).send({ message: 'El análisis nutricional no está disponible', statusCode: 500 });
      }
      if (err instanceof GeminiRecognitionError) {
        request.log.warn(err, 'Fallo al analizar la comida');
        return reply.status(502).send({ message: 'No se pudo analizar la foto, intentá de nuevo', statusCode: 502 });
      }
      request.log.error(err, 'Error inesperado analizando comida');
      return reply.status(502).send({ message: 'No se pudo analizar la foto, intentá de nuevo', statusCode: 502 });
    }
  });

  app.post('/api/nutrition/analyze-text', { preHandler: authMiddleware, config: geminiLimit }, async (request, reply) => {
    const parsed = analyzeMealTextRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ message: parsed.error.errors[0].message, statusCode: 400 });
    }

    try {
      return await analyzeMealFromText(parsed.data.text);
    } catch (err) {
      if (err instanceof DeepSeekNotConfiguredError) {
        request.log.error(err, 'DeepSeek no configurado');
        return reply.status(503).send({ message: 'El análisis por texto todavía no está configurado en el servidor', statusCode: 503 });
      }
      if (err instanceof NoFoodError) {
        return reply.status(422).send({ message: 'No reconocimos una comida en el texto, probá describirla de otra forma', statusCode: 422 });
      }
      request.log.warn(err, 'Fallo al analizar el texto');
      return reply.status(502).send({ message: 'No se pudo analizar el texto, intentá de nuevo', statusCode: 502 });
    }
  });

  app.get('/api/nutrition/goal', { preHandler: authMiddleware }, async (request) => {
    const { userId } = (request as any).user;

    const row = db.select().from(schema.nutritionGoals)
      .where(eq(schema.nutritionGoals.userId, userId))
      .get();

    return {
      goal: row ? { calories: row.calories, protein: row.protein, fat: row.fat, carbs: row.carbs } : null,
    };
  });

  app.put('/api/nutrition/goal', { preHandler: authMiddleware }, async (request, reply) => {
    const parsed = nutritionGoalSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ message: parsed.error.errors[0].message, statusCode: 400 });
    }

    const { userId } = (request as any).user;
    const values = { ...parsed.data, updatedAt: new Date().toISOString() };

    db.insert(schema.nutritionGoals)
      .values({ userId, ...values })
      .onConflictDoUpdate({ target: schema.nutritionGoals.userId, set: values })
      .run();

    return { goal: parsed.data };
  });

  app.delete('/api/nutrition/goal', { preHandler: authMiddleware }, async (request) => {
    const { userId } = (request as any).user;

    db.delete(schema.nutritionGoals).where(eq(schema.nutritionGoals.userId, userId)).run();

    return { goal: null };
  });

  app.get('/api/nutrition/logs', { preHandler: authMiddleware }, async (request) => {
    const { userId } = (request as any).user;

    const logs = db.select().from(schema.nutritionLogs)
      .where(eq(schema.nutritionLogs.userId, userId))
      .orderBy(desc(schema.nutritionLogs.createdAt))
      .all();

    return logs.map(log => ({
      id: log.id,
      imageUrl: log.imageUrl,
      foodName: log.foodName,
      servingDescription: log.servingDescription,
      calories: log.calories,
      protein: log.protein,
      fat: log.fat,
      carbs: log.carbs,
      createdAt: log.createdAt,
    }));
  });

  app.post('/api/nutrition/logs', { preHandler: authMiddleware }, async (request, reply) => {
    const parsed = createNutritionLogSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        message: parsed.error.errors[0].message,
        statusCode: 400,
      });
    }

    const { imageBase64, foodName, servingDescription, calories, protein, fat, carbs } = parsed.data;
    const { userId } = (request as any).user;

    const imageUrl = imageBase64 ? await saveImageFromDataUri(imageBase64, 'meal') : null;

    const log = db.insert(schema.nutritionLogs).values({
      userId,
      imageUrl,
      foodName,
      servingDescription: servingDescription || null,
      calories,
      protein,
      fat,
      carbs,
    }).returning().get();

    return {
      id: log.id,
      imageUrl: log.imageUrl,
      foodName: log.foodName,
      servingDescription: log.servingDescription,
      calories: log.calories,
      protein: log.protein,
      fat: log.fat,
      carbs: log.carbs,
      createdAt: log.createdAt,
    };
  });

  app.delete('/api/nutrition/logs/:id', { preHandler: authMiddleware }, async (request, reply) => {
    const { userId } = (request as any).user;
    const id = Number((request.params as { id: string }).id);

    const existing = db.select().from(schema.nutritionLogs)
      .where(and(eq(schema.nutritionLogs.id, id), eq(schema.nutritionLogs.userId, userId)))
      .get();

    if (!existing) {
      return reply.status(404).send({ message: 'Registro no encontrado', statusCode: 404 });
    }

    db.delete(schema.nutritionLogs).where(eq(schema.nutritionLogs.id, id)).run();

    return { message: 'Registro eliminado' };
  });
}
