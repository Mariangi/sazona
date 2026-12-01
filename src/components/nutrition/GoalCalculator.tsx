import { useState, type FormEvent } from 'react'
import type { NutritionGoal } from '@sasona/shared'
import Button from '../ui/Button'
import { ACTIVITY_LEVELS, BODY_LIMITS, PURPOSES, suggestGoal, type BodyData } from '../../utils/goalCalculator'
import styles from './GoalForm.module.css'

const NUMBER_FIELDS = [
  { key: 'age', label: 'Edad (años)', name: 'La edad' },
  { key: 'weight', label: 'Peso (kg)', name: 'El peso' },
  { key: 'height', label: 'Altura (cm)', name: 'La altura' },
] as const

interface GoalCalculatorProps {
  onResult: (goal: NutritionGoal) => void
  onCancel: () => void
}

export default function GoalCalculator({ onResult, onCancel }: GoalCalculatorProps) {
  const [sex, setSex] = useState<BodyData['sex'] | ''>('')
  const [numbers, setNumbers] = useState({ age: '', weight: '', height: '' })
  const [activity, setActivity] = useState<BodyData['activity']>('sedentary')
  const [purpose, setPurpose] = useState<BodyData['purpose']>('maintain')
  const [error, setError] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!sex) {
      setError('Elegí el sexo que usa la fórmula')
      return
    }
    for (const { key, name } of NUMBER_FIELDS) {
      const { min, max } = BODY_LIMITS[key]
      const value = Number(numbers[key])
      if (value < min || value > max) {
        setError(`${name} tiene que estar entre ${min} y ${max}`)
        return
      }
    }
    const goal = suggestGoal({
      sex,
      age: Number(numbers.age),
      weight: Number(numbers.weight),
      height: Number(numbers.height),
      activity,
      purpose,
    })
    if (!goal) {
      setError('Con esos datos no podemos sugerir un objetivo confiable. Revisalos o consultá con un profesional.')
      return
    }
    onResult(goal)
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.grid}>
        <label className={styles.field}>
          <span className={styles.label}>Sexo</span>
          <select
            className={styles.input}
            value={sex}
            onChange={(e) => setSex(e.target.value as BodyData['sex'])}
            autoFocus
          >
            <option value="" disabled>Elegí</option>
            <option value="female">Mujer</option>
            <option value="male">Hombre</option>
          </select>
        </label>
        {NUMBER_FIELDS.map(({ key, label }) => (
          <label key={key} className={styles.field}>
            <span className={styles.label}>{label}</span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              className={styles.input}
              value={numbers[key]}
              onChange={(e) => setNumbers({ ...numbers, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>

      <label className={styles.field}>
        <span className={styles.label}>Actividad física</span>
        <select
          className={styles.input}
          value={activity}
          onChange={(e) => setActivity(e.target.value as BodyData['activity'])}
        >
          {ACTIVITY_LEVELS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Qué querés lograr</span>
        <select
          className={styles.input}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value as BodyData['purpose'])}
        >
          {PURPOSES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>

      <p className={styles.note}>
        Es una estimación para personas adultas y no reemplaza la consulta con un profesional,
        sobre todo en embarazo, lactancia o si tenés alguna condición de salud. Estos datos no se guardan.
      </p>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <div className={styles.actions}>
        <Button type="submit">Calcular</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Volver
        </Button>
      </div>
    </form>
  )
}
