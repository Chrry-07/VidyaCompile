// Progressive Tier 2 Runtime Voice helper (Web SpeechRecognition API).
// Checks local browser support first and degrades gracefully to tap/OS keyboard dictation.

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  readonly length: number
  [index: number]: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results: {
    readonly length: number
    [index: number]: SpeechRecognitionResultLike
  }
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function isVoiceRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null
}

export interface VoiceListenHandle {
  stop: () => void
}

export function startVoiceListen(options: {
  lang?: string
  onResult: (transcript: string) => void
  onError?: (message: string) => void
  onEnd?: () => void
}): VoiceListenHandle | null {
  const Ctor = getSpeechRecognitionCtor()
  if (!Ctor) {
    options.onError?.('Voice input is not supported in this browser — use typing or keyboard dictation.')
    options.onEnd?.()
    return null
  }

  const recognition = new Ctor()
  recognition.lang = options.lang ?? 'en-IN'
  recognition.interimResults = false
  recognition.maxAlternatives = 1

  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    options.onEnd?.()
  }

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim()
    if (transcript) {
      options.onResult(transcript)
    } else {
      options.onError?.('No speech detected. Try again or type your query.')
    }
  }

  recognition.onerror = (event) => {
    const code = event.error
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      options.onError?.('Microphone permission denied — allow mic access or use keyboard dictation.')
    } else if (code === 'network') {
      options.onError?.('Offline voice pack unavailable — use typing or on-device keyboard dictation.')
    } else if (code !== 'aborted') {
      options.onError?.('Could not hear clearly. Try again or type your query.')
    }
    finish()
  }

  recognition.onend = () => {
    finish()
  }

  try {
    recognition.start()
  } catch {
    options.onError?.('Could not start microphone — try again or type your query.')
    finish()
    return null
  }

  return {
    stop: () => {
      try {
        recognition.stop()
      } catch {
        // noop
      }
      finish()
    },
  }
}
