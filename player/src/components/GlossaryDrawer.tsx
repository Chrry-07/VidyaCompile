import { useEffect } from 'react'
import { Bookmark, BookMarked, Volume2, X } from 'lucide-react'
import { playBundledOrFallback } from '../offline/audioSynth'
import type { GlossaryItem } from '../types/bundle'

interface GlossaryDrawerProps {
  bundleId: string
  term: GlossaryItem | null
  isBookmarked: boolean
  talkBackSafeMute: boolean
  playbackRate: number
  onToggleBookmark: (termEn: string) => void
  onClose: () => void
  onOpenFullGlossary: (termEn: string) => void
}

export function GlossaryDrawer({
  bundleId,
  term,
  isBookmarked,
  talkBackSafeMute,
  playbackRate,
  onToggleBookmark,
  onClose,
  onOpenFullGlossary,
}: GlossaryDrawerProps) {
  useEffect(() => {
    if (!term) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [term, onClose])

  if (!term) return null

  const handlePlay = () => {
    void playBundledOrFallback(
      bundleId,
      term.audio_path,
      `${term.term_en}. ${term.phonetic_hi}. ${term.meaning_hi}`,
      {
        lang: 'hi-IN',
        rate: playbackRate,
        muted: talkBackSafeMute,
      },
    )
  }

  return (
    <div
      className="vc-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-drawer-title"
      onClick={onClose}
    >
      <div className="vc-drawer-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="vc-drawer-handle" aria-hidden="true" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <span className="vc-pill vc-pill-blue" style={{ marginBottom: 8 }}>
              <BookMarked size={13} />
              Key Physics Term
            </span>
            <h2 id="glossary-drawer-title" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {term.term_en}
            </h2>
            <p style={{ marginTop: 4, color: 'var(--vc-orange-dark)', fontWeight: 600, fontSize: '0.96rem' }}>
              {term.phonetic_en} / <span className="hi-text">{term.phonetic_hi}</span>
            </p>
          </div>
          <button
            type="button"
            className="vc-icon-btn"
            onClick={onClose}
            aria-label="Close glossary drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="vc-panel"
          style={{
            marginTop: 14,
            background: 'var(--vc-surface-soft)',
            padding: 16,
            borderRadius: 16,
          }}
        >
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--vc-text-muted)', marginBottom: 4 }}>
            Hindi Meaning
          </div>
          <p className="hi-text" style={{ fontSize: '1.04rem' }}>
            {term.meaning_hi}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            marginTop: 16,
            alignItems: 'center',
          }}
        >
          <button type="button" className="vc-btn vc-btn-primary" onClick={handlePlay}>
            <Volume2 size={17} />
            {talkBackSafeMute ? 'Muted (TalkBack Safe)' : 'Play Offline Audio'}
          </button>

          <button
            type="button"
            className={`vc-btn ${isBookmarked ? 'vc-btn-gold' : 'vc-btn-outline'}`}
            onClick={() => onToggleBookmark(term.term_en)}
          >
            <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          <button
            type="button"
            className="vc-btn vc-btn-outline vc-btn-sm"
            onClick={() => {
              onOpenFullGlossary(term.term_en)
              onClose()
            }}
          >
            Open in Glossary
          </button>
        </div>

        <p style={{ marginTop: 12, fontSize: '0.76rem', color: 'var(--vc-text-muted)' }}>
          Plays bundled Hindi MP3 audio when imported, with device speech synthesis fallback.
        </p>
      </div>
    </div>
  )
}
