import { useState } from 'react'
import { Volume2 } from 'lucide-react'
import { speakOfflineDemo } from '../offline/audioSynth'
import type { DiagramWalkthrough } from '../types/bundle'

interface FbdSvgStepperProps {
  diagram: DiagramWalkthrough
  talkBackSafeMute: boolean
  playbackRate: number
  showAriaDefault?: boolean
}

export function FbdSvgStepper({
  diagram,
  talkBackSafeMute,
  playbackRate,
  showAriaDefault = true,
}: FbdSvgStepperProps) {
  const [stepIdx, setStepIdx] = useState(0)
  const [showDescription, setShowDescription] = useState(showAriaDefault)
  const activeStep = diagram.steps[stepIdx]
  const highlightId = activeStep?.highlight_element_id

  const isHl = (id: string) => highlightId === id

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="vc-svg-stage">
        {diagram.template_type === 'horizontal_block' && (
          <svg viewBox="0 0 460 250" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <defs>
              <marker id="arr-blue" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#3D6DB5" />
              </marker>
              <marker id="arr-orange" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#F36E2B" />
              </marker>
              <marker id="arr-emerald" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#059669" />
              </marker>
              <marker id="arr-navy" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#272C42" />
              </marker>
            </defs>

            {/* Ground surface */}
            <line x1="40" y1="168" x2="420" y2="168" stroke="#272C42" strokeWidth="3" />
            {[60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => (
              <line key={x} x1={x} y1="168" x2={x - 10} y2="180" stroke="#94A3B8" strokeWidth="1.5" />
            ))}

            {/* Block */}
            <g opacity={highlightId && !isHl('block-body') ? 0.88 : 1}>
              <rect
                x="175"
                y="96"
                width="110"
                height="72"
                rx="12"
                fill={isHl('block-body') ? '#FCE9B8' : '#FFFFFF'}
                stroke={isHl('block-body') ? '#F36E2B' : '#272C42'}
                strokeWidth={isHl('block-body') ? 3.5 : 2.5}
              />
              <text x="230" y="130" textAnchor="middle" fill="#272C42" fontSize="14" fontWeight="700">
                Block (m)
              </text>
              <text x="230" y="148" textAnchor="middle" fill="#4E556D" fontSize="11">
                v = constant →
              </text>
            </g>

            {/* Weight vector mg */}
            <g opacity={!highlightId || isHl('vec-weight') ? 1 : 0.4}>
              <line
                x1="230"
                y1="168"
                x2="230"
                y2="225"
                stroke="#3D6DB5"
                strokeWidth={isHl('vec-weight') ? 5 : 3.5}
                markerEnd="url(#arr-blue)"
              />
              <text x="242" y="218" fill="#3D6DB5" fontSize="13" fontWeight="700">
                Weight (mg)
              </text>
            </g>

            {/* Normal Reaction N */}
            <g opacity={!highlightId || isHl('vec-normal') ? 1 : 0.4}>
              <line
                x1="230"
                y1="96"
                x2="230"
                y2="34"
                stroke="#059669"
                strokeWidth={isHl('vec-normal') ? 5 : 3.5}
                markerEnd="url(#arr-emerald)"
              />
              <text x="242" y="46" fill="#059669" fontSize="13" fontWeight="700">
                Normal (N)
              </text>
            </g>

            {/* Applied Force F */}
            <g opacity={!highlightId || isHl('vec-applied') ? 1 : 0.4}>
              <line
                x1="285"
                y1="132"
                x2="375"
                y2="132"
                stroke="#F36E2B"
                strokeWidth={isHl('vec-applied') ? 5 : 3.5}
                markerEnd="url(#arr-orange)"
              />
              <text x="305" y="120" fill="#F36E2B" fontSize="13" fontWeight="700">
                Applied Force (F)
              </text>
            </g>

            {/* Friction f */}
            <g opacity={!highlightId || isHl('vec-friction') || isHl('vec-applied') ? 1 : 0.4}>
              <line
                x1="175"
                y1="132"
                x2="85"
                y2="132"
                stroke="#272C42"
                strokeWidth={isHl('vec-friction') ? 5 : 3.5}
                markerEnd="url(#arr-navy)"
              />
              <text x="72" y="120" fill="#272C42" fontSize="13" fontWeight="700">
                Friction (f)
              </text>
            </g>
          </svg>
        )}

        {diagram.template_type === 'inclined_plane' && (
          <svg viewBox="0 0 460 250" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <defs>
              <marker id="inc-blue" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#3D6DB5" />
              </marker>
              <marker id="inc-em" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#059669" />
              </marker>
              <marker id="inc-or" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#F36E2B" />
              </marker>
            </defs>
            <polygon points="70,210 380,210 380,75" fill="#E7EAF4" stroke="#272C42" strokeWidth="2.5" />
            <text x="128" y="200" fill="#272C42" fontSize="13" fontWeight="700">θ</text>
            <g transform="translate(245,112) rotate(-23.5)">
              <rect x="-32" y="-42" width="64" height="42" rx="8" fill="#FCE9B8" stroke="#272C42" strokeWidth="2.5" />
              <text x="0" y="-17" textAnchor="middle" fill="#272C42" fontSize="12" fontWeight="700">m</text>
            </g>
            {/* Straight down mg */}
            <g opacity={!highlightId || isHl('inc-weight') ? 1 : 0.35}>
              <line x1="238" y1="100" x2="238" y2="195" stroke="#3D6DB5" strokeWidth="4" markerEnd="url(#inc-blue)" />
              <text x="248" y="188" fill="#3D6DB5" fontSize="12" fontWeight="700">mg</text>
            </g>
            {/* Perpendicular normal */}
            <g opacity={!highlightId || isHl('inc-normal') ? 1 : 0.35}>
              <line x1="238" y1="100" x2="205" y2="32" stroke="#059669" strokeWidth="4" markerEnd="url(#inc-em)" />
              <text x="155" y="34" fill="#059669" fontSize="12" fontWeight="700">N = mg cosθ</text>
            </g>
            {/* Parallel down plane */}
            <g opacity={!highlightId || isHl('inc-parallel') ? 1 : 0.35}>
              <line x1="238" y1="100" x2="152" y2="138" stroke="#F36E2B" strokeWidth="4" markerEnd="url(#inc-or)" />
              <text x="108" y="118" fill="#F36E2B" fontSize="12" fontWeight="700">mg sinθ</text>
            </g>
          </svg>
        )}

        {diagram.template_type === 'force_vectors' && (
          <svg viewBox="0 0 460 190" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <defs>
              <marker id="fv-or" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#F36E2B" />
              </marker>
              <marker id="fv-bl" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#3D6DB5" />
              </marker>
              <marker id="fv-em" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#059669" />
              </marker>
            </defs>
            <circle cx="220" cy="82" r="22" fill="#FCE9B8" stroke="#272C42" strokeWidth="2.5" />
            <text x="220" y="87" textAnchor="middle" fill="#272C42" fontSize="13" fontWeight="700">m</text>
            <g opacity={!highlightId || isHl('fv-f1') ? 1 : 0.35}>
              <line x1="242" y1="82" x2="395" y2="82" stroke="#F36E2B" strokeWidth="5" markerEnd="url(#fv-or)" />
              <text x="290" y="66" fill="#F36E2B" fontSize="13" fontWeight="700">F₁ = 20 N →</text>
            </g>
            <g opacity={!highlightId || isHl('fv-f2') ? 1 : 0.35}>
              <line x1="198" y1="82" x2="108" y2="82" stroke="#3D6DB5" strokeWidth="5" markerEnd="url(#fv-bl)" />
              <text x="86" y="66" fill="#3D6DB5" fontSize="13" fontWeight="700">← f = 8 N</text>
            </g>
            <g opacity={!highlightId || isHl('fv-net') ? 1 : 0.35}>
              <line x1="220" y1="142" x2="335" y2="142" stroke="#059669" strokeWidth="5.5" markerEnd="url(#fv-em)" />
              <text x="220" y="168" fill="#059669" fontSize="13" fontWeight="700">Net Force = 20 − 8 = 12 N (Right)</text>
            </g>
          </svg>
        )}
      </div>

      {/* Step selector pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {diagram.steps.map((st, idx) => (
          <button
            key={st.step_number}
            type="button"
            className={`vc-btn vc-btn-sm ${idx === stepIdx ? 'vc-btn-navy' : 'vc-btn-outline'}`}
            onClick={() => setStepIdx(idx)}
          >
            {st.step_number}. {st.label_hi}
          </button>
        ))}
      </div>

      {activeStep && (
        <div
          style={{
            background: 'var(--vc-blue-tint)',
            border: '1.5px solid rgba(61, 109, 181, 0.35)',
            borderRadius: 14,
            padding: '12px 14px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <p className="hi-text" style={{ flex: 1, minWidth: 180, fontSize: '0.92rem' }}>
            <strong>{activeStep.label_hi}:</strong> {activeStep.explanation_hi}
          </p>
          <button
            type="button"
            className="vc-btn vc-btn-outline vc-btn-sm"
            onClick={() =>
              speakOfflineDemo(`${activeStep.label_hi}. ${activeStep.explanation_hi}`, {
                lang: 'hi-IN',
                rate: playbackRate,
                muted: talkBackSafeMute,
              })
            }
          >
            <Volume2 size={14} />
            Narrate
          </button>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <button
          type="button"
          className="vc-btn vc-btn-outline vc-btn-sm"
          onClick={() => setShowDescription((v) => !v)}
        >
          {showDescription ? 'Hide ARIA Description' : 'Show Screen-Reader Description'}
        </button>
      </div>
      {showDescription && (
        <p className="hi-text" style={{ fontSize: '0.84rem', color: 'var(--vc-text-secondary)', paddingLeft: 10, borderLeft: '3px solid var(--vc-gold)' }}>
          {diagram.aria_description}
        </p>
      )}
    </div>
  )
}
