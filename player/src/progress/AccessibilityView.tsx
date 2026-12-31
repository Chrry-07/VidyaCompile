import { useState } from 'react'
import { Ear, Eye, Moon, Sun, Type, Volume2 } from 'lucide-react'
import type { AccessibilitySettings } from '../types/bundle'

interface AccessibilityViewProps {
  settings: AccessibilitySettings
  onUpdate: (patch: Partial<AccessibilitySettings>) => void
  onReset: () => void
}

interface SwitchRowProps {
  label: string
  description: string
  checked: boolean
  onToggle: () => void
}

function SwitchRow({ label, description, checked, onToggle }: SwitchRowProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid var(--vc-border)',
      }}
    >
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{label}</div>
        <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="vc-switch"
        onClick={onToggle}
      >
        <span className="vc-switch-thumb" />
      </button>
    </div>
  )
}

export function AccessibilityView({ settings, onUpdate, onReset }: AccessibilityViewProps) {
  const [liveAlertText, setLiveAlertText] = useState('')

  const triggerAssertiveTest = () => {
    setLiveAlertText('')
    window.setTimeout(() => {
      setLiveAlertText(
        'Accessibility alert: VidyaCompile assertive aria-live region is active. Equations and diagrams are verbalized in Hindi.',
      )
    }, 50)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Accessibility</h1>
          <p className="vc-page-sub">
            Adjust audio, transcripts, contrast, and reading comfort to suit how you learn.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`vc-btn ${settings.highContrastDark ? 'vc-btn-gold' : 'vc-btn-navy'}`}
            onClick={() => onUpdate({ highContrastDark: !settings.highContrastDark })}
          >
            {settings.highContrastDark ? <Sun size={16} /> : <Moon size={16} />}
            {settings.highContrastDark ? 'Light Warm Cream' : 'High-Contrast Dark Mode'}
          </button>
          <button type="button" className="vc-btn vc-btn-outline vc-btn-sm" onClick={onReset}>
            Reset Defaults
          </button>
        </div>
      </div>

      {/* Live Assertive Screen-Reader Region */}
      <div aria-live="assertive" role="alert" className="sr-only">
        {liveAlertText}
      </div>

      <div className="vc-a11y-grid">
        {/* Blind / Low-Vision */}
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Eye size={20} color="#3D6DB5" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Blind / Low-Vision</h2>
          </div>

          <SwitchRow
            label="Audio-First Mode"
            description="Prioritize narration buttons & spoken equation summaries"
            checked={settings.audioFirstMode}
            onToggle={() => onUpdate({ audioFirstMode: !settings.audioFirstMode })}
          />
          <SwitchRow
            label="TalkBack-Safe Mute"
            description="Silence app speech so Android TalkBack never overlaps"
            checked={settings.talkBackSafeMute}
            onToggle={() => onUpdate({ talkBackSafeMute: !settings.talkBackSafeMute })}
          />
          <SwitchRow
            label="Verbalize Diagrams by Default"
            description="Show full ARIA text description below every SVG diagram"
            checked={settings.verbalizeDiagramsDefault}
            onToggle={() => onUpdate({ verbalizeDiagramsDefault: !settings.verbalizeDiagramsDefault })}
          />

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8, fontSize: '0.84rem', fontWeight: 600 }}>
            Continuous Audio Speed: <span className="tabular-nums">{settings.playbackRate}x</span>
            <input
              type="range"
              min={0.75}
              max={1.5}
              step={0.25}
              value={settings.playbackRate}
              onChange={(e) => onUpdate({ playbackRate: Number(e.target.value) })}
              style={{ accentColor: '#F36E2B' }}
            />
          </label>

          <button type="button" className="vc-btn vc-btn-outline vc-btn-sm" style={{ marginTop: 8 }} onClick={triggerAssertiveTest}>
            <Volume2 size={14} /> Test Screen-Reader Alert
          </button>
          {liveAlertText && (
            <div style={{ fontSize: '0.78rem', color: 'var(--vc-emerald)', fontWeight: 600 }}>
              ✓ Assertive announcement sent to screen readers.
            </div>
          )}
        </section>

        {/* Deaf / Hard-of-Hearing */}
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Ear size={20} color="#F36E2B" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Deaf / Hard-of-Hearing</h2>
          </div>

          <SwitchRow
            label="Auto-Show Transcripts"
            description="Keep synced Hindi + English transcripts expanded in player"
            checked={settings.autoShowTranscripts}
            onToggle={() => onUpdate({ autoShowTranscripts: !settings.autoShowTranscripts })}
          />
          <SwitchRow
            label="Inline Phonetic Glossary"
            description="Show Devanagari pronunciation next to locked English pills"
            checked={settings.phoneticInline}
            onToggle={() => onUpdate({ phoneticInline: !settings.phoneticInline })}
          />
          <SwitchRow
            label="Synced Visual Highlights"
            description="Highlight active caption lines with warm Gold cue borders"
            checked={settings.syncedHighlights}
            onToggle={() => onUpdate({ syncedHighlights: !settings.syncedHighlights })}
          />
          <SwitchRow
            label="Enhanced Visual Cues"
            description="Reinforce answer and feedback states with clear icons"
            checked={settings.visualCuesEnhanced}
            onToggle={() => onUpdate({ visualCuesEnhanced: !settings.visualCuesEnhanced })}
          />
        </section>

        {/* Reading Comfort */}
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
            <Type size={20} color="#059669" />
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Reading Comfort</h2>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Font Size Scale: <span className="tabular-nums">{Math.round(settings.fontSizeScale * 100)}%</span>
            <input
              type="range"
              min={0.9}
              max={1.3}
              step={0.05}
              value={settings.fontSizeScale}
              onChange={(e) => onUpdate({ fontSizeScale: Number(e.target.value) })}
              style={{ accentColor: '#3D6DB5' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Line Height (Devanagari safe): <span className="tabular-nums">{settings.lineHeight.toFixed(1)}</span>
            <input
              type="range"
              min={1.5}
              max={2.1}
              step={0.1}
              value={settings.lineHeight}
              onChange={(e) => onUpdate({ lineHeight: Number(e.target.value) })}
              style={{ accentColor: '#3D6DB5' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
            Letter Spacing: <span className="tabular-nums">{settings.letterSpacing.toFixed(2)}em</span>
            <input
              type="range"
              min={0}
              max={0.08}
              step={0.01}
              value={settings.letterSpacing}
              onChange={(e) => onUpdate({ letterSpacing: Number(e.target.value) })}
              style={{ accentColor: '#3D6DB5' }}
            />
          </label>

          <SwitchRow
            label="Sentence Chunking"
            description="Place each Hindi sentence in its own soft focus card"
            checked={settings.sentenceChunking}
            onToggle={() => onUpdate({ sentenceChunking: !settings.sentenceChunking })}
          />
          <SwitchRow
            label="Dyslexia-Friendly Latin Font"
            description="Wide sans-serif fallback for English terms & headings"
            checked={settings.dyslexiaLatinFont}
            onToggle={() => onUpdate({ dyslexiaLatinFont: !settings.dyslexiaLatinFont })}
          />
          <SwitchRow
            label="Line-Focus Reading Ruler"
            description="Subtle gold horizontal guide that follows your cursor/tap"
            checked={settings.readingRuler}
            onToggle={() => onUpdate({ readingRuler: !settings.readingRuler })}
          />
        </section>
      </div>

      {/* Live Preview Strip */}
      <section className="vc-panel" style={{ background: 'var(--vc-surface-soft)' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--vc-text-muted)', marginBottom: 6 }}>
          Live Reading Preview
        </div>
        <p className="hi-text">
          जब किसी वस्तु पर कुल <strong style={{ color: 'var(--vc-blue)' }}>Net Force</strong> शून्य होता है, तो उसका <strong style={{ color: 'var(--vc-blue)' }}>Acceleration</strong> भी शून्य होता है। यही <strong style={{ color: 'var(--vc-blue)' }}>Inertia</strong> का सरल नियम है।
        </p>
      </section>
    </div>
  )
}
