import { useMemo, useState } from 'react'
import katex from 'katex'
import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react'
import { playBundledOrFallback } from '../offline/audioSynth'
import type { EquationWalkthrough, WorkedExample } from '../types/bundle'

interface EquationStepperProps {
  bundleId: string
  equation: EquationWalkthrough
  workedExample?: WorkedExample
  talkBackSafeMute: boolean
  playbackRate: number
}

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, {
      displayMode: true,
      throwOnError: false,
      output: 'htmlAndMathml',
    })
  } catch {
    return tex
  }
}

export function EquationStepper({
  bundleId,
  equation,
  workedExample,
  talkBackSafeMute,
  playbackRate,
}: EquationStepperProps) {
  const [stepIdx, setStepIdx] = useState(0)
  const mainHtml = useMemo(() => renderLatex(equation.latex), [equation.latex])
  const currentStep = equation.steps[stepIdx] ?? equation.steps[0]
  const stepHtml = useMemo(
    () => (currentStep ? renderLatex(currentStep.expression_latex) : ''),
    [currentStep],
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Main Equation */}
      <div className="vc-katex-box">
        <div
          aria-label={equation.verbalized_hi}
          dangerouslySetInnerHTML={{ __html: mainHtml }}
        />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid rgba(61, 109, 181, 0.25)',
          }}
        >
          <p className="hi-text" style={{ fontSize: '0.88rem', color: 'var(--vc-text-secondary)' }}>
            <strong>Spoken form:</strong> {equation.verbalized_hi}
          </p>
          <button
            type="button"
            className="vc-btn vc-btn-outline vc-btn-sm"
            onClick={() =>
              void playBundledOrFallback(
                bundleId,
                equation.steps[0]?.audio_path,
                equation.verbalized_hi,
                {
                  lang: 'hi-IN',
                  rate: playbackRate,
                  muted: talkBackSafeMute,
                },
              )
            }
          >
            <Volume2 size={14} />
            Read Aloud
          </button>
        </div>
      </div>

      {/* Step-by-Step Walkthrough */}
      {equation.steps.length > 0 && currentStep && (
        <div className="vc-panel" style={{ padding: 16, borderRadius: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              Step-by-Step Derivation ({stepIdx + 1}/{equation.steps.length})
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {equation.steps.map((st, idx) => (
                <button
                  key={st.step_number}
                  type="button"
                  className={`vc-btn vc-btn-sm tabular-nums ${idx === stepIdx ? 'vc-btn-navy' : 'vc-btn-outline'}`}
                  style={{ minHeight: 30, padding: '0 10px' }}
                  onClick={() => setStepIdx(idx)}
                >
                  {st.step_number}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              background: 'var(--vc-surface-soft)',
              borderRadius: 12,
              padding: '8px 12px',
              overflowX: 'auto',
              marginBottom: 10,
            }}
            dangerouslySetInnerHTML={{ __html: stepHtml }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <p className="hi-text" style={{ fontSize: '0.95rem', flex: 1 }}>
              {currentStep.explanation_hi}
            </p>
            <button
              type="button"
              className="vc-btn vc-btn-outline vc-btn-sm"
              onClick={() =>
                void playBundledOrFallback(
                  bundleId,
                  currentStep.audio_path,
                  currentStep.explanation_hi,
                  { lang: 'hi-IN', rate: playbackRate, muted: talkBackSafeMute },
                )
              }
            >
              <Volume2 size={14} />
              Step Audio
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            <button
              type="button"
              className="vc-btn vc-btn-outline vc-btn-sm"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={15} />
              Prev Step
            </button>
            <button
              type="button"
              className="vc-btn vc-btn-primary vc-btn-sm"
              disabled={stepIdx === equation.steps.length - 1}
              onClick={() => setStepIdx((i) => Math.min(equation.steps.length - 1, i + 1))}
            >
              Next Step
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Worked Example */}
      {workedExample && (
        <div
          className="vc-panel"
          style={{
            padding: 16,
            borderRadius: 16,
            borderColor: 'rgba(5, 150, 105, 0.45)',
            background: 'var(--vc-emerald-tint)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Worked Example</span>
          </div>
          <p className="hi-text" style={{ fontWeight: 600, marginBottom: 8 }}>
            {workedExample.problem_hi}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {Object.entries(workedExample.given_values).map(([k, v]) => (
              <span key={k} className="vc-pill tabular-nums">
                {k} = {v}
              </span>
            ))}
          </div>
          <ol className="hi-text" style={{ margin: '0 0 10px 18px', padding: 0 }}>
            {workedExample.solution_steps_hi.map((line, i) => (
              <li key={i} style={{ marginBottom: 4 }}>{line}</li>
            ))}
          </ol>
          <div className="vc-pill vc-pill-navy tabular-nums" style={{ fontSize: '0.84rem' }}>
            Answer: {workedExample.final_answer}
          </div>
        </div>
      )}
    </div>
  )
}
