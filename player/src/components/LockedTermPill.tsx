import type { GlossaryItem } from '../types/bundle'

interface LockedTextProps {
  text: string
  glossary: GlossaryItem[]
  onSelectTerm: (term: GlossaryItem) => void
  phoneticInline?: boolean
  sentenceChunking?: boolean
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function LockedText({
  text,
  glossary,
  onSelectTerm,
  phoneticInline = false,
  sentenceChunking = false,
}: LockedTextProps) {
  const sortedTerms = [...glossary].sort((a, b) => b.term_en.length - a.term_en.length)
  const termMap = new Map(sortedTerms.map((g) => [g.term_en.toLowerCase(), g]))

  const pattern =
    sortedTerms.length > 0
      ? new RegExp(
          `(?<![A-Za-z0-9-])((?:${sortedTerms.map((t) => escapeRegExp(t.term_en)).join('|')})(?:es|s)?)(?![A-Za-z0-9-])`,
          'gi',
        )
      : null

  const findGlossaryMatch = (raw: string): GlossaryItem | undefined => {
    const lower = raw.toLowerCase()
    return (
      termMap.get(lower) ??
      termMap.get(lower.replace(/s$/, '')) ??
      termMap.get(lower.replace(/es$/, ''))
    )
  }

  const renderInline = (segment: string, keyPrefix: string) => {
    if (!pattern) return segment
    const parts = segment.split(pattern)
    return parts.map((part, idx) => {
      const matched = findGlossaryMatch(part)
      if (!matched) {
        return <span key={`${keyPrefix}-${idx}`}>{part}</span>
      }
      return (
        <button
          key={`${keyPrefix}-${idx}`}
          type="button"
          className="vc-locked-term"
          onClick={() => onSelectTerm(matched)}
          aria-label={`Glossary term ${matched.term_en}, tap for Hindi meaning and pronunciation`}
        >
          {part}
          {phoneticInline && (
            <span style={{ fontSize: '0.76em', opacity: 0.85 }}>({matched.phonetic_hi})</span>
          )}
        </button>
      )
    })
  }

  if (sentenceChunking) {
    const sentences = text
      .split(/(?<=[।?!.])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    return (
      <div className="hi-text">
        {sentences.map((s, idx) => (
          <span key={idx} className="chunked-sentence">
            {renderInline(s, `c-${idx}`)}
          </span>
        ))}
      </div>
    )
  }

  return <p className="hi-text">{renderInline(text, 'p')}</p>
}
