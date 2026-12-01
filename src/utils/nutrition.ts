import type { NutritionLogEntry } from '@sasona/shared'

export function isToday(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString()
}

/** Suma calorías y macros, redondeados para que lo que se muestra y lo que se compara coincidan. */
export function sumMacros(logs: NutritionLogEntry[]) {
  const total = (key: 'calories' | 'protein' | 'fat' | 'carbs') =>
    Math.round(logs.reduce((acc, log) => acc + log[key], 0))

  return { calories: total('calories'), protein: total('protein'), fat: total('fat'), carbs: total('carbs') }
}

export function formatAmount(value: number): string {
  return value.toLocaleString('es-AR')
}

export function progressPercent(value: number, target: number): number {
  return Math.min(100, Math.max(0, Math.round((value / target) * 100)))
}
