import type { NutritionGoal } from '@sasona/shared'

export type Sex = 'female' | 'male'

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Poca o nada de actividad', factor: 1.2 },
  { id: 'light', label: 'Ejercicio 1 a 3 días por semana', factor: 1.375 },
  { id: 'moderate', label: 'Ejercicio 3 a 5 días por semana', factor: 1.55 },
  { id: 'high', label: 'Ejercicio 6 o 7 días por semana', factor: 1.725 },
  { id: 'veryHigh', label: 'Trabajo físico o doble entrenamiento', factor: 1.9 },
] as const

// Reparto de las calorías entre macros, dentro de los rangos recomendados para adultos.
export const PURPOSES = [
  { id: 'lose', label: 'Bajar de peso', adjust: 0.85, split: { protein: 0.25, fat: 0.3, carbs: 0.45 } },
  { id: 'maintain', label: 'Mantener el peso', adjust: 1, split: { protein: 0.2, fat: 0.3, carbs: 0.5 } },
  { id: 'gain', label: 'Subir de peso', adjust: 1.1, split: { protein: 0.2, fat: 0.3, carbs: 0.5 } },
] as const

/** Piso por debajo del cual no se sugiere un déficit. */
const MIN_CALORIES: Record<Sex, number> = { female: 1200, male: 1500 }

/** Un resultado menor indica datos para los que la fórmula no es confiable. */
const MIN_RELIABLE_CALORIES = 1000

export const BODY_LIMITS = {
  age: { min: 18, max: 100 },
  weight: { min: 30, max: 300 },
  height: { min: 120, max: 230 },
} as const

export interface BodyData {
  sex: Sex
  age: number
  weight: number
  height: number
  activity: (typeof ACTIVITY_LEVELS)[number]['id']
  purpose: (typeof PURPOSES)[number]['id']
}

/** Sugiere un objetivo diario con la fórmula de Mifflin-St Jeor, o null si no puede hacerlo bien. */
export function suggestGoal({ sex, age, weight, height, activity, purpose }: BodyData): NutritionGoal | null {
  const basal = 10 * weight + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161)
  const expenditure = basal * ACTIVITY_LEVELS.find((a) => a.id === activity)!.factor
  const { adjust, split } = PURPOSES.find((p) => p.id === purpose)!

  let target = expenditure * adjust
  // El piso nunca supera el gasto estimado: bajar de peso no puede sugerir más que mantenerlo.
  if (purpose === 'lose') target = Math.max(target, Math.min(MIN_CALORIES[sex], expenditure))
  const calories = Math.round(target / 10) * 10
  if (calories < MIN_RELIABLE_CALORIES) return null

  return {
    calories,
    protein: Math.round((calories * split.protein) / 4),
    fat: Math.round((calories * split.fat) / 9),
    carbs: Math.round((calories * split.carbs) / 4),
  }
}
