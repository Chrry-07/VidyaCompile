// Offline audio engine: plays real bundled hi-IN-SwaraNeural MP3 clips from IndexedDB
// when available, and gracefully falls back to browser Web Speech API when a clip is absent.

import { getBundleAudioBlob } from './db'

let activeAudio: HTMLAudioElement | null = null
let activeObjectUrl: string | null = null
let audioCtx: AudioContext | null = null

export function stopOfflineSpeech(): void {
  if (activeAudio) {
    try {
      activeAudio.pause()
      activeAudio.currentTime = 0
      activeAudio.onended = null
      activeAudio.ontimeupdate = null
      activeAudio.onerror = null
    } catch {
      // noop
    }
    activeAudio = null
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl)
    } catch {
      // noop
    }
    activeObjectUrl = null
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch {
    // noop
  }
}

export function playSoftCue(freq = 520, durationMs = 90, muted = false): void {
  if (muted) return
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.value = 0.04
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start()
    setTimeout(() => {
      osc.stop()
      osc.disconnect()
      gain.disconnect()
    }, durationMs)
  } catch {
    // Silent fallback when audio autoplay is restricted
  }
}

export function speakOfflineDemo(
  text: string,
  options: { lang?: string; rate?: number; muted?: boolean; onEnd?: () => void } = {},
): boolean {
  const { lang = 'hi-IN', rate = 1, muted = false, onEnd } = options
  if (muted) {
    onEnd?.()
    return false
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = lang
      utter.rate = Math.min(1.5, Math.max(0.75, rate))
      utter.onend = () => onEnd?.()
      utter.onerror = () => onEnd?.()
      window.speechSynthesis.speak(utter)
      return true
    }
  } catch {
    // fallback
  }
  onEnd?.()
  return false
}

export interface PlayClipResult {
  source: 'bundled_mp3' | 'speech_synthesis' | 'muted'
  audio?: HTMLAudioElement
}

export async function playBundledOrFallback(
  bundleId: string,
  audioPath: string | undefined,
  fallbackText: string,
  options: {
    rate?: number
    muted?: boolean
    lang?: string
    onTimeUpdate?: (currentSec: number, durationSec: number) => void
    onEnd?: () => void
  } = {},
): Promise<PlayClipResult> {
  const { rate = 1, muted = false, lang = 'hi-IN', onTimeUpdate, onEnd } = options
  stopOfflineSpeech()
  if (muted) {
    onEnd?.()
    return { source: 'muted' }
  }

  if (bundleId && audioPath) {
    const blob = await getBundleAudioBlob(bundleId, audioPath)
    if (blob) {
      try {
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        audio.playbackRate = Math.min(1.5, Math.max(0.75, rate))
        activeAudio = audio
        activeObjectUrl = url
        audio.ontimeupdate = () => {
          onTimeUpdate?.(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : 0)
        }
        audio.onended = () => {
          stopOfflineSpeech()
          onEnd?.()
        }
        audio.onerror = () => {
          stopOfflineSpeech()
          speakOfflineDemo(fallbackText, { lang, rate, muted, onEnd })
        }
        await audio.play()
        return { source: 'bundled_mp3', audio }
      } catch {
        stopOfflineSpeech()
      }
    }
  }

  speakOfflineDemo(fallbackText, { lang, rate, muted, onEnd })
  return { source: 'speech_synthesis' }
}

export function setActiveAudioRate(rate: number): void {
  if (activeAudio) {
    activeAudio.playbackRate = Math.min(1.5, Math.max(0.75, rate))
  }
}

export function seekActiveAudio(sec: number): void {
  if (activeAudio && Number.isFinite(sec)) {
    activeAudio.currentTime = Math.max(0, sec)
  }
}
