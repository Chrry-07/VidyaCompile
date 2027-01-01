import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  FileAudio,
  FileUp,
  FolderCheck,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { triggerDownload, unpackBundleZip } from '../offline/unpacker'
import type { BundlePackage, CaptionTrack } from '../types/bundle'

interface CompileViewProps {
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

const PIPELINE_STEPS = [
  { id: 'extract', label: 'PDF Extraction (PyMuPDF)', desc: 'Extracts text chunks & repairs hyphenation; refuses scanned PDFs' },
  { id: 'explain', label: 'Terminology-Locked GenAI', desc: 'Dual reading levels in Hindi, Hinglish, or English' },
  { id: 'sympy', label: 'SymPy Math Verification', desc: 'Independently checks numerical worked examples & quizzes' },
  { id: 'svg', label: 'Parametric Accessible SVGs', desc: 'Accurate diagrams for Physics topics + ARIA descriptions' },
  { id: 'audio', label: 'Neural TTS & WordBoundary Captions', desc: 'Language-matched MP3s + word-level timestamps' },
  { id: 'pack', label: 'Zero-Retention Zip Packager', desc: 'Deletes temp uploads before returning offline bundle.zip' },
]

export function CompileView({ onImportBundle, onOpenLesson }: CompileViewProps) {
  const pdfInputRef = useRef<HTMLInputElement | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)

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
  }, [])

  useEffect(() => {
    void checkHealth(apiUrl)
  }, [apiUrl, checkHealth])

  const startLiveCompile = async () => {
    if (!pdfFile) {
      setErrorMsg('Please select an English chapter PDF first.')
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
      setStepIndex((prev) => (prev < PIPELINE_STEPS.length - 2 ? prev + 1 : prev))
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
        let detail = `Compiler returned HTTP ${res.status}`
        try {
          const errJson = await res.json()
          if (errJson?.detail) detail = String(errJson.detail)
        } catch {
          // keep default detail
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
      setStepIndex(PIPELINE_STEPS.length)
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach the compiler API. Start uvicorn locally or load the verified sample bundle below.',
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
      if (!res.ok) throw new Error('Verified sample bundle could not be fetched.')
      const blob = await res.blob()
      const unpacked = await unpackBundleZip(blob)
      onImportBundle(unpacked.pkg, unpacked.sizeKB, unpacked.media, unpacked.captions)
      setCompiledPkg(unpacked.pkg)
      setCompiledBlob(blob)
      setCompiledMedia(unpacked.media)
      setCompiledCaptions(unpacked.captions)
      setImported(true)
      setStepIndex(PIPELINE_STEPS.length)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load sample bundle.')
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Compile New Chapter</h1>
          <p className="vc-page-sub">
            Connect to the FastAPI compiler to convert an English Physics PDF into a verified, offline Hindi <code>bundle.zip</code>.
          </p>
        </div>
        <span className={`vc-pill ${health.reachable ? 'vc-pill-emerald' : 'vc-pill-gold'}`}>
          {health.checking
            ? 'Checking compiler…'
            : health.reachable
              ? `Compiler Online${health.llmConfigured ? ' • LLM Ready' : ' • Key Missing'}`
              : 'Compiler Offline'}
        </span>
      </div>

      {/* Compiler Server Config Bar */}
      <section className="vc-panel" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
        <label style={{ flex: '2 1 240px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
          Compiler API URL
          <input
            type="url"
            className="vc-input"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            placeholder="http://127.0.0.1:8000"
          />
        </label>
        <label style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.8rem', fontWeight: 600 }}>
          Optional X-API-Token
          <input
            type="password"
            className="vc-input"
            value={apiToken}
            onChange={(e) => setApiToken(e.target.value)}
            placeholder="Leave empty if unset"
          />
        </label>
        <button
          type="button"
          className="vc-btn vc-btn-outline vc-btn-sm"
          style={{ minHeight: 42 }}
          onClick={() => void checkHealth(apiUrl)}
        >
          <RefreshCw size={15} />
          Check Status
        </button>
      </section>

      {!health.reachable && !health.checking && (
        <div
          className="vc-panel"
          style={{
            background: 'var(--vc-gold-tint)',
            borderColor: 'var(--vc-gold)',
            padding: 14,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ flex: '1 1 260px', fontSize: '0.86rem' }}>
            <strong>Local compiler backend not detected.</strong> Run{' '}
            <code>uvicorn compiler.api.main:app --port 8000</code> to compile live PDFs — or load the pre-compiled, SymPy-verified sample bundle with 24 real Hindi MP3 clips &amp; synced captions.
          </div>
          <button
            type="button"
            className="vc-btn vc-btn-navy vc-btn-sm"
            disabled={loadingSample}
            onClick={() => void handleLoadVerifiedSample()}
          >
            <Volume2 size={15} />
            {loadingSample ? 'Loading…' : 'Load Verified Hindi Audio Sample'}
          </button>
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
            gap: 10,
            alignItems: 'center',
          }}
        >
          <AlertCircle size={18} color="#C84B4B" style={{ flexShrink: 0 }} />
          <span style={{ color: 'var(--vc-rose)', fontWeight: 600, fontSize: '0.88rem' }}>{errorMsg}</span>
        </div>
      )}

      <div className="vc-two-col">
        {/* Upload & Configuration Card */}
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>1. Upload Source Content (BYOC)</h2>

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
            aria-label="Upload textbook PDF"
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
            <FileUp size={32} color="#3D6DB5" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
              {pdfFile ? pdfFile.name : 'Drag & drop textbook PDF here'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--vc-text-muted)', marginTop: 4 }}>
              {pdfFile
                ? `${Math.round(pdfFile.size / 1024)} KB selected • Zero-retention upload (deleted before response)`
                : 'Or tap to browse PDF (Physics, Math, Biology, Chemistry, History, CS, Economics, or any subject)'}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              padding: 12,
              borderRadius: 14,
              background: 'var(--vc-surface-soft)',
              border: '1.5px solid var(--vc-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileAudio size={20} color="#C2410C" />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                  {audioFile ? audioFile.name : 'Optional Lecture Audio (.mp3 / .wav / .m4a)'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--vc-text-muted)' }}>
                  Transcribed at compile time via Whisper Large v3 Turbo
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
              {audioFile ? 'Change Audio' : 'Attach Audio'}
            </button>
          </div>

          <div className="vc-two-col" style={{ gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Target Language
              <select
                className="vc-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'hi' | 'hi-en' | 'en')}
                aria-label="Target lesson language"
              >
                <option value="hi">Hindi (हिन्दी — Devanagari + Locked English)</option>
                <option value="hi-en">Hinglish (Roman Hindi + English)</option>
                <option value="en">English (Plain + Exam-Ready)</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Subject (Any Subject)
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
              Custom Subject Name
              <input
                type="text"
                className="vc-input"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                placeholder="e.g., Accountancy, Psychology, Law, Data Structures..."
              />
            </label>
          )}

          <div className="vc-two-col" style={{ gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Class / Level
              <input
                type="text"
                className="vc-input"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="e.g., Class 10, Class 11, B.Tech, General"
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Max Topics (1–6)
              <input
                type="number"
                min={1}
                max={6}
                className="vc-input tabular-nums"
                value={maxTopics}
                onChange={(e) => setMaxTopics(Math.max(1, Math.min(6, Number(e.target.value) || 3)))}
              />
            </label>
          </div>

          <div className="vc-two-col" style={{ gap: 12, alignItems: 'center' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Specific Sections (optional)
              <input
                type="text"
                className="vc-input"
                value={sections}
                onChange={(e) => setSections(e.target.value)}
                placeholder="e.g. 4.4,4.5"
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.86rem', fontWeight: 600, paddingTop: 18 }}>
              <input
                type="checkbox"
                checked={includeAudio}
                onChange={(e) => setIncludeAudio(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: '#C2410C' }}
              />
              Generate MP3 + Word Captions
            </label>
          </div>

          <button
            type="button"
            className="vc-btn vc-btn-primary"
            style={{ width: '100%' }}
            disabled={compiling || !pdfFile || !health.reachable}
            onClick={() => void startLiveCompile()}
          >
            <Sparkles size={17} />
            {compiling ? 'Compiling via FastAPI…' : 'Compile Live Study Bundle'}
          </button>
        </section>

        {/* Compilation Progress & Capabilities */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>2. Compilation Pipeline</h2>
            {PIPELINE_STEPS.map((st, idx) => {
              const done = stepIndex > idx
              const active = compiling && stepIndex === idx
              return (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: `1.5px solid ${done ? 'var(--vc-emerald)' : active ? 'var(--vc-orange)' : 'var(--vc-border)'}`,
                    background: done ? 'var(--vc-emerald-tint)' : active ? 'var(--vc-orange-tint)' : 'var(--vc-surface-soft)',
                  }}
                >
                  <CheckCircle2
                    size={17}
                    color={done ? '#047857' : active ? '#C2410C' : '#64748B'}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{st.label}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--vc-text-muted)' }}>{st.desc}</div>
                  </div>
                </div>
              )
            })}

            {compiledPkg && compiledBlob && (
              <div
                style={{
                  marginTop: 6,
                  padding: 14,
                  borderRadius: 14,
                  background: 'var(--vc-emerald-tint)',
                  border: '1.5px solid var(--vc-emerald)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <strong style={{ color: 'var(--vc-emerald)' }}>✓ Verified bundle ready</strong>
                  <span className="vc-pill tabular-nums">
                    {(compiledBlob.size / 1024).toFixed(1)} KB • {Object.keys(compiledMedia).length} MP3s
                  </span>
                </div>

                {Object.keys(responseHeaders).length > 0 && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--vc-text-secondary)', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {responseHeaders['X-VidyaCompile-Subject'] && (
                      <span className="vc-pill vc-pill-navy">{responseHeaders['X-VidyaCompile-Subject']}</span>
                    )}
                    {responseHeaders['X-VidyaCompile-Language'] && (
                      <span className="vc-pill vc-pill-blue">lang: {responseHeaders['X-VidyaCompile-Language']}</span>
                    )}
                    {responseHeaders['X-SymPy-Pass-Rate'] && (
                      <span className="vc-pill vc-pill-emerald">SymPy: {responseHeaders['X-SymPy-Pass-Rate']}%</span>
                    )}
                    {responseHeaders['X-Term-Lock-Pass-Rate'] && (
                      <span className="vc-pill vc-pill-blue">Term-Lock: {responseHeaders['X-Term-Lock-Pass-Rate']}%</span>
                    )}
                    {responseHeaders['X-VidyaCompile-Retention'] && (
                      <span className="vc-pill vc-pill-muted">{responseHeaders['X-VidyaCompile-Retention']}</span>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button type="button" className="vc-btn vc-btn-navy vc-btn-sm" onClick={handleDownload}>
                    <Download size={15} />
                    Download bundle.zip
                  </button>
                  <button
                    type="button"
                    className={`vc-btn vc-btn-sm ${imported ? 'vc-btn-emerald' : 'vc-btn-primary'}`}
                    onClick={handleImport}
                    disabled={imported}
                  >
                    <FolderCheck size={15} />
                    {imported ? 'Imported to Library' : 'Import into My Study Bundles'}
                  </button>
                  {imported && (
                    <button type="button" className="vc-btn vc-btn-outline vc-btn-sm" onClick={onOpenLesson}>
                      Open Player →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="vc-panel" style={{ padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 10 }}>
              Included in Study Bundle
            </div>
            <div className="vc-two-col" style={{ gap: 8 }}>
              {[
                { icon: Layers, title: 'Dual-Mode Lessons', sub: 'Simplified + Exam-Ready Hindi' },
                { icon: ShieldCheck, title: 'SymPy Verification', sub: 'Deterministic math checks' },
                { icon: Cpu, title: 'Parametric SVGs', sub: 'Accurate FBDs + ARIA desc' },
                { icon: Volume2, title: 'Real MP3 & Captions', sub: 'Zero runtime cloud cost' },
              ].map((cap) => {
                const Icon = cap.icon
                return (
                  <div
                    key={cap.title}
                    style={{
                      padding: 10,
                      borderRadius: 12,
                      background: 'var(--vc-surface-soft)',
                      border: '1px solid var(--vc-border)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <Icon size={17} color="#3D6DB5" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{cap.title}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--vc-text-muted)' }}>{cap.sub}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
