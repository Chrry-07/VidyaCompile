import { useEffect, useMemo, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { playBundledOrFallback, stopOfflineSpeech } from '../offline/audioSynth'
import type { DiagramWalkthrough } from '../types/bundle'

interface FbdSvgStepperProps {
  bundleId: string
  diagram: DiagramWalkthrough
  talkBackSafeMute: boolean
  playbackRate: number
  showAriaDefault?: boolean
}

/**
 * Strip dangerous SVG elements/attributes before injecting compiler-generated markup.
 * Uses the browser's DOMParser in SVG mode and only allows standard vector/ARIA tags.
 */
function sanitizeSvgMarkup(raw: string): string {
  if (!raw || !raw.trim().includes('<svg')) return ''
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(raw, 'image/svg+xml')
    if (doc.querySelector('parsererror')) return ''
    const svg = doc.documentElement
    if (svg.tagName.toLowerCase() !== 'svg') return ''

    const forbidden = doc.querySelectorAll('script, foreignObject, iframe, object, embed, link, style')
    forbidden.forEach((el) => el.remove())

    const allEls = doc.querySelectorAll('*')
    allEls.forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase()
        const val = attr.value.trim().toLowerCase()
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name)
        } else if (
          (name === 'href' || name === 'xlink:href') &&
          (val.startsWith('javascript:') || val.startsWith('data:'))
        ) {
          el.removeAttribute(attr.name)
        }
      }
    })
    return new XMLSerializer().serializeToString(svg)
  } catch {
    return ''
  }
}

