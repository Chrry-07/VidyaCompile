import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Mic,
  MicOff,
  Sparkles,
} from 'lucide-react'
import { AudioBar } from '../components/AudioBar'
import { EquationStepper } from '../components/EquationStepper'
import { FbdSvgStepper } from '../components/FbdSvgStepper'
import { LockedText } from '../components/LockedTermPill'
import { devanagariToHinglish } from '../offline/transliterate'
import { isVoiceRecognitionSupported, startVoiceListen, type VoiceListenHandle } from '../offline/voiceInput'
import {
  LANGUAGE_LABELS,
  type AccessibilitySettings,
  type BundlePackage,
  type GlossaryItem,
  type LearningMode,
  type LessonLanguage,
  type NavRoute,
  type UserProgress,
} from '../types/bundle'

const DIAGRAM_LABELS: Record<string, string> = {
  horizontal_block: 'Free-Body Diagram',
  inclined_plane: 'Free-Body Diagram',
  pulley: 'Pulley System Diagram',
  force_vectors: 'Force Vector Diagram',
  venn_diagram: 'Venn Diagram',
  coordinate_graph: 'Coordinate Graph',
  bar_chart: 'Bar Chart',
  line_chart: 'Trend Line Chart',
  timeline: 'Visual Timeline',
  concept_flow: 'Concept Flow Diagram',
}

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
  const topic = topics.find((t) => t.topic_id === activeTopicId) ?? topics[0]
  const topicIdx = topics.findIndex((t) => t.topic_id === topic.topic_id)
  const isCompleted = progress.completedTopics.includes(topic.topic_id)
  const [expandedGroup, setExpandedGroup] = useState(true)

  const bundleLang: LessonLanguage =
    bundle.manifest.language === 'en' || bundle.manifest.language === 'hi-en'
      ? bundle.manifest.language
      : 'hi'
  const [displayLang, setDisplayLang] = useState<LessonLanguage>(bundleLang)

  useEffect(() => {
    setDisplayLang(bundleLang)
  }, [bundle.manifest.bundle_id, bundleLang])

  const totalMinutes = topics.reduce((sum, t) => sum + (t.duration_min ?? 8), 0)
  const rawExplanation =
    mode === 'simplified'
      ? topic.explanations.simplified_hi
      : topic.explanations.exam_ready_hi
  const explanationText =
    displayLang === bundleLang
      ? rawExplanation
      : displayLang === 'hi-en' && bundleLang === 'hi'
        ? devanagariToHinglish(rawExplanation)
        : displayLang === 'en' && bundleLang !== 'en'
          ? topic.concept_en ||
            `${topic.title_en}. Key terms: ${topic.explanations.locked_terms_used.join(', ')}. Compile this chapter in English for full native dual-level prose and English audio.`
          : rawExplanation
  const isNativeLang = displayLang === bundleLang
  const activeAudioPath =
    mode === 'simplified'
      ? topic.explanations.simplified_audio_path
      : topic.explanations.exam_ready_audio_path
  const activeCaptionPath =
    mode === 'simplified'
      ? topic.explanations.simplified_caption_path
      : topic.explanations.exam_ready_caption_path

  const nextTopic = topics[topicIdx + 1]
  const [voiceListening, setVoiceListening] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null)
  const voiceRef = useRef<VoiceListenHandle | null>(null)
  const voiceSupported = isVoiceRecognitionSupported()

  useEffect(() => {
    return () => voiceRef.current?.stop()
  }, [])

  const handleVoiceCommand = () => {
    if (voiceListening) {
      voiceRef.current?.stop()
      setVoiceListening(false)
      return
    }
    setVoiceStatus('Listening… say "Simpler", "Exam", "Next", or "Quiz".')
    setVoiceListening(true)
    voiceRef.current = startVoiceListen({
      lang: 'en-IN',
      onResult: (raw) => {
        const cmd = raw.toLowerCase()
        if (cmd.includes('simpl') || cmd.includes('easy')) {
          onModeChange('simplified')
          setVoiceStatus(`Voice: "${raw}" → switched to Simplified mode`)
        } else if (cmd.includes('exam') || cmd.includes('board')) {
          onModeChange('exam_ready')
          setVoiceStatus(`Voice: "${raw}" → switched to Exam-Ready mode`)
        } else if (cmd.includes('next') && nextTopic) {
          onSelectTopic(nextTopic.topic_id)
          setVoiceStatus(`Voice: "${raw}" → opened ${nextTopic.title_en}`)
        } else if (cmd.includes('quiz') || cmd.includes('check') || cmd.includes('test')) {
          setVoiceStatus(`Voice: "${raw}" → opening Concept Check`)
          onNavigate('mastery')
        } else if (cmd.includes('doubt')) {
          onNavigate('doubts')
        } else {
          setVoiceStatus(`Heard "${raw}" — try "Simpler", "Exam", "Next", "Quiz", or "Doubt".`)
        }
      },
      onError: (msg) => setVoiceStatus(msg),
      onEnd: () => {
        setVoiceListening(false)
        voiceRef.current = null
      },
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Breadcrumb + Header + 3 Tinted Badges */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: '0.8rem', color: 'var(--vc-text-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
            <span>{bundle.manifest.chapter_title}</span>
            <span>/</span>
            <span style={{ color: 'var(--vc-orange-dark)', fontWeight: 600 }}>{topic.title_en}</span>
          </div>
          <span className="vc-pill vc-pill-muted" style={{ fontSize: '0.74rem' }}>
            {bundle.manifest.subject}
            {bundle.manifest.grade_level ? ` · ${bundle.manifest.grade_level}` : ''} ·{' '}
            {LANGUAGE_LABELS[displayLang]}
          </span>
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
          </div>
        </div>
      </div>

      {/* Split Layout: Left Main Content, Right Chapter Navigation */}
      <div className="vc-lesson-split">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {/* Section A: English Concept Box (only shown if topic provides concept_en) */}
          {topic.concept_en && (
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
                {topic.concept_en}
              </p>
            </section>
          )}

          {/* Section B: Explanation with Language Switcher (Hindi / Hinglish / English) + Reading Level Toggle */}
          <section className="vc-panel vc-lesson-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                  {displayLang === 'hi'
                    ? 'Same Concept in Everyday Hindi'
                    : displayLang === 'hi-en'
                      ? 'Same Concept in Hinglish'
                      : 'Explanation in English'}
                </h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)' }}>
                  Exam-critical terms stay locked — tap any highlighted term for its meaning, phonetics &amp; audio.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <div className="vc-segmented" role="group" aria-label="Lesson language">
                  {(['hi', 'hi-en', 'en'] as const).map((lng) => (
                    <button
                      key={lng}
                      type="button"
                      className="vc-seg-btn"
                      data-active={displayLang === lng}
                      onClick={() => setDisplayLang(lng)}
                    >
                      {LANGUAGE_LABELS[lng]}
                    </button>
                  ))}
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
                <button
                  type="button"
                  className={`vc-btn vc-btn-sm ${voiceListening ? 'vc-btn-primary' : 'vc-btn-outline'}`}
                  onClick={handleVoiceCommand}
                  aria-pressed={voiceListening}
                  title={
                    voiceSupported
                      ? 'Voice commands: "Simpler", "Exam", "Next", "Quiz"'
                      : 'Browser voice commands unavailable — tap controls directly'
                  }
                >
                  {voiceListening ? <MicOff size={14} /> : <Mic size={14} />}
                  <span>{voiceListening ? 'Listening…' : 'Voice'}</span>
                </button>
              </div>
            </div>

            {voiceStatus && (
              <div
                role="status"
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--vc-text-secondary)',
                  background: 'var(--vc-surface-soft)',
                  borderRadius: 10,
                  padding: '6px 10px',
                  border: '1px solid var(--vc-border)',
                }}
              >
                {voiceStatus}
              </div>
            )}

            {!isNativeLang && (
              <div
                style={{
                  fontSize: '0.78rem',
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'var(--vc-gold-tint)',
                  border: '1px solid var(--vc-gold)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>
                  {displayLang === 'hi-en' && bundleLang === 'hi'
                    ? 'Showing offline Roman-script Hinglish view. Compile natively in Hinglish for natural AI phrasing & Indian English voice.'
                    : `This bundle was compiled in ${LANGUAGE_LABELS[bundleLang]}. Compile natively in ${LANGUAGE_LABELS[displayLang]} for full dual-level prose & audio.`}
                </span>
                <button
                  type="button"
                  className="vc-btn vc-btn-navy vc-btn-sm"
                  style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.74rem' }}
                  onClick={() => onNavigate('compile')}
                >
                  Compile in {LANGUAGE_LABELS[displayLang]}
                </button>
              </div>
            )}

            <div
              className="vc-lesson-prose"
              lang={displayLang === 'hi' ? 'hi' : 'en'}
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

          {/* Section C: Audio Player (Real bundled Hindi MP3 + WordBoundary captions when available) */}
          <section className="vc-panel vc-lesson-card">
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
              Audio & Transcript
            </h2>
            <AudioBar
              bundleId={bundle.manifest.bundle_id}
              title={`${topic.title_en} (${mode === 'simplified' ? 'Simplified' : 'Exam-Ready'})`}
              audioPath={activeAudioPath}
              captionPath={activeCaptionPath}
              fallbackText={explanationText}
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
            <section className="vc-panel vc-lesson-card">
              <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
                Equation Walkthrough
              </h2>
              <EquationStepper
                bundleId={bundle.manifest.bundle_id}
                equation={topic.equations[0]}
                workedExample={topic.worked_examples[0]}
                talkBackSafeMute={settings.talkBackSafeMute}
                playbackRate={settings.playbackRate}
              />
            </section>
          )}

          {/* Section E: Lightweight Parametric Accessible Diagram */}
          {topic.diagrams.length > 0 && (
            <section className="vc-panel vc-lesson-card">
              <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
                {DIAGRAM_LABELS[topic.diagrams[0].template_type] ?? 'Visual Diagram'}
              </h2>
              <FbdSvgStepper
                bundleId={bundle.manifest.bundle_id}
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
        </div>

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
            <span className="hi-text">{bundle.manifest.chapter_title}</span>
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
              className="vc-btn vc-btn-outline vc-btn-sm"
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
