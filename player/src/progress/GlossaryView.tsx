import { useEffect, useMemo, useState } from 'react'
import { Bookmark, Search, Volume2 } from 'lucide-react'
import { playBundledOrFallback } from '../offline/audioSynth'
import type { GlossaryItem } from '../types/bundle'

interface GlossaryViewProps {
  bundleId: string
  glossary: GlossaryItem[]
  bookmarkedTerms: string[]
  initialQuery?: string
  talkBackSafeMute: boolean
  playbackRate: number
  onToggleBookmark: (termEn: string) => void
}

export function GlossaryView({
  bundleId,
  glossary,
  bookmarkedTerms,
  initialQuery = '',
  talkBackSafeMute,
  playbackRate,
  onToggleBookmark,
}: GlossaryViewProps) {
  const [query, setQuery] = useState(initialQuery)
  const [letter, setLetter] = useState<string>('ALL')
  const [onlyBookmarked, setOnlyBookmarked] = useState(false)

  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  const letters = useMemo(() => {
    const set = new Set(glossary.map((g) => g.term_en[0]?.toUpperCase() || 'A'))
    return ['ALL', ...Array.from(set).sort()]
  }, [glossary])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return glossary
      .filter((item) => {
        if (onlyBookmarked && !bookmarkedTerms.includes(item.term_en)) return false
        if (letter !== 'ALL' && !item.term_en.toUpperCase().startsWith(letter)) return false
        if (!q) return true
        return (
          item.term_en.toLowerCase().includes(q) ||
          item.meaning_hi.toLowerCase().includes(q) ||
          item.phonetic_en.toLowerCase().includes(q) ||
          item.phonetic_hi.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => a.term_en.localeCompare(b.term_en))
  }, [glossary, query, letter, onlyBookmarked, bookmarkedTerms])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Glossary</h1>
          <p className="vc-page-sub">
            Key English physics terms with Hindi meanings, pronunciations, and audio.
          </p>
        </div>
        <button
          type="button"
          className={`vc-btn vc-btn-sm ${onlyBookmarked ? 'vc-btn-gold' : 'vc-btn-outline'}`}
          onClick={() => setOnlyBookmarked((v) => !v)}
        >
          <Bookmark size={15} fill={onlyBookmarked ? 'currentColor' : 'none'} />
          Bookmarked ({bookmarkedTerms.length})
        </button>
      </div>

      {/* Search + Alphabetical Filter */}
      <div className="vc-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="vc-search-wrap" style={{ maxWidth: '100%' }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search INERTIA, MOMENTUM, NET FORCE, IMPULSE..."
            aria-label="Search glossary terms"
          />
          <span className="vc-search-btn" aria-hidden="true">
            <Search size={15} />
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              className={`vc-tab ${letter === l ? '' : ''}`}
              data-active={letter === l}
              style={{ padding: '4px 11px', fontSize: '0.78rem' }}
              onClick={() => setLetter(l)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="vc-panel" style={{ textAlign: 'center', padding: 30 }}>
          <p>No glossary terms match your filter.</p>
        </div>
      ) : (
        <div className="vc-two-col">
          {filtered.map((item) => {
            const bookmarked = bookmarkedTerms.includes(item.term_en)
            return (
              <article
                key={item.term_en}
                className="vc-panel"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  borderColor: bookmarked ? 'var(--vc-gold)' : 'var(--vc-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <h2 style={{ fontSize: '1.16rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                      {item.term_en}
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: 'var(--vc-orange-dark)', fontWeight: 600, marginTop: 2 }}>
                      {item.phonetic_en} / <span className="hi-text">{item.phonetic_hi}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="vc-icon-btn"
                      onClick={() =>
                        void playBundledOrFallback(
                          bundleId,
                          item.audio_path,
                          `${item.term_en}. ${item.phonetic_hi}. ${item.meaning_hi}`,
                          {
                            lang: 'hi-IN',
                            rate: playbackRate,
                            muted: talkBackSafeMute,
                          },
                        )
                      }
                      aria-label={`Pronounce ${item.term_en}`}
                    >
                      <Volume2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="vc-icon-btn"
                      style={{
                        background: bookmarked ? 'var(--vc-gold-tint)' : 'var(--vc-surface)',
                        borderColor: bookmarked ? 'var(--vc-gold)' : 'var(--vc-border)',
                      }}
                      onClick={() => onToggleBookmark(item.term_en)}
                      aria-label={bookmarked ? `Remove bookmark for ${item.term_en}` : `Bookmark ${item.term_en}`}
                    >
                      <Bookmark size={16} fill={bookmarked ? '#E7B053' : 'none'} color={bookmarked ? '#B47812' : 'currentColor'} />
                    </button>
                  </div>
                </div>
                <p className="hi-text" style={{ fontSize: '0.95rem', color: 'var(--vc-text-secondary)' }}>
                  {item.meaning_hi}
                </p>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
