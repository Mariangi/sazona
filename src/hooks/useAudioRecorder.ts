import { useEffect, useRef, useState } from 'react'

function microphoneError(err: unknown): string {
  const name = (err as { name?: string }).name
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'No tenemos permiso para usar el micrófono. Habilitalo en los ajustes y probá de nuevo'
  }
  if (name === 'NotFoundError') return 'No encontramos un micrófono en este dispositivo'
  return 'No pudimos usar el micrófono, probá de nuevo'
}

interface Options {
  maxSeconds: number
  /** Se llama al terminar la grabación, ya sea a mano o por llegar al tope. */
  onRecorded: (recording: Blob) => void
  onError: (message: string) => void
}

export function useAudioRecorder({ maxSeconds, onRecorded, onError }: Options) {
  const [status, setStatus] = useState<'idle' | 'requesting' | 'recording'>('idle')
  const [seconds, setSeconds] = useState(0)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const timerRef = useRef<number | undefined>(undefined)
  const mountedRef = useRef(true)
  const callbacksRef = useRef({ onRecorded, onError })
  callbacksRef.current = { onRecorded, onError }

  function release() {
    window.clearInterval(timerRef.current)
    recorderRef.current?.stream.getTracks().forEach((track) => track.stop())
    recorderRef.current = null
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      // Al salir de la pantalla se descarta la grabación y se apaga el micrófono.
      mountedRef.current = false
      release()
    }
  }, [])

  async function start() {
    // Sin HTTPS (salvo localhost) el navegador ni siquiera expone el micrófono.
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      callbacksRef.current.onError(
        window.isSecureContext
          ? 'Este navegador no permite grabar audio'
          : 'Para grabar audio tenés que entrar a la app por HTTPS',
      )
      return
    }

    setStatus('requesting')
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      const recorder = new MediaRecorder(stream)
      const chunks: Blob[] = []
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = () => {
        // Si ya se liberó (se desmontó el componente), la grabación no se usa.
        if (recorderRef.current !== recorder) return
        release()
        setStatus('idle')
        callbacksRef.current.onRecorded(new Blob(chunks, { type: recorder.mimeType }))
      }
      recorderRef.current = recorder
      recorder.start()

      const startedAt = Date.now()
      setSeconds(0)
      setStatus('recording')
      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000)
        setSeconds(Math.min(elapsed, maxSeconds))
        if (elapsed >= maxSeconds) stop()
      }, 250)
    } catch (err) {
      stream?.getTracks().forEach((track) => track.stop())
      release()
      setStatus('idle')
      callbacksRef.current.onError(microphoneError(err))
    }
  }

  function stop() {
    window.clearInterval(timerRef.current)
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  return { status, seconds, start, stop }
}
