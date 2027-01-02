import { useMemo, useState } from 'react'
import katex from 'katex'
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react'
import type { BundlePackage, LeitnerCardState, UserProgress } from '../types/bundle'

interface ProgressRevisionViewProps {
  bundle: BundlePackage
  progress: UserProgress
  leitnerStates: Record<string, LeitnerCardState>
  onRateCard: (cardId: string, remembered: boolean) => void
}

function renderLatexInline(tex: string): string {
  try {
    return katex.renderToString(tex, { displayMode: false, throwOnError: false })
  } catch {
    return tex
  }
}

export function ProgressRevisionView({
  bundle,
  progress,
  leitnerStates,
  onRateCard,
}: ProgressRevisionViewProps) {
  const [tab, setTab] = useState<'flashcards' | 'cheatsheet' | 'overview'>('flashcards')
  const flashcards = bundle.lessons.flashcards
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  const currentCard = flashcards[cardIdx] ?? flashcards[0]
  const currentState = currentCard ? leitnerStates[currentCard.card_id] : undefined
  const activeBox = currentState?.box ?? 1

  const boxCounts = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0 }
    flashcards.forEach((fc) => {
      const box = leitnerStates[fc.card_id]?.box ?? 1
      counts[box] += 1
    })
    return counts
  }, [flashcards, leitnerStates])

  const totalTopics = bundle.lessons.topics.length
  const completedCount = bundle.lessons.topics.filter((t) =>
    progress.completedTopics.includes(t.topic_id),
  ).length
  const pendingCount = totalTopics - completedCount

  const handleRate = (remembered: boolean) => {
    if (!currentCard) return
    onRateCard(currentCard.card_id, remembered)
    setFlipped(false)
    setCardIdx((i) => (i + 1) % flashcards.length)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Learning Progress & Revision</h1>
          <p className="vc-page-sub">
            Review key concepts with flashcards, a chapter cheat sheet, and topic progress.
          </p>
        </div>
        <div className="vc-tabs">
          <button type="button" className="vc-tab" data-active={tab === 'flashcards'} onClick={() => setTab('flashcards')}>
            Flashcards
          </button>
          <button type="button" className="vc-tab" data-active={tab === 'cheatsheet'} onClick={() => setTab('cheatsheet')}>
            Cheat Sheet
          </button>
          <button type="button" className="vc-tab" data-active={tab === 'overview'} onClick={() => setTab('overview')}>
            Overview
          </button>
        </div>
      </div>

      {/* Leitner Summary Strip */}
      <div className="vc-three-col">
        <div className="vc-panel vc-card-tint-gold" style={{ padding: 14 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>Box 1 — Review Today</div>
          <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>{boxCounts[1]} cards</div>
        </div>
        <div className="vc-panel vc-card-tint-blue" style={{ padding: 14 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>Box 2 — Review in 3 Days</div>
          <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>{boxCounts[2]} cards</div>
        </div>
        <div className="vc-panel vc-card-tint-emerald" style={{ padding: 14 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>Box 3 — Review in 7 Days (Mastered)</div>
          <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>{boxCounts[3]} cards</div>
        </div>
      </div>

      {tab === 'flashcards' && currentCard && (
        <section style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="vc-pill vc-pill-navy tabular-nums">
              Card {cardIdx + 1} / {flashcards.length}
            </span>
            <span className={`vc-pill ${activeBox === 3 ? 'vc-pill-emerald' : activeBox === 2 ? 'vc-pill-blue' : 'vc-pill-gold'}`}>
              Leitner Box {activeBox}
            </span>
          </div>

          <button
            type="button"
            className={`vc-flashcard ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? 'Show question side of flashcard' : 'Reveal answer side of flashcard'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className={`vc-pill ${flipped ? 'vc-pill-emerald' : 'vc-pill-blue'}`}>
                {flipped ? 'Answer' : 'Question'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: 'var(--vc-text-muted)' }}>
                <RotateCw size={14} /> Tap to flip
              </span>
            </div>
            <p className="hi-text" style={{ fontSize: '1.2rem', fontWeight: 700, lineHeight: 1.55 }}>
              {flipped ? currentCard.back_hi : currentCard.front_hi}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {currentCard.locked_terms.map((t) => (
                <span key={t} className="vc-pill">{t}</span>
              ))}
            </div>
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="vc-btn vc-btn-outline vc-btn-sm"
                onClick={() => {
                  setFlipped(false)
                  setCardIdx((i) => (i - 1 + flashcards.length) % flashcards.length)
                }}
              >
                <ChevronLeft size={15} /> Prev
              </button>
              <button
                type="button"
                className="vc-btn vc-btn-outline vc-btn-sm"
                onClick={() => {
                  setFlipped(false)
                  setCardIdx((i) => (i + 1) % flashcards.length)
                }}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="vc-btn vc-btn-gold vc-btn-sm" onClick={() => handleRate(false)}>
                Again (Box 1)
              </button>
              <button type="button" className="vc-btn vc-btn-emerald vc-btn-sm" onClick={() => handleRate(true)}>
                <CheckCircle2 size={15} /> Got It (Move Up)
              </button>
            </div>
          </div>
        </section>
      )}

      {tab === 'cheatsheet' && (
        <div className="vc-two-col">
          <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Key Revision Points</h2>
            <ul className="hi-text" style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {bundle.lessons.summary.one_screen_points_hi.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </section>

          <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Formula Sheet</h2>
            {bundle.lessons.summary.formula_sheet.map((f) => (
              <div
                key={f.name_en}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  background: 'var(--vc-blue-tint)',
                  border: '1.5px solid rgba(61, 109, 181, 0.25)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--vc-blue)' }}>{f.name_en}</div>
                <div
                  style={{ margin: '6px 0', overflowX: 'auto' }}
                  dangerouslySetInnerHTML={{ __html: renderLatexInline(f.latex) }}
                />
                <div className="hi-text" style={{ fontSize: '0.84rem', color: 'var(--vc-text-secondary)' }}>
                  {f.meaning_hi}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'overview' && (
        <div className="vc-two-col">
          <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Mastered vs Pending Topics</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span className="vc-pill vc-pill-emerald tabular-nums">{completedCount} Mastered</span>
              <span className="vc-pill vc-pill-gold tabular-nums">{pendingCount} Pending</span>
            </div>
            <div className="vc-progress-track" style={{ height: 12 }}>
              <div
                className="vc-progress-fill emerald"
                style={{ width: `${Math.round((completedCount / Math.max(1, totalTopics)) * 100)}%` }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {bundle.lessons.topics.map((t) => {
                const done = progress.completedTopics.includes(t.topic_id)
                return (
                  <div
                    key={t.topic_id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: done ? 'var(--vc-emerald-tint)' : 'var(--vc-surface-soft)',
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{t.title_en}</span>
                    <span className={`vc-pill ${done ? 'vc-pill-emerald' : ''}`} style={{ fontSize: '0.72rem' }}>
                      {done ? 'Done' : 'Pending'}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Quiz & Diagnostic Summary</h2>
            <div className="vc-two-col" style={{ gap: 10 }}>
              <div style={{ padding: 14, borderRadius: 14, background: 'var(--vc-surface-soft)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>Quiz Attempts</div>
                <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                  {progress.quizAttempts}
                </div>
              </div>
              <div style={{ padding: 14, borderRadius: 14, background: 'var(--vc-emerald-tint)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>Mastery Verified</div>
                <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--vc-emerald)' }}>
                  {progress.masteredQuizzes.length}
                </div>
              </div>
              <div style={{ padding: 14, borderRadius: 14, background: 'var(--vc-gold-tint)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>Diagnostic Score</div>
                <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                  {progress.diagnosticScore !== null
                    ? `${progress.diagnosticScore}/${bundle.lessons.prerequisites.diagnostic_questions.length || 3}`
                    : '—'}
                </div>
              </div>
              <div style={{ padding: 14, borderRadius: 14, background: 'var(--vc-blue-tint)' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>Study Streak</div>
                <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--vc-blue)' }}>
                  {progress.streakDays} days
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
