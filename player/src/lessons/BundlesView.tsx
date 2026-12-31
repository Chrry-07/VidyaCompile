import { useRef, useState } from 'react'
import { CheckCircle2, FileArchive, FolderPlus, Play, ShieldCheck, Trash2 } from 'lucide-react'
import { formatKB } from '../offline/storage'
import { unpackBundleZip } from '../offline/unpacker'
import type { BundlePackage } from '../types/bundle'

interface StoredBundleItem {
  bundle_id: string
  addedAt: string
  sizeKB: number
  pkg: BundlePackage
  isBuiltIn?: boolean
}

interface BundlesViewProps {
  bundles: StoredBundleItem[]
  activeBundleId: string
  onSelectBundle: (bundleId: string) => void
  onImportBundle: (pkg: BundlePackage, sizeKB: number) => void
  onDeleteBundle: (bundleId: string) => void
  onStartCompile: () => void
}

export function BundlesView({
  bundles,
  activeBundleId,
  onSelectBundle,
  onImportBundle,
  onDeleteBundle,
  onStartCompile,
}: BundlesViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleZipChange = async (file?: File) => {
    if (!file) return
    setErrorMsg(null)
    setStatusMsg(null)
    try {
      const unpacked = await unpackBundleZip(file)
      onImportBundle(unpacked.pkg, unpacked.sizeKB)
      setStatusMsg(
        `Imported "${unpacked.pkg.manifest.chapter_title}" (${formatKB(unpacked.sizeKB)}, ${unpacked.audioFiles.length} audio assets).`,
      )
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not unpack bundle.zip. Ensure manifest.json and lessons.json exist.',
      )
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">My Study Bundles</h1>
          <p className="vc-page-sub">
            Saved study bundles available offline on this device.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <input
            ref={fileRef}
            type="file"
            accept=".zip,application/zip"
            style={{ display: 'none' }}
            onChange={(e) => void handleZipChange(e.target.files?.[0])}
          />
          <button type="button" className="vc-btn vc-btn-navy" onClick={() => fileRef.current?.click()}>
            <FileArchive size={16} />
            Import bundle.zip
          </button>
          <button type="button" className="vc-btn vc-btn-primary" onClick={onStartCompile}>
            <FolderPlus size={16} />
            Compile New Chapter
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="vc-panel" style={{ background: 'var(--vc-emerald-tint)', borderColor: 'var(--vc-emerald)', padding: 14 }}>
          <strong style={{ color: 'var(--vc-emerald)' }}>✓ {statusMsg}</strong>
        </div>
      )}
      {errorMsg && (
        <div className="vc-panel" style={{ background: 'var(--vc-rose-tint)', borderColor: 'var(--vc-rose)', padding: 14 }}>
          <strong style={{ color: 'var(--vc-rose)' }}>{errorMsg}</strong>
        </div>
      )}

      <div className="vc-two-col">
        {bundles.map((item) => {
          const isActive = item.bundle_id === activeBundleId
          const vr = item.pkg.validation_report
          return (
            <article
              key={item.bundle_id}
              className="vc-panel"
              style={{
                borderColor: isActive ? 'var(--vc-orange)' : 'var(--vc-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                    <span className="vc-pill vc-pill-muted">
                      <CheckCircle2 size={12} /> Offline Ready
                    </span>
                    <span className="vc-pill vc-pill-blue">
                      lang: {item.pkg.manifest.language}
                    </span>
                    {isActive && <span className="vc-pill vc-pill-orange">Active</span>}
                  </div>
                  <h2 style={{ fontSize: '1.16rem', fontWeight: 700 }}>
                    {item.pkg.manifest.chapter_title}
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: 'var(--vc-text-secondary)', marginTop: 3 }}>
                    {item.pkg.manifest.subject} • {item.pkg.lessons.topics.length} topics • {item.pkg.manifest.glossary.length} glossary terms
                  </p>
                </div>
                <span className="vc-pill tabular-nums">{formatKB(item.sizeKB)}</span>
              </div>

              {/* Validation Report Metrics */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 8,
                  background: 'var(--vc-surface-soft)',
                  padding: 12,
                  borderRadius: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--vc-text-muted)' }}>Formula Check</div>
                  <div className="tabular-nums" style={{ fontWeight: 700, color: 'var(--vc-emerald)' }}>
                    {vr.sympy_pass_rate}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--vc-text-muted)' }}>Term Lock</div>
                  <div className="tabular-nums" style={{ fontWeight: 700, color: 'var(--vc-blue)' }}>
                    {vr.term_lock_pass_rate}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--vc-text-muted)' }}>Words/Sent.</div>
                  <div className="tabular-nums" style={{ fontWeight: 700 }}>
                    {vr.avg_words_per_sentence_simplified}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: 'var(--vc-text-muted)' }}>
                <ShieldCheck size={14} color="#059669" />
                <span>BYOC Notice: original explanations only, zero raw copyrighted PDF pages.</span>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <button
                  type="button"
                  className="vc-btn vc-btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => onSelectBundle(item.bundle_id)}
                >
                  <Play size={15} />
                  Open Lesson Player
                </button>
                {!item.isBuiltIn && (
                  <button
                    type="button"
                    className="vc-icon-btn"
                    onClick={() => onDeleteBundle(item.bundle_id)}
                    aria-label={`Remove ${item.pkg.manifest.chapter_title}`}
                  >
                    <Trash2 size={16} color="#C84B4B" />
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
