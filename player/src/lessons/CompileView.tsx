import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileAudio,
  FileUp,
  FolderCheck,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { triggerDownload, unpackBundleZip } from '../offline/unpacker'
import type { BundlePackage, CaptionTrack } from '../types/bundle'

interface CompileViewProps {
  isOffline: boolean
  onImportBundle: (
    pkg: BundlePackage,
    sizeKB: number,
    media?: Record<string, Blob>,
    captions?: Record<string, CaptionTrack>,
  ) => void
  onOpenLesson: () => void
}

interface HealthStatus {
  reachable: boolean
  checking: boolean
  llmConfigured?: boolean
  sttConfigured?: boolean
  llmModel?: string
  retentionPolicy?: string
}

const DEFAULT_API_URL =
  (import.meta.env.VITE_COMPILER_API_URL as string | undefined) || 'http://127.0.0.1:8000'

const SUBJECT_PRESETS = [
  'Physics',
  'Mathematics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Economics',
  'History',
  'Geography',
  'Political Science',
  'Literature',
  'General',
  'Custom…',
]

const PROGRESS_STEPS = [
  { id: 'extract', label: 'Reading your chapter' },
  { id: 'explain', label: 'Writing simple explanations' },
  { id: 'verify', label: 'Double-checking answers & formulas' },
  { id: 'visuals', label: 'Preparing diagrams & charts' },
  { id: 'audio', label: 'Recording offline audio & captions' },
  { id: 'pack', label: 'Packing your study pack' },
]

