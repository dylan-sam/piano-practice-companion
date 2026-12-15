// Listening to recorded takes (library/recordings.ts), shared by the Recordings menu
// (Recordings.tsx) and a lesson step's page (lessons/LessonRecordings.tsx): one take at a time,
// each made into an MP3 the first time it is played (kept for the visit). Its buttons are in
// TakeListen.tsx.

import { useCallback, useEffect, useRef, useState } from 'react'
import { takeMidi, takeMix } from '../audio/recordingExport'
import type { Recording } from '../library/recordings'

/** A length in seconds as minutes and seconds: 1:05. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** Listening to takes: one at a time, each made into an MP3 once (kept for the visit), in an <audio> element kept outside the bar. */
export function useListening() {
  const audio = useRef<HTMLAudioElement | null>(null) // the <audio> element the menu's button draws
  const urls = useRef(new Map<string, string>())
  const [current, setCurrent] = useState<{ id: string; playing: boolean; making: number | null; error?: string } | null>(null)
  // Let go of the files when the screen closes
  useEffect(() => {
    const made = urls.current
    return () => { for (const url of made.values()) URL.revokeObjectURL(url) }
  }, [])

  /** Play a take (made into an MP3 first), or go on with it where it was paused. */
  const play = async (recording: Recording) => {
    if (current?.id === recording.id && audio.current && !current.making) {
      void audio.current.play()
      setCurrent({ ...current, playing: true })
      return
    }
    audio.current?.pause()
    let url = urls.current.get(recording.id)
    if (!url) {
      setCurrent({ id: recording.id, playing: false, making: 0 })
      try {
        const { renderAudio } = await import('../audio/exportAudio')
        const blob = await renderAudio(takeMidi(recording.take), takeMix(recording.take), 'mp3',
          (progress) => setCurrent((now) => (now?.id === recording.id ? { ...now, making: progress } : now)))
        url = URL.createObjectURL(blob)
        urls.current.set(recording.id, url)
      } catch (error) {
        setCurrent({ id: recording.id, playing: false, making: null, error: error instanceof Error ? error.message : String(error) })
        return
      }
    }
    const element = audio.current
    if (!element) return
    element.src = url
    void element.play()
    setCurrent({ id: recording.id, playing: true, making: null })
  }

  /** Pause the take playing. */
  const pause = () => {
    audio.current?.pause()
    setCurrent((now) => (now ? { ...now, playing: false } : now))
  }

  /** Play the take from its start. */
  const fromStart = () => {
    if (!audio.current) return
    audio.current.currentTime = 0
    void audio.current.play()
    setCurrent((now) => (now ? { ...now, playing: true } : now))
  }

  /** Stop and forget a take's sound (it is deleted). */
  const forget = (id: string) => {
    if (current?.id === id) {
      audio.current?.pause()
      setCurrent(null)
    }
    const url = urls.current.get(id)
    if (url) URL.revokeObjectURL(url)
    urls.current.delete(id)
  }

  /** The take came to its end. */
  const ended = () => setCurrent((now) => (now ? { ...now, playing: false } : now))

  /** Keep the <audio> element drawn (a ref callback). */
  const bind = useCallback((element: HTMLAudioElement | null) => { audio.current = element }, [])

  return { bind, current, play, pause, fromStart, forget, ended }
}