export function FbdSvgStepper({
  bundleId,
  diagram,
  talkBackSafeMute,
  playbackRate,
  showAriaDefault = true,
}: FbdSvgStepperProps) {
  const [stepIdx, setStepIdx] = useState(0)
  const [showDescription, setShowDescription] = useState(showAriaDefault)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const activeStep = diagram.steps[stepIdx]
  const highlightId = activeStep?.highlight_element_id

  useEffect(() => {
    setStepIdx(0)
  }, [diagram.diagram_id])

  const safeCustomSvg = useMemo(
    () => sanitizeSvgMarkup(diagram.svg_markup || ''),
    [diagram.svg_markup],
  )

  // Dynamically highlight the matching <g id="..."> inside compiler-generated svg_markup
  useEffect(() => {
    if (!safeCustomSvg || !stageRef.current) return
    const svg = stageRef.current.querySelector('svg')
    if (!svg) return
    const groups = svg.querySelectorAll('g[id]')
    groups.forEach((g) => {
      const id = g.getAttribute('id')
      if (!highlightId) {
        g.setAttribute('opacity', '1')
        g.removeAttribute('data-vc-highlight')
      } else if (id === highlightId) {
        g.setAttribute('opacity', '1')
        g.setAttribute('data-vc-highlight', 'true')
      } else {
        g.setAttribute('opacity', '0.32')
        g.removeAttribute('data-vc-highlight')
      }
    })
  }, [safeCustomSvg, highlightId])

  const isHl = (id: string) => highlightId === id

  const handleNarrate = () => {
    if (!activeStep) return
    void playBundledOrFallback(
      bundleId,
      activeStep.audio_path,
      `${activeStep.label_hi}. ${activeStep.explanation_hi}`,
      {
        lang: 'hi-IN',
        rate: playbackRate,
        muted: talkBackSafeMute,
      },
    )
  }

  useEffect(() => {
    return () => stopOfflineSpeech()
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="vc-svg-stage" ref={stageRef}>
        {safeCustomSvg ? (
          <div
            className="vc-custom-svg-wrap"
            style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
            dangerouslySetInnerHTML={{ __html: safeCustomSvg }}
          />
        ) : diagram.template_type === 'horizontal_block' ? (
          <svg viewBox="0 0 460 250" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <defs>
              <marker id="arr-blue" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#3D6DB5" />
              </marker>
              <marker id="arr-orange" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#C2410C" />
              </marker>
              <marker id="arr-emerald" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#047857" />
              </marker>
              <marker id="arr-navy" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#272C42" />
              </marker>
            </defs>

            <line x1="40" y1="168" x2="420" y2="168" stroke="#272C42" strokeWidth="3" />
            {[60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => (
              <line key={x} x1={x} y1="168" x2={x - 10} y2="180" stroke="#94A3B8" strokeWidth="1.5" />
            ))}

            <g opacity={highlightId && !isHl('block-body') && !isHl('block') ? 0.55 : 1}>
              <rect
                x="175"
                y="96"
                width="110"
                height="72"
                rx="12"
                fill={isHl('block-body') || isHl('block') ? '#FCE9B8' : '#FFFFFF'}
                stroke={isHl('block-body') || isHl('block') ? '#C2410C' : '#272C42'}
                strokeWidth={isHl('block-body') || isHl('block') ? 3.5 : 2.5}
              />
              <text x="230" y="130" textAnchor="middle" fill="#272C42" fontSize="14" fontWeight="700">
                Block (m)
              </text>
              <text x="230" y="148" textAnchor="middle" fill="#4E556D" fontSize="11">
                v = constant →
              </text>
            </g>

            <g opacity={!highlightId || isHl('vec-weight') ? 1 : 0.35}>
              <line x1="230" y1="168" x2="230" y2="225" stroke="#3D6DB5" strokeWidth={isHl('vec-weight') ? 5 : 3.5} markerEnd="url(#arr-blue)" />
              <text x="242" y="218" fill="#3D6DB5" fontSize="13" fontWeight="700">Weight (mg)</text>
            </g>

            <g opacity={!highlightId || isHl('vec-normal') ? 1 : 0.35}>
              <line x1="230" y1="96" x2="230" y2="34" stroke="#047857" strokeWidth={isHl('vec-normal') ? 5 : 3.5} markerEnd="url(#arr-emerald)" />
              <text x="242" y="46" fill="#047857" fontSize="13" fontWeight="700">Normal (N)</text>
            </g>

            <g opacity={!highlightId || isHl('vec-applied') || isHl('force-right') ? 1 : 0.35}>
              <line x1="285" y1="132" x2="375" y2="132" stroke="#C2410C" strokeWidth={isHl('vec-applied') || isHl('force-right') ? 5 : 3.5} markerEnd="url(#arr-orange)" />
              <text x="305" y="120" fill="#C2410C" fontSize="13" fontWeight="700">Applied Force (F)</text>
            </g>

            <g opacity={!highlightId || isHl('vec-friction') || isHl('vec-applied') || isHl('force-left') ? 1 : 0.35}>
              <line x1="175" y1="132" x2="85" y2="132" stroke="#272C42" strokeWidth={isHl('vec-friction') || isHl('force-left') ? 5 : 3.5} markerEnd="url(#arr-navy)" />
              <text x="72" y="120" fill="#272C42" fontSize="13" fontWeight="700">Friction (f)</text>
            </g>
          </svg>
        ) : diagram.template_type === 'inclined_plane' ? (
          <svg viewBox="0 0 460 250" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <defs>
              <marker id="inc-blue" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#3D6DB5" />
              </marker>
              <marker id="inc-em" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#047857" />
              </marker>
              <marker id="inc-or" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#C2410C" />
              </marker>
            </defs>
            <polygon points="70,210 380,210 380,75" fill="#E7EAF4" stroke="#272C42" strokeWidth="2.5" />
            <text x="128" y="200" fill="#272C42" fontSize="13" fontWeight="700">θ</text>
            <g transform="translate(245,112) rotate(-23.5)">
              <rect x="-32" y="-42" width="64" height="42" rx="8" fill="#FCE9B8" stroke="#272C42" strokeWidth="2.5" />
              <text x="0" y="-17" textAnchor="middle" fill="#272C42" fontSize="12" fontWeight="700">m</text>
            </g>
            <g opacity={!highlightId || isHl('inc-weight') || isHl('force-gravity') ? 1 : 0.35}>
              <line x1="238" y1="100" x2="238" y2="195" stroke="#3D6DB5" strokeWidth="4" markerEnd="url(#inc-blue)" />
              <text x="248" y="188" fill="#3D6DB5" fontSize="12" fontWeight="700">mg</text>
            </g>
            <g opacity={!highlightId || isHl('inc-normal') || isHl('force-normal') ? 1 : 0.35}>
              <line x1="238" y1="100" x2="205" y2="32" stroke="#047857" strokeWidth="4" markerEnd="url(#inc-em)" />
              <text x="155" y="34" fill="#047857" fontSize="12" fontWeight="700">N = mg cosθ</text>
            </g>
            <g opacity={!highlightId || isHl('inc-parallel') || isHl('force-net') ? 1 : 0.35}>
              <line x1="238" y1="100" x2="152" y2="138" stroke="#C2410C" strokeWidth="4" markerEnd="url(#inc-or)" />
              <text x="108" y="118" fill="#C2410C" fontSize="12" fontWeight="700">mg sinθ</text>
            </g>
          </svg>
        ) : diagram.template_type === 'pulley' ? (
          <svg viewBox="0 0 420 250" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <rect x="0" y="0" width="420" height="250" fill="#F8FAFC" rx="12" />
            <line x1="150" y1="20" x2="270" y2="20" stroke="#475569" strokeWidth="4" />
            <line x1="210" y1="20" x2="210" y2="55" stroke="#475569" strokeWidth="3" />
            <g id="pulley-wheel" opacity={!highlightId || isHl('pulley-wheel') ? 1 : 0.35}>
              <circle cx="210" cy="65" r="24" fill="#CBD5E1" stroke="#334155" strokeWidth="3" />
              <circle cx="210" cy="65" r="5" fill="#334155" />
            </g>
            <line x1="176" y1="65" x2="176" y2="145" stroke="#334155" strokeWidth="2.5" />
            <line x1="244" y1="65" x2="244" y2="155" stroke="#334155" strokeWidth="2.5" />
            <g id="mass-1" opacity={!highlightId || isHl('mass-1') ? 1 : 0.35}>
              <rect x="150" y="145" width="52" height="40" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2.5" rx="5" />
              <text x="176" y="170" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#1E3A8A">m₁</text>
            </g>
            <g id="mass-2" opacity={!highlightId || isHl('mass-2') ? 1 : 0.35}>
              <rect x="218" y="155" width="52" height="46" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.5" rx="5" />
              <text x="244" y="183" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#166534">m₂</text>
            </g>
          </svg>
        ) : (
          <svg viewBox="0 0 460 190" role="img" aria-labelledby={`${diagram.diagram_id}-t ${diagram.diagram_id}-d`}>
            <title id={`${diagram.diagram_id}-t`}>{diagram.title_hi}</title>
            <desc id={`${diagram.diagram_id}-d`}>{diagram.aria_description}</desc>
            <defs>
              <marker id="fv-or" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#C2410C" />
              </marker>
              <marker id="fv-bl" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#3D6DB5" />
              </marker>
              <marker id="fv-em" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#047857" />
              </marker>
            </defs>
            <circle cx="220" cy="82" r="22" fill="#FCE9B8" stroke="#272C42" strokeWidth="2.5" />
            <text x="220" y="87" textAnchor="middle" fill="#272C42" fontSize="13" fontWeight="700">m</text>
            <g opacity={!highlightId || isHl('fv-f1') || isHl('force-right') ? 1 : 0.35}>
              <line x1="242" y1="82" x2="395" y2="82" stroke="#C2410C" strokeWidth="5" markerEnd="url(#fv-or)" />
              <text x="290" y="66" fill="#C2410C" fontSize="13" fontWeight="700">F₁ = 20 N →</text>
            </g>
            <g opacity={!highlightId || isHl('fv-f2') || isHl('force-left') ? 1 : 0.35}>
              <line x1="198" y1="82" x2="108" y2="82" stroke="#3D6DB5" strokeWidth="5" markerEnd="url(#fv-bl)" />
              <text x="86" y="66" fill="#3D6DB5" fontSize="13" fontWeight="700">← f = 8 N</text>
            </g>
            <g opacity={!highlightId || isHl('fv-net') || isHl('force-net') ? 1 : 0.35}>
              <line x1="220" y1="142" x2="335" y2="142" stroke="#047857" strokeWidth="5.5" markerEnd="url(#fv-em)" />
              <text x="220" y="168" fill="#047857" fontSize="13" fontWeight="700">Net Force = 20 − 8 = 12 N (Right)</text>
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
            onClick={handleNarrate}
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
        <p
          className="hi-text"
          style={{
            fontSize: '0.84rem',
            color: 'var(--vc-text-secondary)',
            paddingLeft: 10,
            borderLeft: '3px solid var(--vc-gold)',
          }}
        >
          {diagram.aria_description}
        </p>
      )}
    </div>
  )
}