export function CompileView({ isOffline, onImportBundle, onOpenLesson }: CompileViewProps) {
  const pdfInputRef = useRef<HTMLInputElement | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)
  const zipInputRef = useRef<HTMLInputElement | null>(null)

  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL)
  const [apiToken, setApiToken] = useState('')
  const [health, setHealth] = useState<HealthStatus>({ reachable: false, checking: true })

  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [language, setLanguage] = useState<'hi' | 'hi-en' | 'en'>('hi')
  const [subjectPreset, setSubjectPreset] = useState('Physics')
  const [customSubject, setCustomSubject] = useState('')
  const [gradeLevel, setGradeLevel] = useState('Class 11')
  const [maxTopics, setMaxTopics] = useState(3)
  const [sections, setSections] = useState('')
  const [includeAudio, setIncludeAudio] = useState(true)

  const [compiling, setCompiling] = useState(false)
  const [stepIndex, setStepIndex] = useState(-1)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [compiledPkg, setCompiledPkg] = useState<BundlePackage | null>(null)
  const [compiledBlob, setCompiledBlob] = useState<Blob | null>(null)
  const [compiledMedia, setCompiledMedia] = useState<Record<string, Blob>>({})
  const [compiledCaptions, setCompiledCaptions] = useState<Record<string, CaptionTrack>>({})
  const [responseHeaders, setResponseHeaders] = useState<Record<string, string>>({})
  const [imported, setImported] = useState(false)
  const [loadingSample, setLoadingSample] = useState(false)

  const effectiveSubject =
    subjectPreset === 'Custom…' ? customSubject.trim() || 'General' : subjectPreset

  const checkHealth = useCallback(async (url: string) => {
    if (isOffline) {
      setHealth({ reachable: false, checking: false })
      return
    }
    setHealth((h) => ({ ...h, checking: true }))
    try {
      const clean = url.trim().replace(/\/+$/, '')
      const ctrl = new AbortController()
      const t = window.setTimeout(() => ctrl.abort(), 3500)
      const res = await fetch(`${clean}/health`, { signal: ctrl.signal })
      window.clearTimeout(t)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setHealth({
        reachable: true,
        checking: false,
        llmConfigured: Boolean(data.llm_key_configured),
        sttConfigured: Boolean(data.stt_key_configured),
        llmModel: String(data.llm_model || ''),
        retentionPolicy: String(data.retention_policy || ''),
      })
    } catch {
      setHealth({ reachable: false, checking: false })
    }
  }, [isOffline])

  useEffect(() => {
    void checkHealth(apiUrl)
  }, [apiUrl, checkHealth])

  const handleImportZipFile = async (file: File | null) => {
    if (!file) return
    setErrorMsg(null)
    try {
      const unpacked = await unpackBundleZip(file)
      onImportBundle(unpacked.pkg, unpacked.sizeKB, unpacked.media, unpacked.captions)
      setCompiledPkg(unpacked.pkg)
      setCompiledBlob(file)
      setCompiledMedia(unpacked.media)
      setCompiledCaptions(unpacked.captions)
      setResponseHeaders({})
      setImported(true)
      setStepIndex(PROGRESS_STEPS.length)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'This file does not look like a valid study pack (.zip).')
    }
  }

  const startLiveCompile = async () => {
    if (!pdfFile) {
      setErrorMsg('Please choose a chapter PDF first.')
      return
    }
    setErrorMsg(null)
    setCompiledPkg(null)
    setCompiledBlob(null)
    setCompiledMedia({})
    setCompiledCaptions({})
    setResponseHeaders({})
    setImported(false)
    setCompiling(true)
    setStepIndex(0)

    const progressTimer = window.setInterval(() => {
      setStepIndex((prev) => (prev < PROGRESS_STEPS.length - 2 ? prev + 1 : prev))
    }, 3200)

    try {
      const cleanUrl = apiUrl.trim().replace(/\/+$/, '')
      const form = new FormData()
      form.append('pdf_file', pdfFile)
      if (audioFile) form.append('audio_file', audioFile)
      form.append('language', language)
      form.append('subject', effectiveSubject)
      form.append('grade_level', gradeLevel.trim() || 'General')
      form.append('max_topics', String(maxTopics))
      if (sections.trim()) form.append('sections', sections.trim())
      form.append('include_audio', String(includeAudio))

      const headers: Record<string, string> = {}
      if (apiToken.trim()) headers['X-API-Token'] = apiToken.trim()

      const res = await fetch(`${cleanUrl}/api/compile`, {
        method: 'POST',
        headers,
        body: form,
      })

      if (!res.ok) {
        let detail = 'We could not create this study pack right now. Please try again.'
        try {
          const errJson = await res.json()
          if (errJson?.detail) detail = String(errJson.detail)
        } catch {
          // keep friendly fallback
        }
        throw new Error(detail)
      }

      const hdrs: Record<string, string> = {}
      for (const name of [
        'X-Bundle-Id',
        'X-Bundle-Size-KB',
        'X-SymPy-Pass-Rate',
        'X-Term-Lock-Pass-Rate',
        'X-VidyaCompile-Retention',
        'X-VidyaCompile-Language',
        'X-VidyaCompile-Subject',
      ]) {
        const val = res.headers.get(name)
        if (val) hdrs[name] = val
      }

      const blob = await res.blob()
      const unpacked = await unpackBundleZip(blob)
      setCompiledPkg(unpacked.pkg)
      setCompiledBlob(blob)
      setCompiledMedia(unpacked.media)
      setCompiledCaptions(unpacked.captions)
      setResponseHeaders(hdrs)
      setStepIndex(PROGRESS_STEPS.length)
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach the study pack service. Try the sample pack or open a saved .zip file below.',
      )
      setStepIndex(-1)
    } finally {
      window.clearInterval(progressTimer)
      setCompiling(false)
    }
  }

  const handleLoadVerifiedSample = async () => {
    setErrorMsg(null)
    setLoadingSample(true)
    try {
      const res = await fetch('/samples/laws-of-motion-hi-mock.zip')
      if (!res.ok) throw new Error('Sample study pack could not be loaded.')
      const blob = await res.blob()
      const unpacked = await unpackBundleZip(blob)
      onImportBundle(unpacked.pkg, unpacked.sizeKB, unpacked.media, unpacked.captions)
      setCompiledPkg(unpacked.pkg)
      setCompiledBlob(blob)
      setCompiledMedia(unpacked.media)
      setCompiledCaptions(unpacked.captions)
      setResponseHeaders({})
      setImported(true)
      setStepIndex(PROGRESS_STEPS.length)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load sample study pack.')
    } finally {
      setLoadingSample(false)
    }
  }

  const handleDownload = () => {
    if (!compiledBlob || !compiledPkg) return
    const safeName = compiledPkg.manifest.bundle_id.replace(/[^a-z0-9-_]/gi, '_')
    triggerDownload(compiledBlob, `${safeName}.zip`)
  }

  const handleImport = () => {
    if (!compiledPkg || !compiledBlob) return
    onImportBundle(
      compiledPkg,
      Math.max(1, Math.round(compiledBlob.size / 1024)),
      compiledMedia,
      compiledCaptions,
    )
    setImported(true)
  }

  const readyToCompile = Boolean(pdfFile && health.reachable && !compiling)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 720, width: '100%', margin: '0 auto' }}>
      {/* Clean Student Header */}
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Create a Study Pack</h1>
          <p className="vc-page-sub">
            Turn any chapter PDF into simple lessons, audio, diagrams, and quizzes that work offline.
          </p>
        </div>
        <span
          className={`vc-pill ${
            health.reachable && health.llmConfigured
              ? 'vc-pill-emerald'
              : health.checking
                ? 'vc-pill-muted'
                : 'vc-pill-gold'
          }`}
        >
          {health.checking
            ? 'Connecting…'
            : health.reachable && health.llmConfigured
              ? 'Ready'
              : health.reachable
                ? 'Teacher Setup Needed'
                : 'Offline Mode'}
        </span>
      </div>

      {/* Friendly Quick Start when offline / not yet set up */}
      {!health.checking && (!health.reachable || !health.llmConfigured) && (
        <div
          className="vc-panel"
          style={{
            background: 'var(--vc-gold-tint)',
            borderColor: 'var(--vc-gold)',
            padding: '14px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ flex: '1 1 240px', fontSize: '0.88rem' }}>
            <strong>{isOffline ? 'You are offline.' : 'Just want to explore?'}</strong>{' '}
            Open a ready-made Hindi audio chapter or import a study pack shared by your teacher or friend.
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <input
              ref={zipInputRef}
              type="file"
              accept=".zip,application/zip"
              style={{ display: 'none' }}
              onChange={(e) => {
                void handleImportZipFile(e.target.files?.[0] ?? null)
                e.target.value = ''
              }}
            />
            <button
              type="button"
              className="vc-btn vc-btn-navy vc-btn-sm"
              disabled={loadingSample}
              onClick={() => void handleLoadVerifiedSample()}
            >
              <Volume2 size={15} />
              {loadingSample ? 'Loading…' : 'Try Sample Chapter'}
            </button>
            <button
              type="button"
              className="vc-btn vc-btn-outline vc-btn-sm"
              onClick={() => zipInputRef.current?.click()}
            >
              <FolderCheck size={15} />
              Open Saved .zip
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="vc-panel"
          style={{
            background: 'var(--vc-rose-tint)',
            borderColor: 'var(--vc-rose)',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <AlertCircle size={18} color="#A62E2E" style={{ flexShrink: 0 }} />
            <span style={{ color: 'var(--vc-rose)', fontWeight: 600, fontSize: '0.88rem' }}>
              {errorMsg.length > 95
                ? 'Could not finish building this study pack. Please try again or pick a smaller chapter.'
                : errorMsg}
            </span>
          </div>
          {errorMsg.length > 95 && (
            <details className="vc-disclosure" style={{ background: 'var(--vc-surface)' }}>
              <summary>Technical details</summary>
              <div className="vc-disclosure-body" style={{ fontSize: '0.78rem', color: 'var(--vc-text-muted)', wordBreak: 'break-word' }}>
                {errorMsg}
              </div>
            </details>
          )}
        </div>
      )}

      {/* Single Calm Student Form Card */}
      <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          className={`vc-dropzone ${dragging ? 'is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const f = e.dataTransfer.files?.[0]
            if (f) setPdfFile(f)
          }}
          onClick={() => pdfInputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="Pick a chapter PDF"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              pdfInputRef.current?.click()
            }
          }}
        >
          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf,application/pdf"
            style={{ display: 'none' }}
            onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
          />
          <FileUp size={34} color="#255399" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>
            {pdfFile ? pdfFile.name : 'Pick a chapter PDF'}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--vc-text-muted)', marginTop: 4 }}>
            {pdfFile
              ? `${Math.max(1, Math.round(pdfFile.size / 1024))} KB selected • Tap to change`
              : 'Textbook chapter, class notes, or worksheet'}
          </div>
        </div>

        {/* Optional Audio Clip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 14,
            background: 'var(--vc-surface-soft)',
            border: '1px solid var(--vc-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <FileAudio size={20} color="#C2410C" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {audioFile ? audioFile.name : 'Add class recording (optional)'}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--vc-text-muted)' }}>
                Adds synced captions from a teacher lecture
              </div>
            </div>
          </div>
          <input
            ref={audioInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,.ogg,.webm,.flac,audio/*"
            style={{ display: 'none' }}
            onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            className="vc-btn vc-btn-outline vc-btn-sm"
            onClick={() => audioInputRef.current?.click()}
          >
            {audioFile ? 'Change' : 'Add Audio'}
          </button>
        </div>

        {/* Essential Choices Only */}
        <div className="vc-two-col" style={{ gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
            Study Language
            <select
              className="vc-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'hi' | 'hi-en' | 'en')}
              aria-label="Study language"
            >
              <option value="hi">Hindi (हिन्दी + English terms)</option>
              <option value="hi-en">Hinglish (Easy Roman Hindi)</option>
              <option value="en">English (Simple + Exam-Ready)</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
            Subject
            <select
              className="vc-select"
              value={subjectPreset}
              onChange={(e) => setSubjectPreset(e.target.value)}
              aria-label="Subject"
            >
              {SUBJECT_PRESETS.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </label>
        </div>

        {subjectPreset === 'Custom…' && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
            Your Subject Name
            <input
              type="text"
              className="vc-input"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="e.g., Accountancy, Psychology, Law..."
            />
          </label>
        )}

        <div className="vc-two-col" style={{ gap: 12, alignItems: 'end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
            Class / Level
            <input
              type="text"
              className="vc-input"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              placeholder="e.g., Class 10, Class 11, College"
            />
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem', fontWeight: 600, minHeight: 44, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeAudio}
              onChange={(e) => setIncludeAudio(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: '#C2410C' }}
            />
            Include audio &amp; captions
          </label>
        </div>

        {/* Calm Optional Controls */}
        <details className="vc-disclosure">
          <summary>More options (topic limit, chapters)</summary>
          <div className="vc-disclosure-body">
            <div className="vc-two-col" style={{ gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
                Number of topics (1–6)
                <input
                  type="number"
                  min={1}
                  max={6}
                  className="vc-input tabular-nums"
                  value={maxTopics}
                  onChange={(e) => setMaxTopics(Math.max(1, Math.min(6, Number(e.target.value) || 3)))}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
                Specific sections (optional)
                <input
                  type="text"
                  className="vc-input"
                  value={sections}
                  onChange={(e) => setSections(e.target.value)}
                  placeholder="e.g., 4.1, 4.2"
                />
              </label>
            </div>
          </div>
        </details>

        <button
          type="button"
          className="vc-btn vc-btn-primary"
          style={{ width: '100%', minHeight: 48, fontSize: '0.96rem' }}
          disabled={!readyToCompile}
          onClick={() => void startLiveCompile()}
        >
          <Sparkles size={18} />
          {compiling ? 'Creating your study pack…' : 'Create Study Pack'}
        </button>

        {/* Quiet 3-item summary when idle (replaces giant tech pipeline box) */}
        {!compiling && !compiledPkg && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 8,
              paddingTop: 4,
              borderTop: '1px solid var(--vc-border)',
            }}
          >
            {[
              { icon: BookOpen, label: 'Simple notes' },
              { icon: Headphones, label: 'Offline audio' },
              { icon: ShieldCheck, label: 'Private & saved' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: 'var(--vc-text-muted)',
                    padding: '6px 4px',
                  }}
                >
                  <Icon size={15} color="#255399" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Progress only appears while creating or after completion */}
      {(compiling || (compiledPkg && compiledBlob)) && (
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {compiling && (
            <>
              <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>Preparing your offline study pack…</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {PROGRESS_STEPS.map((st, idx) => {
                  const done = stepIndex > idx
                  const active = stepIndex === idx
                  return (
                    <div
                      key={st.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 12px',
                        borderRadius: 10,
                        background: done ? 'var(--vc-emerald-tint)' : active ? 'var(--vc-orange-tint)' : 'transparent',
                        color: done ? 'var(--vc-emerald)' : active ? 'var(--vc-orange)' : 'var(--vc-text-muted)',
                        fontWeight: done || active ? 600 : 400,
                        fontSize: '0.88rem',
                      }}
                    >
                      <CheckCircle2 size={16} />
                      <span>{st.label}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {compiledPkg && compiledBlob && (
            <div
              style={{
                padding: 14,
                borderRadius: 14,
                background: 'var(--vc-emerald-tint)',
                border: '1.5px solid var(--vc-emerald)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong style={{ color: 'var(--vc-emerald)', fontSize: '1rem' }}>
                    ✓ Study pack ready!
                  </strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--vc-text-secondary)' }}>
                    {compiledPkg.manifest.chapter_title} •{' '}
                    <span className="tabular-nums">
                      {(compiledBlob.size / 1024).toFixed(0)} KB
                      {Object.keys(compiledMedia).length > 0 ? ` • ${Object.keys(compiledMedia).length} audio clips` : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Compact Before → After Summary Card */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--vc-surface)',
                  border: '1px solid rgba(4, 120, 87, 0.25)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--vc-text-muted)', fontWeight: 600 }}>PDF → Pack</div>
                  <div className="tabular-nums" style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                    {compiledPkg.validation_report.original_pdf_kb > 0
                      ? `${Math.round(compiledPkg.validation_report.original_pdf_kb)} → ${Math.round(compiledBlob.size / 1024)} KB`
                      : `${Math.round(compiledBlob.size / 1024)} KB`}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--vc-text-muted)', fontWeight: 600 }}>Reading Level</div>
                  <div className="tabular-nums" style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                    {compiledPkg.validation_report.avg_words_per_sentence_simplified} vs{' '}
                    {compiledPkg.validation_report.avg_words_per_sentence_exam_ready} w/s
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--vc-text-muted)', fontWeight: 600 }}>Math Checked</div>
                  <div className="tabular-nums" style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--vc-emerald)' }}>
                    {compiledPkg.validation_report.sympy_pass_rate}%
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {imported ? (
                  <button type="button" className="vc-btn vc-btn-primary" style={{ flex: '1 1 180px' }} onClick={onOpenLesson}>
                    Start Learning →
                  </button>
                ) : (
                  <button type="button" className="vc-btn vc-btn-primary" style={{ flex: '1 1 180px' }} onClick={handleImport}>
                    <FolderCheck size={16} />
                    Add to My Library
                  </button>
                )}
                <button type="button" className="vc-btn vc-btn-outline" onClick={handleDownload}>
                  <Download size={16} />
                  Save .zip to Share
                </button>
              </div>

              {Object.keys(responseHeaders).length > 0 && (
                <details className="vc-disclosure" style={{ background: 'var(--vc-surface)' }}>
                  <summary>Quality &amp; Verification Details</summary>
                  <div className="vc-disclosure-body" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {responseHeaders['X-VidyaCompile-Subject'] && (
                      <span className="vc-pill vc-pill-navy">{responseHeaders['X-VidyaCompile-Subject']}</span>
                    )}
                    {responseHeaders['X-SymPy-Pass-Rate'] && (
                      <span className="vc-pill vc-pill-emerald">Math verified: {responseHeaders['X-SymPy-Pass-Rate']}%</span>
                    )}
                    {responseHeaders['X-Term-Lock-Pass-Rate'] && (
                      <span className="vc-pill vc-pill-blue">Key terms locked: {responseHeaders['X-Term-Lock-Pass-Rate']}%</span>
                    )}
                    {responseHeaders['X-VidyaCompile-Retention'] && (
                      <span className="vc-pill vc-pill-muted">Source PDF deleted</span>
                    )}
                  </div>
                </details>
              )}
            </div>
          )}
        </section>
      )}

      {/* Quiet Teacher / Server Settings tucked at the bottom */}
      <details className="vc-disclosure">
        <summary>Teacher &amp; Server Settings</summary>
        <div className="vc-disclosure-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
            <label style={{ flex: '2 1 220px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
              Server URL
              <input
                type="url"
                className="vc-input"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://127.0.0.1:8000"
              />
            </label>
            <label style={{ flex: '1 1 160px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
              Access Token (optional)
              <input
                type="password"
                className="vc-input"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Leave blank"
              />
            </label>
            <button
              type="button"
              className="vc-btn vc-btn-outline vc-btn-sm"
              style={{ minHeight: 44 }}
              onClick={() => void checkHealth(apiUrl)}
            >
              <RefreshCw size={15} />
              Test
            </button>
          </div>
          <p style={{ fontSize: '0.76rem', color: 'var(--vc-text-muted)' }}>
            For teachers running a local pack builder: start <code>uvicorn compiler.api.main:app --port 8000</code> with a valid <code>.env</code> key. Uploaded files are deleted immediately after the pack is created.
          </p>
        </div>
      </details>
    </div>
  )
}
