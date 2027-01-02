import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  FolderKanban,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { BundlePackage, NavRoute, UserProgress } from '../types/bundle'

interface DashboardViewProps {
  bundle: BundlePackage
  bundlesCount: number
  progress: UserProgress
  dueRevisionCount: number
  onNavigate: (route: NavRoute) => void
  onOpenTopic: (topicId: string) => void
}

export function DashboardView({
  bundle,
  bundlesCount,
  progress,
  dueRevisionCount,
  onNavigate,
  onOpenTopic,
}: DashboardViewProps) {
  const totalTopics = bundle.lessons.topics.length
  const completedCount = bundle.lessons.topics.filter((t) =>
    progress.completedTopics.includes(t.topic_id),
  ).length
  const completionPct = Math.round((completedCount / Math.max(1, totalTopics)) * 100)
  const accuracy =
    progress.quizAttempts > 0
      ? Math.round((progress.quizCorrect / progress.quizAttempts) * 100)
      : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Editorial Section Title + Quick Filter Pills (matching Screenshot 1) */}
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">My Learning Space</h1>
          <p className="vc-page-sub hi-text">
            {bundle.manifest.subject}
            {bundle.manifest.grade_level ? ` (${bundle.manifest.grade_level})` : ''} •{' '}
            {bundle.manifest.language.toUpperCase()} • {bundle.manifest.chapter_title}
          </p>
        </div>
        <div className="vc-tabs">
          <button
            type="button"
            className="vc-tab"
            data-active="true"
            onClick={() => onNavigate('lesson')}
          >
            All lessons
          </button>
          <button type="button" className="vc-tab" onClick={() => onNavigate('diagnostic')}>
            Pre-Flight Check
          </button>
          <button type="button" className="vc-tab" onClick={() => onNavigate('mastery')}>
            Concept Check
          </button>
          <button type="button" className="vc-tab" onClick={() => onNavigate('compile')}>
            + Compile PDF
          </button>
        </div>
      </div>

      {/* 4 Tinted Top Status Cards */}
      <section className="vc-stats-grid" aria-label="Learning summary cards">
        {/* Card 1: Continue Learning (Gold tint) */}
        <article
          className="vc-panel vc-card-tint-gold"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14, padding: 18 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="vc-pill" style={{ background: '#FFFFFF', color: '#272C42', borderColor: 'rgba(39,44,66,0.2)' }}>
              {bundle.manifest.subject}
            </span>
            <Bookmark size={17} color="#272C42" aria-hidden="true" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 4 }}>
              Continue Learning
            </h2>
            <p className="hi-text" style={{ fontSize: '0.84rem', color: 'var(--vc-text-secondary)' }}>
              {bundle.manifest.chapter_title}
            </p>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, marginBottom: 6 }}>
              <span>Progress</span>
              <span className="tabular-nums">{completedCount}/{totalTopics} topics</span>
            </div>
            <div className="vc-progress-track">
              <div className="vc-progress-fill" style={{ width: `${completionPct}%` }} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              {completionPct}% done
            </span>
            <button
              type="button"
              className="vc-btn vc-btn-primary vc-btn-sm"
              onClick={() =>
                onOpenTopic(progress.lastTopicId || bundle.lessons.topics[0]?.topic_id || '')
              }
            >
              <Play size={13} />
              Continue
            </button>
          </div>
        </article>

        {/* Card 2: My Study Bundles (Mist tint) */}
        <article
          className="vc-panel vc-card-tint-mist"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14, padding: 18 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="vc-pill vc-pill-muted">Local ZIP Library</span>
            <FolderKanban size={18} color="#3D6DB5" aria-hidden="true" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 4 }}>
              My Study Bundles
            </h2>
            <p className="tabular-nums" style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
              <strong style={{ fontSize: '1.4rem', color: 'var(--vc-text)' }}>{bundlesCount}</strong> chapter{bundlesCount !== 1 ? 's' : ''} saved
            </p>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-secondary)' }}>
            Bundle size: <strong className="tabular-nums">{bundle.validation_report.bundle_zip_kb} KB</strong>
          </div>
          <button
            type="button"
            className="vc-btn vc-btn-navy vc-btn-sm"
            style={{ width: '100%' }}
            onClick={() => onNavigate('bundles')}
          >
            Manage Bundles
          </button>
        </article>

        {/* Card 3: Revision Queue (Blue tint) */}
        <article
          className="vc-panel vc-card-tint-blue"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14, padding: 18 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              className="vc-pill vc-pill-blue"
              title="Spaced-repetition flashcard boxes: missed concepts stay in Box 1 for earlier recall"
            >
              Spaced Review
            </span>
            <RotateCcw size={17} color="#3D6DB5" aria-hidden="true" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 4 }}>
              Revision Queue
            </h2>
            <p className="tabular-nums" style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
              <strong style={{ fontSize: '1.4rem', color: 'var(--vc-text)' }}>{dueRevisionCount}</strong> concepts due
            </p>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-secondary)' }}>
            Leitner spaced-repetition flashcards
          </div>
          <button
            type="button"
            className="vc-btn vc-btn-outline vc-btn-sm"
            style={{ width: '100%' }}
            onClick={() => onNavigate('progress')}
          >
            Start Revision
          </button>
        </article>

        {/* Card 4: Learning Progress (Emerald tint) */}
        <article
          className="vc-panel vc-card-tint-emerald"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14, padding: 18 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="vc-pill vc-pill-emerald">Verified</span>
            <TrendingUp size={18} color="#059669" aria-hidden="true" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 4 }}>
              Learning Progress
            </h2>
            <p className="tabular-nums" style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
              <strong style={{ fontSize: '1.4rem', color: 'var(--vc-text)' }}>{accuracy}%</strong> quiz accuracy
            </p>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--vc-text-secondary)' }}>
            Mastered checks: <strong className="tabular-nums">{progress.masteredQuizzes.length}</strong> • Streak: <strong className="tabular-nums">{progress.streakDays}d</strong>
          </div>
          <button
            type="button"
            className="vc-btn vc-btn-emerald vc-btn-sm"
            style={{ width: '100%' }}
            onClick={() => onNavigate('progress')}
          >
            View Cheat Sheet
          </button>
        </article>
      </section>

      {/* Bottom Split: Left "My Next Lessons" + Right Dark Navy "Your Next Challenge" */}
      <section className="vc-dashboard-split">
        <div className="vc-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: '1.18rem', fontWeight: 700 }}>My Next Lessons</h2>
            <button
              type="button"
              onClick={() => onNavigate('lesson')}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--vc-orange)',
                fontFamily: 'var(--vc-font-latin)',
                fontWeight: 600,
                fontSize: '0.84rem',
              }}
            >
              Open Lesson Player →
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--vc-text-muted)',
              padding: '0 12px 8px',
              borderBottom: '1px solid var(--vc-border)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            <span>Lesson</span>
            <span>Duration</span>
          </div>

          <div>
            {bundle.lessons.topics.map((topic, idx) => {
              const done = progress.completedTopics.includes(topic.topic_id)
              return (
                <button
                  key={topic.topic_id}
                  type="button"
                  className="vc-lesson-row"
                  onClick={() => onOpenTopic(topic.topic_id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        background: done ? 'var(--vc-emerald-tint)' : 'var(--vc-blue-tint)',
                        color: done ? 'var(--vc-emerald)' : 'var(--vc-blue)',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                      }}
                      className="tabular-nums"
                    >
                      {done ? <CheckCircle2 size={17} /> : String(idx + 1).padStart(2, '0')}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--vc-text)' }}>
                        {String(idx + 1).padStart(2, '0')}. {topic.title_en}
                      </div>
                      <div className="hi-text" style={{ fontSize: '0.82rem', color: 'var(--vc-text-secondary)' }}>
                        {topic.title_hi}
                      </div>
                    </div>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: 'var(--vc-text-secondary)',
                      flexShrink: 0,
                    }}
                  >
                    <Clock size={14} />
                    {topic.duration_min ?? 8} min
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Dark Navy Featured Card (matching reference right card) */}
        <aside className="vc-panel-dark" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: '#CBD5E1', fontWeight: 600 }}>
              Recommended Next Step
            </span>
            <Sparkles size={18} color="#E7B053" />
          </div>

          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.25 }}>
              Your Next Challenge: Concept Check
            </h2>
            <p className="hi-text" style={{ fontSize: '0.88rem', color: '#CBD5E1', marginTop: 8 }}>
              {bundle.lessons.topics[0]?.diagnostic_quizzes[0]?.prompt_hi ||
                bundle.lessons.doubt_bank[0]?.question_hi ||
                'Test your understanding with misconception-aware feedback.'}
            </p>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.08)',
              borderRadius: 14,
              padding: 12,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.8rem',
              color: '#E5E8F2',
            }}
          >
            <span>Pre-Flight Check</span>
            <span className="tabular-nums" style={{ color: '#E7B053', fontWeight: 700 }}>
              {progress.diagnosticScore !== null
                ? `${progress.diagnosticScore}/${bundle.lessons.prerequisites.diagnostic_questions.length || 3} scored`
                : 'Not taken'}
            </span>
          </div>

          <button
            type="button"
            className="vc-btn vc-btn-primary"
            style={{ width: '100%' }}
            onClick={() => onNavigate('mastery')}
          >
            Start Concept Check
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            className="vc-btn"
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.1)',
              borderColor: 'rgba(255,255,255,0.2)',
              color: '#FFFFFF',
            }}
            onClick={() => onNavigate('diagnostic')}
          >
            Take Pre-Flight Check
          </button>
        </aside>
      </section>
    </div>
  )
}
