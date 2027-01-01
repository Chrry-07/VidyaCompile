import { useState } from 'react'
import { ArrowRight, CheckCircle2, Clock, RotateCcw, Sparkles } from 'lucide-react'
import type { BundlePackage, LearningMode } from '../types/bundle'

interface DiagnosticViewProps {
  bundle: BundlePackage
  onComplete: (score: number, recommendedMode: LearningMode) => void
  onStartLesson: (mode: LearningMode) => void
}

export function DiagnosticView({ bundle, onComplete, onStartLesson }: DiagnosticViewProps) {
  const questions = bundle.lessons.prerequisites.diagnostic_questions
  const refreshers = bundle.lessons.prerequisites.refresher_cards
  const threshold = bundle.lessons.prerequisites.routing_threshold

  const [idx, setIdx] = useState(0)
  const [selected, setSelected] = useState<'A' | 'B' | 'C' | 'D' | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const current = questions[idx]
  const pct = Math.round(((finished ? questions.length : idx) / questions.length) * 100)

  const handleSelect = (key: 'A' | 'B' | 'C' | 'D') => {
    if (selected) return
    setSelected(key)
    if (key === current.correct_key) {
      setScore((s) => s + 1)
    }
  }

  const handleNext = () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1)
      setSelected(null)
    } else {
      const finalScore = score
      const recMode: LearningMode = finalScore < threshold ? 'simplified' : 'exam_ready'
      setFinished(true)
      onComplete(finalScore, recMode)
    }
  }

  const reset = () => {
    setIdx(0)
    setSelected(null)
    setScore(0)
    setFinished(false)
  }

  if (questions.length === 0) {
    return (
      <div className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 640 }}>
        <h1 className="vc-page-title">Pre-Flight Check</h1>
        <p className="vc-page-sub">No prerequisite questions are included in this bundle.</p>
        <button type="button" className="vc-btn vc-btn-primary vc-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onStartLesson('simplified')}>
          Open Lesson Player <ArrowRight size={15} />
        </button>
      </div>
    )
  }

  if (finished) {
    const needsRefresher = score < threshold
    const recMode: LearningMode = needsRefresher ? 'simplified' : 'exam_ready'
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 820 }}>
        <div
          className="vc-panel"
          style={{
            background: needsRefresher ? 'var(--vc-gold-tint)' : 'var(--vc-emerald-tint)',
            borderColor: needsRefresher ? 'var(--vc-gold)' : 'var(--vc-emerald)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <span className={`vc-pill ${needsRefresher ? 'vc-pill-gold' : 'vc-pill-emerald'}`} style={{ alignSelf: 'flex-start' }}>
            <Sparkles size={13} />
            Score: {score}/{questions.length}
          </span>
          <h1 className="vc-page-title">
            {needsRefresher
              ? 'Recommended: Simplified Mode + Refresher Cards'
              : 'Recommended: Exam-Ready Mode'}
          </h1>
          <p className="hi-text">
            {needsRefresher
              ? `कोई चिंता नहीं! पहले नीचे दिए गए ${refreshers.length} छोटे Prerequisite Refresher कार्ड्स पढ़ लीजिए, फिर Simplified Hindi मोड में पाठ शुरू करें।`
              : 'शाबाश! आपके मूल Physics concepts मज़बूत हैं। आप सीधे Exam-Ready बोर्ड स्तर की भाषा में पाठ शुरू कर सकते हैं।'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="vc-btn vc-btn-primary"
              onClick={() => onStartLesson(recMode)}
            >
              Start in {needsRefresher ? 'Simplified' : 'Exam-Ready'} Mode
              <ArrowRight size={16} />
            </button>
            <button type="button" className="vc-btn vc-btn-outline" onClick={reset}>
              <RotateCcw size={15} />
              Retake Check
            </button>
          </div>
        </div>

        {needsRefresher && (
          <div className="vc-three-col">
            {refreshers.map((card) => (
              <article key={card.card_id} className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span className="vc-pill vc-pill-gold" style={{ alignSelf: 'flex-start' }}>
                  Refresher
                </span>
                <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>{card.title_hi}</h2>
                <p className="hi-text" style={{ fontSize: '0.88rem', color: 'var(--vc-text-secondary)' }}>
                  {card.body_hi}
                </p>
                <div
                  className="hi-text"
                  style={{
                    marginTop: 'auto',
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'var(--vc-emerald-tint)',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  ✓ {card.key_takeaway_hi}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 780 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Pre-Flight Check</h1>
          <p className="vc-page-sub">
            Three quick questions to choose the right explanation mode for this chapter.
          </p>
        </div>
        <span className="vc-pill vc-pill-blue tabular-nums">
          <Clock size={13} /> Question {idx + 1} of {questions.length}
        </span>
      </div>

      <div className="vc-progress-track" style={{ height: 10 }}>
        <div className="vc-progress-fill orange" style={{ width: `${Math.max(12, pct)}%` }} />
      </div>

      <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 className="hi-text" style={{ fontSize: '1.16rem', fontWeight: 700, lineHeight: 1.55 }}>
          {current.prompt_hi}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(['A', 'B', 'C', 'D'] as const).map((key) => {
            const isPicked = selected === key
            const isRight = key === current.correct_key
            let bg = 'var(--vc-surface)'
            let border = 'var(--vc-border)'
            if (selected) {
              if (isRight) {
                bg = 'var(--vc-emerald-tint)'
                border = 'var(--vc-emerald)'
              } else if (isPicked) {
                bg = 'var(--vc-gold-tint)'
                border = 'var(--vc-gold)'
              }
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelect(key)}
                style={{
                  textAlign: 'left',
                  padding: '13px 16px',
                  borderRadius: 14,
                  border: `1.5px solid ${border}`,
                  background: bg,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    background: isRight && selected ? 'var(--vc-emerald)' : 'var(--vc-surface-soft)',
                    color: isRight && selected ? '#fff' : 'var(--vc-text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {key}
                </span>
                <span className="hi-text" style={{ flex: 1 }}>{current.options[key]}</span>
                {selected && isRight && <CheckCircle2 size={18} color="#059669" />}
              </button>
            )
          })}
        </div>

        {selected && (
          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: selected === current.correct_key ? 'var(--vc-emerald-tint)' : 'var(--vc-gold-tint)',
              border: `1.5px solid ${selected === current.correct_key ? 'var(--vc-emerald)' : 'var(--vc-gold)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 700 }}>
              {selected === current.correct_key ? '✓ सही उत्तर!' : `सही उत्तर: ${current.correct_key}`}
            </div>
            <p className="hi-text" style={{ fontSize: '0.92rem' }}>{current.explanation_hi}</p>
            <button
              type="button"
              className="vc-btn vc-btn-primary vc-btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={handleNext}
            >
              {idx + 1 < questions.length ? 'Next Question' : 'See My Mode Recommendation'}
              <ArrowRight size={15} />
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
