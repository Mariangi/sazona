import { useState } from 'react'
import type { RecipeDraft } from '@sasona/shared'
import { api } from '../../api/client'
import { useAudioRecorder } from '../../hooks/useAudioRecorder'
import { blobToDataUri, toWav } from '../../utils/audio'
import Button from '../ui/Button'
import styles from './RecipeDictation.module.css'

// Tope de la transcripción por pedido.
const MAX_SECONDS = 120

function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

interface RecipeDictationProps {
  onDraft: (draft: RecipeDraft) => void
}

export default function RecipeDictation({ onDraft }: RecipeDictationProps) {
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [transcript, setTranscript] = useState('')

  async function process(recording: Blob) {
    setProcessing(true)
    try {
      let audio: string
      try {
        audio = await blobToDataUri(await toWav(recording, MAX_SECONDS))
      } catch {
        throw new Error('No pudimos leer la grabación, probá de nuevo')
      }
      const result = await api.recipeFromAudio(audio)
      setTranscript(result.transcript)
      onDraft(result.recipe)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar el audio, intentá de nuevo')
    } finally {
      setProcessing(false)
    }
  }

  const { status, seconds, start, stop } = useAudioRecorder({
    maxSeconds: MAX_SECONDS,
    onRecorded: process,
    onError: setError,
  })

  function handleStart() {
    setError('')
    setTranscript('')
    start()
  }

  const recording = status === 'recording'

  return (
    <section className={styles.container} aria-label="Dictar receta">
      <p className={styles.hint}>
        {recording
          ? 'Contá el nombre, los comensales, el tiempo, los ingredientes y los pasos.'
          : 'Contala en voz alta y completamos el formulario por vos (hasta 2 minutos).'}
      </p>

      {recording ? (
        <div className={styles.recording}>
          <span className={styles.timer}>
            <span className={styles.dot} aria-hidden="true" />
            {formatTime(seconds)} / {formatTime(MAX_SECONDS)}
          </span>
          <Button type="button" onClick={stop}>Terminar</Button>
        </div>
      ) : (
        <Button type="button" variant="secondary" onClick={handleStart} disabled={processing || status === 'requesting'}>
          {processing ? 'Armando tu receta…' : 'Dictar receta'}
        </Button>
      )}

      <div role="status">
        {transcript && (
          <p className={styles.success}>Listo. Revisá los datos antes de guardar.</p>
        )}
      </div>

      {transcript && (
        <details className={styles.transcript}>
          <summary>Ver lo que escuchamos</summary>
          <p>{transcript}</p>
        </details>
      )}

      {error && <div className={styles.error} role="alert">{error}</div>}
    </section>
  )
}
