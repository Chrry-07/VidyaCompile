import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  RotateCcw,
  Volume2,
} from 'lucide-react'
import { LockedText } from '../components/LockedTermPill'
import { playBundledOrFallback, stopOfflineSpeech } from '../offline/audioSynth'
import type { BundlePackage, GlossaryItem } from '../types/bundle'

interface MasteryEngineViewProps {
  bundle: BundlePackage
  masteredQuizIds: string[]
  talkBackSafeMute: boolean
  playbackRate: number
  onRecordAttempt: (quizId: string, correct: boolean, mastered: boolean) => void
  onSelectGlossaryTerm: (term: GlossaryItem) => void
}

export function MasteryEngineView({
  bundle,
  masteredQuizIds,
  talkBackSafeMute,
  playbackRate,
  onRecordAttempt,
  onSelectGlossaryTerm,
}: MasteryEngineViewProps) {
  const allQuizzes = bundle.lessons.topics.flatMap((t) =>
    t.diagnostic_quizzes.map((q) => ({ topicTitle: t.title_en, quiz: q })),
  )
  const [quizIdx, setQuizIdx] = useState(0)
  const current = allQuizzes[quizIdx] ?? allQuizzes[0]

  const [pickedKey, setPickedKey] = useState<'A' | 'B' | 'C' | 'D' | null>(null)
  const [inRecovery, setInRecovery] = useState(false)
  const [verifyPicked, setVerifyPicked] = useState<'A' | 'B' | 'C' | 'D' | null>(null)
  const [verifyRecorded, setVerifyRecorded] = useState(false)
  const [masteryVerified, setMasteryVerified] = useState(false)
  const [syncedFlash, setSyncedFlash] = useState(false)

  useEffect(() => {
    setQuizIdx(0)
    setPickedKey(null)
    setInRecovery(false)
    setVerifyPicked(null)
    setVerifyRecorded(false)
    setMasteryVerified(false)
    setSyncedFlash(false)
    stopOfflineSpeech()
  }, [bundle.manifest.bundle_id])

  useEffect(() => {
    return () => stopOfflineSpeech()
  }, [])

  if (!current) {
    return (
      <div className="vc-panel">
        <h2>No diagnostic items available in this bundle.</h2>
      </div>
    )
  }

  const { quiz } = current
  const pickedOption = pickedKey ? quiz.options.find((o) => o.key === pickedKey) : null
  // CRITICAL: Look up the exact misconception remediation mapped to the student's chosen wrong option
  const remediation =
    pickedOption && !pickedOption.is_correct
      ? (pickedOption.misconception_id && quiz.remediations[pickedOption.misconception_id]) ||
        quiz.remediations[pickedOption.key] ||
        Object.values(quiz.remediations)[0]
      : undefined

  const resetForQuiz = (nextIdx: number) => {
    stopOfflineSpeech()
    setQuizIdx(nextIdx)
    setPickedKey(null)
    setInRecovery(false)
    setVerifyPicked(null)
    setVerifyRecorded(false)
    setMasteryVerified(false)
    setSyncedFlash(false)
  }

  const handlePrimaryPick = (optKey: 'A' | 'B' | 'C' | 'D') => {
    const opt = quiz.options.find((o) => o.key === optKey)
    if (!opt) return
    stopOfflineSpeech()
    setPickedKey(optKey)
    setVerifyPicked(null)
    setVerifyRecorded(false)
    setSyncedFlash(false)
    if (opt.is_correct) {
      setInRecovery(false)
      setMasteryVerified(true)
      onRecordAttempt(quiz.question_id, true, true)
    } else {
      setMasteryVerified(false)
      setInRecovery(true)
      onRecordAttempt(quiz.question_id, false, false)
    }
  }

  const handleVerifyPick = (key: 'A' | 'B' | 'C' | 'D') => {
    if (!remediation || masteryVerified) return
    setVerifyPicked(key)
    const isRight = key === remediation.verification_question.correct_key
    if (isRight) {
      setMasteryVerified(true)
      if (!verifyRecorded) {
        setVerifyRecorded(true)
        onRecordAttempt(quiz.question_id, true, true)
      }
    } else if (!verifyRecorded) {
      setVerifyRecorded(true)
      onRecordAttempt(quiz.question_id, false, false)
    }
  }

  const handlePlayRemediation = () => {
    if (!remediation) return
    setSyncedFlash(true)
    void playBundledOrFallback(
      bundle.manifest.bundle_id,
      remediation.audio_path,
      remediation.simpler_explanation_hi,
      {
        lang: 'hi-IN',
        rate: playbackRate,
        muted: talkBackSafeMute,
        onEnd: () => setSyncedFlash(false),
      },
    )
  }

  const showImpetusSvg =
    remediation?.misconception_id?.toLowerCase().includes('impetus')
  const showCancelSvg =
    remediation?.misconception_id?.toLowerCase().includes('cancel')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 880 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Concept Check</h1>
          <p className="vc-page-sub">
            Misconception-to-Mastery: each wrong option routes to a tailored diagnosis, simpler Hindi explanation, and paired verification question.
          </p>
        </div>
        <div className="vc-tabs">
          {allQuizzes.map((item, i) => {
            const isMastered = masteredQuizIds.includes(item.quiz.question_id)
            return (
              <button
                key={item.quiz.question_id}
                type="button"
                className="vc-tab"
                data-active={i === quizIdx}
                onClick={() => resetForQuiz(i)}
              >
                {isMastered ? '✓ ' : ''}Challenge {i + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Primary Question Card */}
      <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="vc-pill vc-pill-blue">{current.topicTitle}</span>
          {masteredQuizIds.includes(quiz.question_id) && (
            <span className="vc-pill vc-pill-emerald">
              <CheckCircle2 size={13} /> Mastery Verified
            </span>
          )}
        </div>

        <h2 className="hi-text" style={{ fontSize: '1.16rem', fontWeight: 700, lineHeight: 1.55 }}>
          {quiz.prompt_hi}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {quiz.options.map((opt) => {
            const picked = pickedKey === opt.key
            const showRight = masteryVerified && opt.is_correct
            const showWrong = picked && !opt.is_correct
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handlePrimaryPick(opt.key)}
                style={{
                  textAlign: 'left',
                  padding: '13px 15px',
                  borderRadius: 14,
                  border: `1.5px solid ${
                    showRight ? 'var(--vc-emerald)' : showWrong ? 'var(--vc-gold)' : 'var(--vc-border)'
                  }`,
                  background: showRight
                    ? 'var(--vc-emerald-tint)'
                    : showWrong
                      ? 'var(--vc-gold-tint)'
                      : 'var(--vc-surface)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    background: showRight
                      ? 'var(--vc-emerald)'
                      : showWrong
                        ? 'var(--vc-gold)'
                        : 'var(--vc-surface-soft)',
                    color: showRight ? '#FFFFFF' : '#272C42',
                    flexShrink: 0,
                  }}
                >
                  {opt.key}
                </span>
                <span className="hi-text" style={{ flex: 1 }}>{opt.text_hi}</span>
              </button>
            )
          })}
        </div>

        {!pickedKey ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--vc-text-muted)' }}>
            Choose the option you think is best — if you miss it, we diagnose the exact misconception and guide you through a recovery check.
          </p>
        ) : inRecovery ? (
          <p style={{ fontSize: '0.8rem', color: 'var(--vc-text-muted)' }}>
            You can tap another option above to compare its misconception diagnosis, or complete the 4-step recovery check below.
          </p>
        ) : null}
      </section>

      {/* Structured 4-Step Recovery Card (matched specifically to the chosen wrong option) */}
      {inRecovery && remediation && (
        <section
          aria-live="polite"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          {/* Step 1: Named Misconception */}
          <div
            className="vc-panel"
            style={{
              border: '2px solid var(--vc-gold)',
              background: 'var(--vc-gold-tint)',
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start',
            }}
          >
            <AlertTriangle size={22} color="#7C5200" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <span className="vc-pill vc-pill-gold" style={{ marginBottom: 6 }}>
                Step 1 of 4 • Diagnosis for Option {pickedKey}
              </span>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                {remediation.diagnosis_label_en}
              </h3>
              <p className="hi-text" style={{ fontSize: '0.94rem', marginTop: 3 }}>
                {remediation.diagnosis_label_hi}
              </p>
            </div>
          </div>

          {/* Step 2: Simpler Hindi Explanation + Real Bundled Audio */}
          <div
            className="vc-panel"
            style={{
              borderColor: syncedFlash ? 'var(--vc-orange)' : 'var(--vc-blue)',
              background: syncedFlash ? 'var(--vc-orange-tint)' : 'var(--vc-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="vc-pill vc-pill-blue">
                Step 2 of 4 • Simpler Explanation
              </span>
              <button
                type="button"
                className="vc-btn vc-btn-primary vc-btn-sm"
                onClick={handlePlayRemediation}
              >
                <Volume2 size={14} />
                {syncedFlash ? 'Playing…' : 'Listen & Highlight'}
              </button>
            </div>
            <div style={{ fontSize: '1.02rem' }}>
              <LockedText
                text={remediation.simpler_explanation_hi}
                glossary={bundle.manifest.glossary}
                onSelectTerm={onSelectGlossaryTerm}
              />
            </div>
          </div>

          {/* Step 3: Micro Worked Example (+ Contextual SVG only when relevant) */}
          <div className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className="vc-pill" style={{ alignSelf: 'flex-start' }}>
              Step 3 of 4 • Micro Worked Example
            </span>
            <p className="hi-text" style={{ fontSize: '0.96rem' }}>
              {remediation.micro_worked_example_hi}
            </p>
            {showImpetusSvg && (
              <div className="vc-svg-stage" style={{ padding: 10 }}>
                <svg viewBox="0 0 460 120" role="img" aria-label="Puck gliding smoothly on frictionless ice at constant velocity">
                  <title>Frictionless ice puck</title>
                  <desc>A puck pushed once glides on frictionless ice with uniform velocity v and zero net force.</desc>
                  <rect x="20" y="84" width="420" height="12" rx="6" fill="#DCE8F9" stroke="#3D6DB5" strokeWidth="1.5" />
                  <text x="230" y="112" textAnchor="middle" fill="#255399" fontSize="11" fontWeight="600">
                    Frictionless Ice (Friction f ≈ 0, Net Force = 0)
                  </text>
                  <circle cx="95" cy="70" r="14" fill="#E7B053" opacity="0.45" />
                  <path d="M118 70 L280 70" stroke="#047857" strokeWidth="2.5" strokeDasharray="6 6" />
                  <rect x="286" y="56" width="54" height="28" rx="9" fill="#272C42" />
                  <text x="313" y="74" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">Puck</text>
                  <line x1="344" y1="70" x2="404" y2="70" stroke="#C2410C" strokeWidth="3.5" />
                  <polygon points="404,64 418,70 404,76" fill="#C2410C" />
                  <text x="378" y="58" textAnchor="middle" fill="#C2410C" fontSize="11" fontWeight="700">v = const</text>
                </svg>
              </div>
            )}
            {showCancelSvg && (
              <div className="vc-svg-stage" style={{ padding: 10 }}>
                <svg viewBox="0 0 460 120" role="img" aria-label="Action and reaction on rocket and exhaust gases">
                  <title>Rocket action and reaction pair</title>
                  <desc>Rocket pushes exhaust gases down (Action on gas) and gases push rocket up (Reaction on rocket).</desc>
                  <rect x="195" y="20" width="70" height="46" rx="14" fill="#272C42" />
                  <text x="230" y="48" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">Rocket</text>
                  <line x1="230" y1="20" x2="230" y2="2" stroke="#047857" strokeWidth="4" />
                  <text x="318" y="28" fill="#047857" fontSize="11" fontWeight="700">Reaction ↑ (on Rocket)</text>
                  <line x1="230" y1="68" x2="230" y2="108" stroke="#C2410C" strokeWidth="4" />
                  <text x="318" y="96" fill="#C2410C" fontSize="11" fontWeight="700">Action ↓ (on Gas)</text>
                </svg>
              </div>
            )}
          </div>

          {/* Step 4: Paired Isomorphic Verification Question */}
          <div
            className="vc-panel"
            style={{
              border: `2px solid ${masteryVerified ? 'var(--vc-emerald)' : 'var(--vc-navy)'}`,
              background: masteryVerified ? 'var(--vc-emerald-tint)' : 'var(--vc-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <span className={`vc-pill ${masteryVerified ? 'vc-pill-emerald' : 'vc-pill-navy'}`} style={{ alignSelf: 'flex-start' }}>
              Step 4 of 4 • Paired Verification Check
            </span>
            <h3 className="hi-text" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              {remediation.verification_question.prompt_hi}
            </h3>
            <div className="vc-two-col" style={{ gap: 8 }}>
              {(['A', 'B', 'C', 'D'] as const).map((key) => {
                const picked = verifyPicked === key
                const isRight = key === remediation.verification_question.correct_key
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={masteryVerified}
                    onClick={() => handleVerifyPick(key)}
                    style={{
                      textAlign: 'left',
                      padding: '11px 13px',
                      borderRadius: 12,
                      border: `1.5px solid ${
                        picked ? (isRight ? 'var(--vc-emerald)' : 'var(--vc-gold)') : 'var(--vc-border)'
                      }`,
                      background: picked
                        ? isRight
                          ? 'var(--vc-emerald-tint)'
                          : 'var(--vc-gold-tint)'
                        : 'var(--vc-surface)',
                      display: 'flex',
                      gap: 8,
                      alignItems: 'center',
                    }}
                  >
                    <strong>{key}.</strong>
                    <span className="hi-text" style={{ fontSize: '0.9rem' }}>
                      {remediation.verification_question.options[key]}
                    </span>
                  </button>
                )
              })}
            </div>
            {verifyPicked && verifyPicked !== remediation.verification_question.correct_key && (
              <p className="hi-text" style={{ color: '#7C5200', fontWeight: 600 }}>
                {quiz.question_id.includes('first-law')
                  ? 'फिर से सोचें: बिना External Force के वस्तु की speed और दिशा दोनों नहीं बदलते — ऊपर दिया गया मिनी उदाहरण देखकर फिर से चुनें।'
                  : quiz.question_id.includes('third-law')
                    ? 'फिर से सोचें: Action और Reaction हमेशा बराबर और विपरीत होते हैं, और दो अलग वस्तुओं पर लगते हैं — फिर से चुनें।'
                    : `फिर से सोचें: "${remediation.diagnosis_label_hi}" वाले अंतर को ध्यान में रखकर सही विकल्प चुनें।`}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Mastery Verified Emerald Celebration Banner */}
      {masteryVerified && (
        <div
          className="vc-panel"
          style={{
            background: 'var(--vc-emerald-tint)',
            border: '2px solid var(--vc-emerald)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'var(--vc-emerald-btn, #047857)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Award size={26} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.16rem', fontWeight: 700, color: 'var(--vc-emerald)' }}>
                Mastery Verified
              </h3>
              <p className="hi-text" style={{ fontSize: '0.92rem' }}>
                {remediation?.verification_question.success_feedback_hi ||
                  'शाबाश! आपने पहली ही बार में सही जवाब दिया।'}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="vc-btn vc-btn-outline vc-btn-sm" onClick={() => resetForQuiz(quizIdx)}>
              <RotateCcw size={14} /> Try Again
            </button>
            {allQuizzes.length > 1 && (
              <button
                type="button"
                className="vc-btn vc-btn-emerald vc-btn-sm"
                onClick={() => resetForQuiz((quizIdx + 1) % allQuizzes.length)}
              >
                Next Challenge →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
