// Lightweight offline speech & audio-cue helper for Demo Audio controls
// Clearly surfaced in UI as "Offline Demo Audio" (uses Web Speech API when available).

let audioCtx: AudioContext | null = null

export function playSoftCue(freq = 520, durationMs = 90, muted = false): void {
  if (muted) return
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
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

export function stopOfflineSpeech(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch {
    // noop
  }
}
