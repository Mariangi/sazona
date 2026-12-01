import { useState } from 'react'
import type { NutritionGoal } from '@sasona/shared'
import Button from '../ui/Button'
import GoalForm from './GoalForm'
import { formatAmount, progressPercent } from '../../utils/nutrition'
import styles from './DailySummary.module.css'

const MACROS = [
  { key: 'protein', label: 'Proteínas' },
  { key: 'fat', label: 'Grasas' },
  { key: 'carbs', label: 'Carbohidratos' },
] as const

interface DailySummaryProps {
  totals: { calories: number; protein: number; fat: number; carbs: number }
  /** undefined si todavía no se pudo saber si hay un objetivo. */
  goal: NutritionGoal | null | undefined
  onSave: (goal: NutritionGoal) => Promise<void>
  onDelete: () => Promise<void>
}

function ProgressBar({ label, value, target, unit, over }: {
  label: string
  value: number
  target: number
  unit: string
  over?: boolean
}) {
  return (
    <span
      className={`${styles.bar} ${over ? styles.barOver : ''}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={Math.min(value, target)}
      aria-valuetext={`${value} de ${target} ${unit}`}
    >
      <span style={{ width: `${progressPercent(value, target)}%` }} />
    </span>
  )
}

function caloriesStatus(eaten: number, target: number) {
  const diff = target - eaten
  if (diff > 0) return `Te quedan ${formatAmount(diff)} kcal`
  if (diff < 0) return `Te pasaste por ${formatAmount(-diff)} kcal`
  return 'Llegaste justo a tu objetivo'
}

export default function DailySummary({ totals, goal, onSave, onDelete }: DailySummaryProps) {
  const [editing, setEditing] = useState(false)
  const over = !!goal && totals.calories > goal.calories

  return (
    <section className={styles.card} aria-labelledby="daily-summary-title">
      <div className={styles.header}>
        <h3 id="daily-summary-title" className={styles.title}>
          {editing ? 'Tu objetivo diario' : 'Hoy'}
        </h3>
        {goal && !editing && (
          <Button type="button" variant="ghost" onClick={() => setEditing(true)}>
            Editar objetivo
          </Button>
        )}
      </div>

      {editing ? (
        <GoalForm
          goal={goal ?? null}
          onSave={async (next) => {
            await onSave(next)
            setEditing(false)
          }}
          onDelete={async () => {
            await onDelete()
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          {goal && (
            <div className={styles.calories}>
              <p className={styles.caloriesLine}>
                <span className={`${styles.caloriesValue} ${over ? styles.textOver : ''}`}>
                  {formatAmount(totals.calories)}
                </span>
                <span className={styles.caloriesTarget}>/ {formatAmount(goal.calories)} kcal</span>
              </p>
              <ProgressBar label="Calorías" value={totals.calories} target={goal.calories} unit="kcal" over={over} />
              <p className={`${styles.status} ${over ? styles.textOver : ''}`}>
                {caloriesStatus(totals.calories, goal.calories)}
              </p>
            </div>
          )}

          <div className={`${styles.grid} ${goal ? '' : styles.gridNoGoal}`}>
            {!goal && (
              <div className={styles.item}>
                <span className={styles.value}>{formatAmount(totals.calories)}</span>
                <span className={styles.label}>Calorías</span>
              </div>
            )}
            {MACROS.map(({ key, label }) => {
              const target = goal?.[key]
              return (
                <div key={key} className={styles.item}>
                  <span className={styles.value}>
                    {formatAmount(totals[key])}
                    {target ? <span className={styles.valueTarget}> / {formatAmount(target)} g</span> : 'g'}
                  </span>
                  <span className={styles.label}>{label}</span>
                  {target ? <ProgressBar label={label} value={totals[key]} target={target} unit="g" /> : null}
                </div>
              )
            })}
          </div>

          {goal === null && (
            <div className={styles.cta}>
              <p>Ponete un objetivo diario y mirá cuánto te queda.</p>
              <Button type="button" variant="secondary" onClick={() => setEditing(true)}>
                Definir objetivo
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
