import { useState, type FormEvent } from 'react'
import { nutritionGoalSchema, type NutritionGoal } from '@sasona/shared'
import Button from '../ui/Button'
import GoalCalculator from './GoalCalculator'
import styles from './GoalForm.module.css'

const FIELDS = [
  { key: 'calories', label: 'Calorías (kcal)', placeholder: 'Ej: 2000' },
  { key: 'protein', label: 'Proteínas (g)', placeholder: 'Opcional' },
  { key: 'fat', label: 'Grasas (g)', placeholder: 'Opcional' },
  { key: 'carbs', label: 'Carbohidratos (g)', placeholder: 'Opcional' },
] as const

type Values = Record<(typeof FIELDS)[number]['key'], string>

interface GoalFormProps {
  goal: NutritionGoal | null
  onSave: (goal: NutritionGoal) => Promise<void>
  onDelete: () => Promise<void>
  onCancel: () => void
}

export default function GoalForm({ goal, onSave, onDelete, onCancel }: GoalFormProps) {
  const [values, setValues] = useState<Values>({
    calories: goal?.calories.toString() ?? '',
    protein: goal?.protein?.toString() ?? '',
    fat: goal?.fat?.toString() ?? '',
    carbs: goal?.carbs?.toString() ?? '',
  })
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [error, setError] = useState('')
  const [calculating, setCalculating] = useState(false)
  const [suggested, setSuggested] = useState(false)

  async function run(action: 'save' | 'delete', task: () => Promise<void>) {
    setBusy(action)
    setError('')
    try {
      await task()
    } catch (err) {
      // Si sale bien el formulario se cierra; solo hay que reactivarlo cuando falla.
      setError(err instanceof Error ? err.message : 'No se pudo guardar el objetivo')
      setBusy(null)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const toNumber = (value: string) => (value.trim() === '' ? null : Number(value))
    const parsed = nutritionGoalSchema.safeParse({
      calories: toNumber(values.calories),
      protein: toNumber(values.protein),
      fat: toNumber(values.fat),
      carbs: toNumber(values.carbs),
    })
    if (!parsed.success) {
      setError(parsed.error.errors[0].message)
      return
    }
    run('save', () => onSave(parsed.data))
  }

  function applySuggestion(next: NutritionGoal) {
    setValues({
      calories: next.calories.toString(),
      protein: next.protein?.toString() ?? '',
      fat: next.fat?.toString() ?? '',
      carbs: next.carbs?.toString() ?? '',
    })
    setError('')
    setSuggested(true)
    setCalculating(false)
  }

  if (calculating) {
    return <GoalCalculator onResult={applySuggestion} onCancel={() => setCalculating(false)} />
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {suggested ? (
        <p className={styles.suggestion} role="status">
          Estos son los valores sugeridos. Ajustalos si querés y guardá el objetivo.
        </p>
      ) : (
        <p className={styles.note}>Cargá tus valores o calculalos a partir de tus datos.</p>
      )}

      <Button
        type="button"
        variant="secondary"
        onClick={() => setCalculating(true)}
        disabled={busy !== null}
      >
        {suggested ? 'Volver a calcular' : 'Calcular con mis datos'}
      </Button>

      <div className={styles.grid}>
        {FIELDS.map(({ key, label, placeholder }) => (
          <label key={key} className={styles.field}>
            <span className={styles.label}>{label}</span>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              className={styles.input}
              placeholder={placeholder}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <div className={styles.actions}>
        <Button type="submit" isLoading={busy === 'save'} disabled={busy !== null}>
          Guardar objetivo
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy !== null}>
          Cancelar
        </Button>
      </div>

      {goal && (
        <Button
          type="button"
          variant="ghost"
          className={styles.remove}
          onClick={() => run('delete', onDelete)}
          isLoading={busy === 'delete'}
          disabled={busy !== null}
        >
          Quitar objetivo
        </Button>
      )}
    </form>
  )
}
