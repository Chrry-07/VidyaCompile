import { useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { AudioBar } from '../components/AudioBar'
import { EquationStepper } from '../components/EquationStepper'
import { FbdSvgStepper } from '../components/FbdSvgStepper'
import { LockedText } from '../components/LockedTermPill'
import type {
  AccessibilitySettings,
  BundlePackage,
  GlossaryItem,
  LearningMode,
  NavRoute,
  UserProgress,
} from '../types/bundle'

interface LessonPlayerViewProps {
  bundle: BundlePackage
  activeTopicId: string
  mode: LearningMode
  onModeChange: (mode: LearningMode) => void
  onSelectTopic: (topicId: string) => void
  onToggleComplete: (topicId: string) => void
  progress: UserProgress
  settings: AccessibilitySettings
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void
  onSelectGlossaryTerm: (term: GlossaryItem) => void
  onNavigate: (route: NavRoute) => void
}

export function LessonPlayerView({
  bundle,
  activeTopicId,
  mode,
  onModeChange,
  onSelectTopic,
  onToggleComplete,
  progress,
  settings,
  onUpdateSettings,
  onSelectGlossaryTerm,
  onNavigate,
}: LessonPlayerViewProps) {
  const topics = bundle.lessons.topics
  const topic = topics.find((t) => t.topic_id === activeTopicId) ?? topics[1] ?? topics[0]
  const topicIdx = topics.findIndex((t) => t.topic_id === topic.topic_id)
  const isCompleted = progress.completedTopics.includes(topic.topic_id)
  const [expandedGroup, setExpandedGroup] = useState(true)

  const totalMinutes = topics.reduce((sum, t) => sum + (t.duration_min ?? 8), 0)
  const explanationText =
    mode === 'simplified'
      ? topic.explanations.simplified_hi
      : topic.explanations.exam_ready_hi

  const nextTopic = topics[topicIdx + 1]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Breadcrumb + Header + 3 Tinted Badges (matching Screenshot 2 structure) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: 'var(--vc-text-muted)' }}>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              border: 'none',
              background: 'transparent',
              color: 'var(--vc-text)',
              fontWeight: 600,
              padding: 0,
            }}
          >
            <ArrowLeft size={15} /> Dashboard
          </button>
          <span>/</span>
          <span>Laws of Motion</span>
          <span>/</span>
          <span style={{ color: 'var(--vc-orange)', fontWeight: 600 }}>{topic.title_en}</span>
        </div>

        <div className="vc-page-head">
          <div>
            <h1 className="vc-page-title">{topic.title_en}</h1>
            <p className="vc-page-sub hi-text">{topic.title_hi}</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="vc-pill vc-pill-gold tabular-nums">
              <BookOpen size={13} /> {topics.length} topics
            </span>
            <span className="vc-pill vc-pill-gold tabular-nums">
              <Clock size={13} /> {totalMinutes} min
            </span>
            <span className="vc-pill vc-pill-muted">
              <WifiOff size={13} /> Offline Ready
            </span>
          </div>
        </div>
      </div>

      {/* Split Layout: Left Main Content, Right Chapter Navigation */}
      <div className="vc-lesson-split">
        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Section A: English Concept Box */}
          <section
            className="vc-panel"
            style={{
              background: 'var(--vc-navy)',
              color: '#FFFFFF',
              borderColor: 'var(--vc-navy)',
              padding: 20,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="vc-pill" style={{ background: 'rgba(255,255,255,0.14)', color: '#FDE68A', borderColor: 'transparent' }}>
                Textbook Definition
              </span>
              <span className="tabular-nums" style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>
                Topic {String(topicIdx + 1).padStart(2, '0')} / {String(topics.length).padStart(2, '0')}
              </span>
            </div>
            <p style={{ fontFamily: 'var(--vc-font-latin)', fontSize: '1.05rem', lineHeight: 1.55, color: '#F8FAFC' }}>
              {topic.concept_en ||
                'Every body continues in its state of rest or uniform motion in a straight line unless compelled by an external unbalanced force.'}
            </p>
          </section>

          {/* Section B: Hindi Explanation with Tappable Locked English Term Pills + Simplified / Exam-Ready Toggle */}
          <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                  Explanation
                </h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>
                  Tap any underlined English term for its Hindi meaning, pronunciation, and audio.
                </p>
              </div>
              <div className="vc-segmented" role="group" aria-label="Explanation reading mode">
                <button
                  type="button"
                  className="vc-seg-btn"
                  data-active={mode === 'simplified'}
                  onClick={() => onModeChange('simplified')}
                >
                  Simplified
                </button>
                <button
                  type="button"
                  className="vc-seg-btn"
                  data-active={mode === 'exam_ready'}
                  onClick={() => onModeChange('exam_ready')}
                >
                  Exam-Ready
                </button>
              </div>
            </div>

            <div
              style={{
                background: 'var(--vc-surface-soft)',
                borderRadius: 16,
                padding: '16px 18px',
                border: '1.5px solid var(--vc-border)',
                fontSize: '1.02rem',
              }}
            >
              <LockedText
                text={explanationText}
                glossary={bundle.manifest.glossary}
                onSelectTerm={onSelectGlossaryTerm}
                phoneticInline={settings.phoneticInline}
                sentenceChunking={settings.sentenceChunking}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--vc-text-muted)' }}>
                Quick terms:
              </span>
              {topic.explanations.locked_terms_used.map((termName) => {
                const match = bundle.manifest.glossary.find(
                  (g) => g.term_en.toLowerCase() === termName.toLowerCase(),
                )
                if (!match) return null
                return (
                  <button
                    key={termName}
                    type="button"
                    className="vc-locked-term"
                    onClick={() => onSelectGlossaryTerm(match)}
                  >
                    {match.term_en}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Section C: Audio Player */}
          <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
              Audio & Transcript
            </h2>
            <AudioBar
              title={`${topic.title_en} (${mode === 'simplified' ? 'Simplified' : 'Exam-Ready'})`}
              segments={bundle.lessons.transcript_segments}
              playbackRate={settings.playbackRate}
              onRateChange={(rate) => onUpdateSettings({ playbackRate: rate })}
              talkBackSafeMute={settings.talkBackSafeMute}
              onToggleTalkBackMute={() =>
                onUpdateSettings({ talkBackSafeMute: !settings.talkBackSafeMute })
              }
              autoShowTranscript={settings.autoShowTranscripts}
              syncedHighlights={settings.syncedHighlights}
            />
          </section>

          {/* Section D: Equation Walkthrough (KaTeX + MathML + Worked Example) */}
          {topic.equations.length > 0 && (
            <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
                Equation Walkthrough
              </h2>
              <EquationStepper
                equation={topic.equations[0]}
                workedExample={topic.worked_examples[0]}
                talkBackSafeMute={settings.talkBackSafeMute}
                playbackRate={settings.playbackRate}
              />
            </section>
          )}

          {/* Section E: Lightweight Parametric SVG Free-Body Diagram */}
          {topic.diagrams.length > 0 && (
            <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
                Free-Body Diagram
              </h2>
              <FbdSvgStepper
                diagram={topic.diagrams[0]}
                talkBackSafeMute={settings.talkBackSafeMute}
                playbackRate={settings.playbackRate}
                showAriaDefault={settings.verbalizeDiagramsDefault}
              />
            </section>
          )}

          {/* Bottom Completion & Mastery Actions */}
          <div
            className="vc-panel"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              background: 'var(--vc-card-gold)',
            }}
          >
            <button
              type="button"
              className={`vc-btn ${isCompleted ? 'vc-btn-emerald' : 'vc-btn-navy'}`}
              onClick={() => onToggleComplete(topic.topic_id)}
            >
              {isCompleted ? <CheckCircle2 size={17} /> : <Circle size={17} />}
              {isCompleted ? 'Completed' : 'Mark Topic Complete'}
            </button>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="vc-btn vc-btn-primary"
                onClick={() => onNavigate('mastery')}
              >
                <Sparkles size={16} />
                Concept Check
              </button>
              {nextTopic && (
                <button
                  type="button"
                  className="vc-btn vc-btn-outline"
                  onClick={() => onSelectTopic(nextTopic.topic_id)}
                >
                  Next: {nextTopic.title_en.split(' ').slice(0, 3).join(' ')} →
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right Chapter & Topic Navigation Accordion */}
        <aside className="vc-panel" style={{ padding: 14, position: 'sticky', top: 16 }}>
          <button
            type="button"
            onClick={() => setExpandedGroup((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              border: 'none',
              background: 'var(--vc-surface-soft)',
              padding: '12px 14px',
              borderRadius: 14,
              fontWeight: 700,
              fontSize: '0.94rem',
              textAlign: 'left',
            }}
          >
            <span>01. Laws of Motion</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>
              <span className="tabular-nums">{totalMinutes}m</span>
              {expandedGroup ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </button>

          {expandedGroup && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 10 }}>
              {topics.map((t, idx) => {
                const active = t.topic_id === topic.topic_id
                const done = progress.completedTopics.includes(t.topic_id)
                return (
                  <button
                    key={t.topic_id}
                    type="button"
                    onClick={() => onSelectTopic(t.topic_id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: `1.5px solid ${active ? 'var(--vc-orange)' : 'transparent'}`,
                      background: active ? 'var(--vc-orange-tint)' : 'transparent',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      {done ? (
                        <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0 }} />
                      ) : (
                        <Circle size={16} color={active ? '#F36E2B' : '#94A3B8'} style={{ flexShrink: 0 }} />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: active ? 700 : 600, fontSize: '0.84rem', color: 'var(--vc-text)' }}>
                          {idx + 1}. {t.title_en}
                        </div>
                        <div className="hi-text" style={{ fontSize: '0.74rem', color: 'var(--vc-text-muted)' }}>
                          {t.title_hi}
                        </div>
                      </div>
                    </div>
                    <span className="tabular-nums" style={{ fontSize: '0.74rem', color: 'var(--vc-text-muted)', flexShrink: 0 }}>
                      {t.duration_min ?? 8}m
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 14,
              background: 'var(--vc-blue-tint)',
              border: '1.5px solid rgba(61, 109, 181, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Ready to test understanding?</div>
            <button
              type="button"
              className="vc-btn vc-btn-navy vc-btn-sm"
              style={{ width: '100%' }}
              onClick={() => onNavigate('diagnostic')}
            >
              60-Sec Pre-Flight Check
            </button>
            <button
              type="button"
              className="vc-btn vc-btn-primary vc-btn-sm"
              style={{ width: '100%' }}
              onClick={() => onNavigate('mastery')}
            >
              Start Concept Check
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
