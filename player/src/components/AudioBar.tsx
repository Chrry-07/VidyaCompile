import { useEffect, useState } from 'react'
import { FileText, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import {
  playBundledOrFallback,
  seekActiveAudio,
  setActiveAudioRate,
  stopOfflineSpeech,
} from '../offline/audioSynth'
import { getBundleCaption } from '../offline/db'
import type { CaptionTrack, TranscriptSegment } from '../types/bundle'

interface AudioBarProps {
  bundleId: string
  title: string
  audioPath?: string
  captionPath?: string
  fallbackText?: string
  segments: TranscriptSegment[]
  playbackRate: number
  onRateChange: (rate: number) => void
  talkBackSafeMute: boolean
  onToggleTalkBackMute: () => void
  autoShowTranscript?: boolean
  syncedHighlights?: boolean
}

const SPEEDS = [0.75, 1, 1.25, 1.5]

export function AudioBar({
  bundleId,
  title,
  audioPath,
  captionPath,
  fallbackText,
  segments,
  playbackRate,
  onRateChange,
  talkBackSafeMute,
  onToggleTalkBackMute,
  autoShowTranscript = false,
  syncedHighlights = true,
}: AudioBarProps) {
  const [captionTrack, setCaptionTrack] = useState<CaptionTrack | null>(null)
  const [playing, setPlaying] = useState(false)
  const [audioSource, setAudioSource] = useState<'bundled_mp3' | 'speech_synthesis' | 'muted' | null>(null)
  const [currentSec, setCurrentSec] = useState(0)
  const [durationSec, setDurationSec] = useState(0)
  const [transcriptOverride, setTranscriptOverride] = useState<boolean | null>(null)
  const showTranscript = transcriptOverride ?? autoShowTranscript

  useEffect(() => {
    let active = true
    setPlaying(false)
    setCurrentSec(0)
    setDurationSec(0)
    setAudioSource(null)
    stopOfflineSpeech()
    if (bundleId && captionPath) {
      void getBundleCaption(bundleId, captionPath).then((track) => {
        if (active) setCaptionTrack(track)
      })
    } else {
      setCaptionTrack(null)
    }
    return () => {
      active = false
    }
  }, [bundleId, audioPath, captionPath])

  useEffect(() => {
    setActiveAudioRate(playbackRate)
  }, [playbackRate])

  // Stop playback immediately if TalkBack-Safe Mute is turned ON
  useEffect(() => {
    if (talkBackSafeMute && playing) {
      setPlaying(false)
      stopOfflineSpeech()
    }
  }, [talkBackSafeMute, playing])

  const captionTotal =
    captionTrack && captionTrack.cues.length > 0
      ? captionTrack.cues[captionTrack.cues.length - 1].end_sec
      : 0
  const fallbackTotal = segments.length > 0 ? segments[segments.length - 1].end_sec : 30
  const totalSec = Math.max(durationSec, captionTotal, fallbackTotal, 1)

  // Timer only runs when NOT driven by a real HTML5 <audio> element
  useEffect(() => {
    if (!playing || audioSource === 'bundled_mp3') return
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + 0.4 * playbackRate
        if (next >= totalSec) {
          setPlaying(false)
          stopOfflineSpeech()
          return 0
        }
        return next
      })
    }, 400)
    return () => window.clearInterval(timer)
  }, [playing, audioSource, playbackRate, totalSec])

  useEffect(() => {
    return () => stopOfflineSpeech()
  }, [])

  const activeCueIndex = captionTrack
    ? captionTrack.cues.findIndex((c) => currentSec >= c.start_sec && currentSec <= c.end_sec + 0.08)
    : -1

  const activeSegmentIndex = Math.max(
    0,
    segments.findIndex((s) => currentSec >= s.start_sec && currentSec < s.end_sec),
  )
  const activeSegment = segments[activeSegmentIndex] ?? segments[0]

  const togglePlay = async () => {
    if (playing) {
      setPlaying(false)
      stopOfflineSpeech()
      return
    }
    setPlaying(true)
    const spokenText = fallbackText || activeSegment?.text_hi || title
    const result = await playBundledOrFallback(bundleId, audioPath, spokenText, {
      lang: 'hi-IN',
      rate: playbackRate,
      muted: talkBackSafeMute,
      onTimeUpdate: (cur, dur) => {
        setCurrentSec(cur)
        if (dur > 0) setDurationSec(dur)
      },
      onEnd: () => {
        setPlaying(false)
        setCurrentSec(0)
      },
    })
    setAudioSource(result.source)
    if (result.source === 'muted') {
      setPlaying(false)
    }
  }

  const formatTime = (sec: number) => {
    const s = Math.floor(sec)
    const m = Math.floor(s / 60)
    const rem = s % 60
    return `${m}:${String(rem).padStart(2, '0')}`
  }

  return (
    <div
      className="vc-panel"
      style={{
        background: 'var(--vc-surface-soft)',
        borderRadius: 18,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="vc-btn vc-btn-primary"
            style={{ width: 44, height: 44, padding: 0, borderRadius: '50%' }}
            onClick={() => void togglePlay()}
            aria-label={playing ? 'Pause narration audio' : 'Play narration audio'}
          >
            {playing ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
          </button>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{title}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--vc-text-muted)' }}>
              {audioSource === 'bundled_mp3'
                ? 'Bundled Hindi MP3 (Offline)'
                : audioSource === 'muted'
                  ? 'Muted (TalkBack Safe)'
                  : 'Device voice preview'}{' '}
              • <span className="tabular-nums">{formatTime(currentSec)} / {formatTime(totalSec)}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {SPEEDS.map((spd) => (
            <button
              key={spd}
              type="button"
              className={`vc-btn vc-btn-sm tabular-nums ${playbackRate === spd ? 'vc-btn-navy' : 'vc-btn-outline'}`}
              style={{ minHeight: 30, padding: '2px 9px', fontSize: '0.76rem' }}
              onClick={() => onRateChange(spd)}
            >
              {spd}x
            </button>
          ))}
          <button
            type="button"
            className={`vc-btn vc-btn-sm ${talkBackSafeMute ? 'vc-btn-gold' : 'vc-btn-outline'}`}
            onClick={() => {
              stopOfflineSpeech()
              setPlaying(false)
              onToggleTalkBackMute()
            }}
            aria-pressed={talkBackSafeMute}
            title="Mute app audio so Android TalkBack screen reader speaks clearly"
          >
            {talkBackSafeMute ? <VolumeX size={14} /> : <Volume2 size={14} />}
            <span>{talkBackSafeMute ? 'TalkBack Safe' : 'Mute'}</span>
          </button>
          {segments.length > 0 && (
            <button
              type="button"
              className={`vc-btn vc-btn-sm ${showTranscript ? 'vc-btn-navy' : 'vc-btn-outline'}`}
              onClick={() => setTranscriptOverride(!showTranscript)}
            >
              <FileText size={14} />
              <span>Transcript</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrub bar */}
      <input
        type="range"
        min={0}
        max={totalSec}
        step={0.2}
        value={Math.min(currentSec, totalSec)}
        onChange={(e) => {
          const next = Number(e.target.value)
          setCurrentSec(next)
          seekActiveAudio(next)
        }}
        aria-label="Audio playback progress"
        style={{ width: '100%', accentColor: '#C2410C' }}
      />

      {/* True WordBoundary Synced Captions (when bundled caption track exists) */}
      {captionTrack && captionTrack.cues.length > 0 ? (
        <div
          aria-live="polite"
          style={{
            background: syncedHighlights ? 'var(--vc-gold-tint)' : 'var(--vc-surface)',
            border: `1.5px solid ${syncedHighlights ? 'var(--vc-gold-border)' : 'var(--vc-border)'}`,
            borderRadius: 12,
            padding: '10px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: 'var(--vc-text-muted)', marginBottom: 4 }}>
            <span>Synced Word Captions ({captionTrack.voice || 'hi-IN'})</span>
            <span className="tabular-nums">{captionTrack.cues.length} word cues</span>
          </div>
          <p
            className="hi-text"
            style={{
              fontSize: '0.94rem',
              lineHeight: 1.85,
              display: 'flex',
              flexWrap: 'wrap',
              gap: '2px 5px',
              overflowWrap: 'anywhere',
              margin: 0,
            }}
          >
            {captionTrack.cues.map((cue, idx) => {
              const active = syncedHighlights && playing && idx === activeCueIndex
              return (
                <span
                  key={`${cue.start_sec}-${idx}`}
                  style={{
                    background: active ? 'var(--vc-gold)' : 'transparent',
                    color: active ? '#272C42' : 'inherit',
                    borderRadius: 4,
                    padding: active ? '1px 3px' : '0 1px',
                    fontWeight: active ? 700 : 400,
                  }}
                >
                  {cue.text}
                </span>
              )
            })}
          </p>
        </div>
      ) : (
        activeSegment && (
          <div
            aria-live="polite"
          style={{
            background: syncedHighlights ? 'var(--vc-gold-tint)' : 'var(--vc-surface)',
            border: `1.5px solid ${syncedHighlights ? 'var(--vc-gold-border)' : 'var(--vc-border)'}`,
            borderRadius: 12,
            padding: '10px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: 'var(--vc-text-muted)', marginBottom: 3 }}>
            <span>Synced Caption • {activeSegment.key_concept || 'Lecture'}</span>
              <span className="tabular-nums">{formatTime(activeSegment.start_sec)} – {formatTime(activeSegment.end_sec)}</span>
            </div>
            <p className="hi-text" style={{ fontSize: '0.94rem', fontWeight: 500 }}>
              {activeSegment.text_hi}
            </p>
          </div>
        )
      )}

      {/* Full Toggleable Lecture Transcript */}
      {showTranscript && segments.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
          {segments.map((seg, idx) => {
            const active = idx === activeSegmentIndex
            return (
              <button
                key={seg.segment_id}
                type="button"
                onClick={() => {
                  setCurrentSec(seg.start_sec)
                  if (!talkBackSafeMute) {
                    void playBundledOrFallback(bundleId, undefined, seg.text_hi, {
                      lang: 'hi-IN',
                      rate: playbackRate,
                      muted: talkBackSafeMute,
                    })
                  }
                }}
                style={{
                  textAlign: 'left',
                  border: `1.5px solid ${active && syncedHighlights ? 'var(--vc-blue)' : 'var(--vc-border)'}`,
                  background: active && syncedHighlights ? 'var(--vc-blue-tint)' : 'var(--vc-surface)',
                  borderRadius: 12,
                  padding: '9px 12px',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                <span className="tabular-nums" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--vc-blue)', minWidth: 36 }}>
                  {formatTime(seg.start_sec)}
                </span>
                <div>
                  <div className="hi-text" style={{ fontSize: '0.88rem' }}>{seg.text_hi}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--vc-text-muted)', marginTop: 2 }}>
                    {seg.text_original}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
