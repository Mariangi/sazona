import { z } from 'zod';
import { CATEGORIES } from './categories.js';

export const registerSchema = z.object({
  email: z.string().email('Email inválido'),
  username: z.string().min(3, 'Usuario debe tener al menos 3 caracteres').max(30),
  password: z.string().min(6, 'Contraseña debe tener al menos 6 caracteres'),
});

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

export const ingredientSchema = z.object({
  name: z.string().min(1, 'Nombre del ingrediente requerido'),
  quantity: z.string().optional().default(''),
  unit: z.string().optional().default(''),
});

export const stepSchema = z.object({
  description: z.string().min(1, 'Descripción del paso requerida'),
});

export const createRecipeSchema = z.object({
  name: z.string().min(1, 'Nombre de la receta requerido'),
  imageBase64: z.string().optional(),
  servings: z.coerce.number().int().min(1, 'Al menos 1 comensal'),
  prepTime: z.coerce.number().int().min(1, 'Tiempo mínimo 1 minuto'),
  category: z.string().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  ingredients: z.array(ingredientSchema).min(1, 'Al menos un ingrediente'),
  steps: z.array(stepSchema).min(1, 'Al menos un paso'),
});

export const updateRecipeSchema = z.object({
  name: z.string().min(1, 'Nombre de la receta requerido'),
  imageBase64: z.string().optional(),
  servings: z.coerce.number().int().min(1, 'Al menos 1 comensal'),
  prepTime: z.coerce.number().int().min(1, 'Tiempo mínimo 1 minuto'),
  category: z.string().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  ingredients: z.array(ingredientSchema).min(1, 'Al menos un ingrediente'),
  steps: z.array(stepSchema).min(1, 'Al menos un paso'),
});

export const updateProfileSchema = z.object({
  email: z.string().email('Email inválido'),
  username: z.string().min(3, 'Usuario debe tener al menos 3 caracteres').max(30),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Contraseña actual requerida'),
  newPassword: z.string().min(6, 'Nueva contraseña debe tener al menos 6 caracteres'),
});

export const avatarSchema = z.object({
  avatarBase64: z.string().min(1, 'Imagen requerida'),
});

export const createGroupSchema = z.object({
  name: z.string().min(1, 'Nombre del grupo requerido').max(50),
});

export const updateGroupSchema = z.object({
  name: z.string().min(1, 'Nombre del grupo requerido').max(50),
});

export const joinGroupSchema = z.object({
  inviteCode: z.string().min(1, 'Código de invitación requerido'),
});

export const createMessageSchema = z.object({
  message: z.string().optional(),
  recipeId: z.number().int().positive().optional(),
}).refine(data => data.message || data.recipeId, {
  message: 'Debes escribir un mensaje o elegir una receta',
});

export const castVoteSchema = z.object({
  vote: z.enum(['si', 'no', 'tal_vez']),
});

export const createShoppingListSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  items: z.array(z.object({
    name: z.string().min(1),
    quantity: z.string().optional(),
    unit: z.string().optional(),
  })),
});

export const createMealPlanSchema = z.object({
  weekStart: z.string().min(1, 'Fecha requerida'),
});

export const updateMealPlanEntriesSchema = z.object({
  entries: z.array(z.object({
    dayOfWeek: z.number().int().min(0).max(6),
    mealType: z.string().min(1),
    recipeId: z.number().int().positive(),
  })),
});

export const findIngredientsSchema = z.object({
  ingredients: z.array(z.string().min(1)).min(1, 'Al menos un ingrediente'),
  allowExtra: z.boolean(),
});

export const submitSwipeLikeSchema = z.object({
  recipeId: z.number().int().positive(),
});

export const recognizeIngredientsRequestSchema = z.object({
  imageBase64: z.string().min(1, 'Imagen requerida'),
});

export const recognizeIngredientsResponseSchema = z.object({
  ingredients: z.array(z.string().min(1)),
});

export const analyzeMealRequestSchema = z.object({
  imageBase64: z.string().min(1, 'Imagen requerida'),
});

export const analyzeMealTextRequestSchema = z.object({
  text: z.string().trim().min(3, 'Contanos qué comiste').max(500, 'El texto es demasiado largo (máximo 500 caracteres)'),
});

export const analyzeMealResponseSchema = z.object({
  foodName: z.string().min(1),
  servingDescription: z.string().optional().default(''),
  calories: z.number(),
  protein: z.number(),
  fat: z.number(),
  carbs: z.number(),
});

// WAV de hasta 8 MiB (límite de la transcripción) en base64.
export const recipeFromAudioRequestSchema = z.object({
  audioBase64: z.string().min(1, 'Audio requerido').max(11_200_000, 'El audio es demasiado largo'),
});

// Borrador que arma la IA a partir del dictado: lo que no se dijo (o vino mal) queda vacío.
const optionalText = z.string().trim().catch('');
const optionalCount = z.coerce.number().int().min(1).nullable().catch(null);

export const recipeDraftSchema = z.object({
  name: optionalText,
  category: z.enum(CATEGORIES).nullable().catch(null),
  difficulty: z.coerce.number().int().min(1).max(5).nullable().catch(null),
  servings: optionalCount,
  prepTime: optionalCount,
  ingredients: z.array(z.object({
    name: optionalText,
    // El modelo a veces manda la cantidad como número.
    quantity: z.coerce.string().trim().catch(''),
    unit: optionalText,
  })).catch([]),
  steps: z.array(z.object({ description: optionalText })).catch([]),
});

export const createNutritionLogSchema = z.object({
  imageBase64: z.string().optional(),
  foodName: z.string().min(1, 'Nombre requerido'),
  servingDescription: z.string().optional(),
  calories: z.coerce.number(),
  protein: z.coerce.number(),
  fat: z.coerce.number(),
  carbs: z.coerce.number(),
});

const macroGoal = z
  .number({ invalid_type_error: 'Los macros tienen que ser números' })
  .int('Usá números enteros para los macros')
  .min(1, 'Cada macro tiene que ser al menos 1 g (o dejalo vacío)')
  .max(2000, 'Cada macro puede ser como máximo 2000 g')
  .nullable();

export const nutritionGoalSchema = z.object({
  calories: z
    .number({ invalid_type_error: 'Ingresá las calorías diarias' })
    .int('Usá un número entero de calorías')
    .min(500, 'El objetivo tiene que ser de al menos 500 kcal')
    .max(10000, 'El objetivo puede ser de hasta 10000 kcal'),
  protein: macroGoal,
  fat: macroGoal,
  carbs: macroGoal,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;
export type UpdateRecipeInput = z.infer<typeof updateRecipeSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SubmitSwipeLikeInput = z.infer<typeof submitSwipeLikeSchema>;
export type RecognizeIngredientsInput = z.infer<typeof recognizeIngredientsRequestSchema>;
export type AnalyzeMealInput = z.infer<typeof analyzeMealRequestSchema>;
export type CreateNutritionLogInput = z.infer<typeof createNutritionLogSchema>;
export type NutritionGoalInput = z.infer<typeof nutritionGoalSchema>;
