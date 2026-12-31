import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Cpu,
  Download,
  FileAudio,
  FileUp,
  FolderCheck,
  Layers,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { buildBundleZipBlob, triggerDownload } from '../offline/unpacker'
import { LAWS_OF_MOTION_BUNDLE } from '../data/lawsOfMotionBundle'
import type { BundlePackage } from '../types/bundle'

interface CompileViewProps {
  onImportBundle: (pkg: BundlePackage, sizeKB: number) => void
  onOpenLesson: () => void
}

const PIPELINE_STEPS = [
  { id: 'extract', label: 'Extracting PDF structure & formulas', desc: 'Identifies chapters, definitions, and examples' },
  { id: 'explain', label: 'Generating Hindi explanations', desc: 'Keeps key English exam terms (Inertia, Net Force)' },
  { id: 'sympy', label: 'Formula Check', desc: 'Verifies numerical answers and units' },
  { id: 'svg', label: 'Free-Body Diagrams', desc: 'Creates lightweight diagrams with text descriptions' },
  { id: 'audio', label: 'Audio Narration & Captions', desc: 'Prepares synced Hindi-English transcript tracks' },
  { id: 'pack', label: 'Packaging study bundle', desc: 'Builds an offline bundle.zip ready for the player' },
]

export function CompileView({ onImportBundle, onOpenLesson }: CompileViewProps) {
  const pdfInputRef = useRef<HTMLInputElement | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)

  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [language, setLanguage] = useState('hi')
  const [learningMode, setLearningMode] = useState<'simplified' | 'exam_ready' | 'adaptive'>('adaptive')

  const [compiling, setCompiling] = useState(false)
  const [stepIndex, setStepIndex] = useState(-1)
  const [compiledPkg, setCompiledPkg] = useState<BundlePackage | null>(null)
  const [compiledBlob, setCompiledBlob] = useState<Blob | null>(null)
  const [imported, setImported] = useState(false)

  const startDemoCompile = () => {
    setCompiling(true)
    setCompiledPkg(null)
    setCompiledBlob(null)
    setImported(false)
    setStepIndex(0)

    let current = 0
    const timer = window.setInterval(async () => {
      current += 1
      if (current < PIPELINE_STEPS.length) {
        setStepIndex(current)
      } else {
        window.clearInterval(timer)
        const baseName = pdfFile?.name.replace(/\.pdf$/i, '') || 'Laws of Motion (Demo Compile)'
        const customPkg: BundlePackage = {
          ...LAWS_OF_MOTION_BUNDLE,
          manifest: {
            ...LAWS_OF_MOTION_BUNDLE.manifest,
            bundle_id: `demo-${Date.now()}`,
            chapter_title: `${baseName}`,
            language,
            created_at: new Date().toISOString(),
          },
        }
        const blob = await buildBundleZipBlob(customPkg)
        setCompiledPkg(customPkg)
        setCompiledBlob(blob)
        setStepIndex(PIPELINE_STEPS.length)
        setCompiling(false)
      }
    }, 520)
  }

  const handleDownload = () => {
    if (!compiledBlob || !compiledPkg) return
    const safeName = compiledPkg.manifest.bundle_id.replace(/[^a-z0-9-_]/gi, '_')
    triggerDownload(compiledBlob, `${safeName}.bundle.zip`)
  }

  const handleImport = () => {
    if (!compiledPkg || !compiledBlob) return
    onImportBundle(compiledPkg, Math.max(1, Math.round(compiledBlob.size / 1024)))
    setImported(true)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Create Your Study Bundle</h1>
          <p className="vc-page-sub">
            Convert an English Physics PDF into a lightweight offline study bundle.
          </p>
        </div>
      </div>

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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') pdfInputRef.current?.click()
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
                ? `${Math.round(pdfFile.size / 1024)} KB selected (kept local in browser)`
                : 'Or tap to browse PDF (e.g., NCERT Class 11 Physics Ch. 5)'}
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
              <FileAudio size={20} color="#F36E2B" />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                  {audioFile ? audioFile.name : 'Optional Lecture Audio (.mp3 / .wav)'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--vc-text-muted)' }}>
                  Adds synced captions & transcript alignment
                </div>
              </div>
            </div>
            <input
              ref={audioInputRef}
              type="file"
              accept=".mp3,.wav,audio/*"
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
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="hi">Hindi ("hi") — Devanagari + Locked English</option>
                <option value="hi-exam">Hindi + Extra Exam Terms (Demo)</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Learning Mode
              <select
                className="vc-select"
                value={learningMode}
                onChange={(e) => setLearningMode(e.target.value as 'simplified' | 'exam_ready' | 'adaptive')}
              >
                <option value="adaptive">Adaptive (Pre-Flight routed)</option>
                <option value="simplified">Simplified Hindi (~12–15 words/sent.)</option>
                <option value="exam_ready">Exam-Ready Board Format</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            className="vc-btn vc-btn-primary"
            style={{ width: '100%' }}
            disabled={compiling}
            onClick={startDemoCompile}
          >
            <Sparkles size={17} />
            {compiling ? 'Compiling Study Bundle…' : 'Compile Study Bundle'}
          </button>
        </section>

        {/* Compilation Progress & Capabilities */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>2. Compilation Progress</h2>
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
                    color={done ? '#059669' : active ? '#F36E2B' : '#94A3B8'}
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: 'var(--vc-emerald)' }}>✓ Study bundle ready</strong>
                  <span className="vc-pill tabular-nums">
                    {(compiledBlob.size / 1024).toFixed(1)} KB
                  </span>
                </div>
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

          {/* Generated Capabilities Grid */}
          <div className="vc-panel" style={{ padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 10 }}>
              Included in Study Bundle
            </div>
            <div className="vc-two-col" style={{ gap: 8 }}>
              {[
                { icon: Layers, title: 'Dual-Mode Lessons', sub: 'Simplified + Exam-Ready Hindi' },
                { icon: ShieldCheck, title: 'Formula Check', sub: 'Checked numerical steps' },
                { icon: Cpu, title: 'Free-Body Diagrams', sub: 'Crisp diagrams with descriptions' },
                { icon: Volume2, title: 'Audio & Transcripts', sub: 'Synced captions & glossary' },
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
