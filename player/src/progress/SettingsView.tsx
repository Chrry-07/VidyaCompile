import { useState } from 'react'
import { HardDrive, Moon, RefreshCw, ShieldCheck, Sun, Trash2, WifiOff } from 'lucide-react'
import { formatMB, type StorageInfo } from '../offline/storage'
import type { AccessibilitySettings, BundleManifest } from '../types/bundle'

interface SettingsViewProps {
  manifest: BundleManifest
  storage: StorageInfo
  isOffline: boolean
  settings: AccessibilitySettings
  onToggleDark: () => void
  onClearData: () => void
  onRefreshStorage: () => void
}

export function SettingsView({
  manifest,
  storage,
  isOffline,
  settings,
  onToggleDark,
  onClearData,
  onRefreshStorage,
}: SettingsViewProps) {
  const [cleared, setCleared] = useState(false)
  const [cacheResetting, setCacheResetting] = useState(false)

  const handleResetAppCache = async () => {
    setCacheResetting(true)
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations()
        await Promise.all(regs.map((r) => r.unregister()))
      }
      if ('caches' in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map((k) => caches.delete(k)))
      }
    } finally {
      window.location.reload()
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 820 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Settings</h1>
          <p className="vc-page-sub">
            Manage phone storage, reading theme, and saved study packs.
          </p>
        </div>
      </div>

      <div className="vc-two-col">
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HardDrive size={19} color="#255399" />
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>Saved on This Phone</h2>
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
            {formatMB(storage.usageMB)} <span style={{ fontSize: '0.88rem', color: 'var(--vc-text-muted)', fontWeight: 500 }}>used</span>
          </div>
          <div className="vc-progress-track">
            <div className="vc-progress-fill emerald" style={{ width: `${Math.max(4, storage.percent || 4)}%` }} />
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--vc-text-secondary)' }}>
            Status: <strong>{isOffline ? 'Airplane Mode' : 'Ready Offline'}</strong> • Lessons, fonts, and formulas work without internet.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="vc-btn vc-btn-outline vc-btn-sm" onClick={onRefreshStorage}>
              Refresh Estimate
            </button>
            <button
              type="button"
              className="vc-btn vc-btn-outline vc-btn-sm"
              onClick={() => void handleResetAppCache()}
              disabled={cacheResetting}
            >
              <RefreshCw size={14} /> {cacheResetting ? 'Clearing Cache…' : 'Clear App Cache & Reload'}
            </button>
            <button
              type="button"
              className="vc-btn vc-btn-outline vc-btn-sm"
              onClick={() => {
                onClearData()
                setCleared(true)
              }}
            >
              <Trash2 size={14} /> Reset Local Progress
            </button>
          </div>
          {cleared && (
            <div style={{ fontSize: '0.82rem', color: 'var(--vc-emerald)', fontWeight: 600 }}>
              ✓ Saved progress, queued doubts & imported study packs cleared.
            </div>
          )}
        </section>

        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {settings.highContrastDark ? <Sun size={19} color="#E7B053" /> : <Moon size={19} color="#272C42" />}
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>Reading Theme</h2>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
            Switch between <strong>Warm Paper</strong> for bright daylight reading and <strong>Dark Contrast</strong> for low-light study.
          </p>
          <button
            type="button"
            className={`vc-btn ${settings.highContrastDark ? 'vc-btn-gold' : 'vc-btn-navy'}`}
            onClick={onToggleDark}
          >
            {settings.highContrastDark ? <Sun size={16} /> : <Moon size={16} />}
            {settings.highContrastDark ? 'Switch to Warm Paper' : 'Switch to Dark Contrast'}
          </button>

          <div
            style={{
              marginTop: 4,
              padding: 12,
              borderRadius: 12,
              background: 'var(--vc-emerald-tint)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.82rem',
            }}
          >
            <WifiOff size={16} color="#047857" />
            <span>No internet needed once your study pack is saved.</span>
          </div>
        </section>
      </div>

      <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={19} color="#047857" />
          <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>Privacy & Study Content</h2>
        </div>
        <p style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
          All your progress, flashcards, and saved doubts stay privately on this device. No account or login is required.
        </p>
        <details className="vc-disclosure">
          <summary>Technical & Attribution Details</summary>
          <div className="vc-disclosure-body" style={{ fontSize: '0.8rem', color: 'var(--vc-text-muted)' }}>
            <p>{manifest.byoc_notice}</p>
            <p>
              Bundle Format: <strong>v{manifest.schema_version}</strong> • Language: <strong>{manifest.language}</strong> • Source: {manifest.source_attribution}
            </p>
            <p>
              Supports live FastAPI compiler packs (zero-retention uploads) and standalone offline <code>bundle.zip</code> imports.
            </p>
          </div>
        </details>
      </section>
    </div>
  )
}
