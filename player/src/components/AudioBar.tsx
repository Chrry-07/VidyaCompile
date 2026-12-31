import { useEffect, useState } from 'react'
import { FileText, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { speakOfflineDemo, stopOfflineSpeech } from '../offline/audioSynth'
import type { TranscriptSegment } from '../types/bundle'

interface AudioBarProps {
  title: string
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
  title,
  segments,
  playbackRate,
  onRateChange,
  talkBackSafeMute,
  onToggleTalkBackMute,
  autoShowTranscript = false,
  syncedHighlights = true,
}: AudioBarProps) {
  const totalSec = segments.length > 0 ? segments[segments.length - 1].end_sec : 55
  const [playing, setPlaying] = useState(false)
  const [currentSec, setCurrentSec] = useState(0)
  const [transcriptOverride, setTranscriptOverride] = useState<boolean | null>(null)
  const showTranscript = transcriptOverride ?? autoShowTranscript

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + 0.5 * playbackRate
        if (next >= totalSec) {
          setPlaying(false)
          stopOfflineSpeech()
          return 0
        }
        return next
      })
    }, 500)
    return () => window.clearInterval(timer)
  }, [playing, playbackRate, totalSec])

  useEffect(() => {
    return () => stopOfflineSpeech()
  }, [])

  const activeSegmentIndex = Math.max(
    0,
    segments.findIndex((s) => currentSec >= s.start_sec && currentSec < s.end_sec),
  )
  const activeSegment = segments[activeSegmentIndex] ?? segments[0]

  const togglePlay = () => {
    if (playing) {
      setPlaying(false)
      stopOfflineSpeech()
    } else {
      setPlaying(true)
      if (activeSegment && !talkBackSafeMute) {
        speakOfflineDemo(activeSegment.text_hi, {
          lang: 'hi-IN',
          rate: playbackRate,
          muted: talkBackSafeMute,
        })
      }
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
            onClick={togglePlay}
            aria-label={playing ? 'Pause demo lecture audio' : 'Play demo lecture audio'}
          >
            {playing ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
          </button>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{title}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--vc-text-muted)' }}>
              Audio narration • <span className="tabular-nums">{formatTime(currentSec)} / {formatTime(totalSec)}</span>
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
              onToggleTalkBackMute()
            }}
            aria-pressed={talkBackSafeMute}
            title="Mute app audio so Android TalkBack screen reader speaks clearly"
          >
            {talkBackSafeMute ? <VolumeX size={14} /> : <Volume2 size={14} />}
            <span>{talkBackSafeMute ? 'TalkBack Safe' : 'Mute'}</span>
          </button>
          <button
            type="button"
            className={`vc-btn vc-btn-sm ${showTranscript ? 'vc-btn-navy' : 'vc-btn-outline'}`}
            onClick={() => setTranscriptOverride(!showTranscript)}
          >
            <FileText size={14} />
            <span>Transcript</span>
          </button>
        </div>
      </div>

      {/* Scrub bar */}
      <input
        type="range"
        min={0}
        max={totalSec}
        step={0.5}
        value={currentSec}
        onChange={(e) => setCurrentSec(Number(e.target.value))}
        aria-label="Audio playback progress"
        style={{ width: '100%', accentColor: '#F36E2B' }}
      />

      {/* Synced Caption Strip */}
      {activeSegment && (
        <div
          aria-live="polite"
          style={{
            background: syncedHighlights ? 'var(--vc-gold-tint)' : 'var(--vc-surface)',
            border: `1.5px solid ${syncedHighlights ? 'var(--vc-gold)' : 'var(--vc-border)'}`,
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
      )}

      {/* Full Toggleable Transcript */}
      {showTranscript && (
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
                    speakOfflineDemo(seg.text_hi, { lang: 'hi-IN', rate: playbackRate, muted: talkBackSafeMute })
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
