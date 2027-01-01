import { useState } from 'react'
import { HardDrive, Moon, ShieldCheck, Sun, Trash2, WifiOff } from 'lucide-react'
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 820 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Settings</h1>
          <p className="vc-page-sub">
            Offline storage, PWA cache diagnostics, BYOC notice, and display preferences.
          </p>
        </div>
      </div>

      <div className="vc-two-col">
        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HardDrive size={19} color="#3D6DB5" />
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>Offline Storage</h2>
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
            {formatMB(storage.usageMB)} <span style={{ fontSize: '0.88rem', color: 'var(--vc-text-muted)', fontWeight: 500 }}>used</span>
          </div>
          <div className="vc-progress-track">
            <div className="vc-progress-fill emerald" style={{ width: `${Math.max(4, storage.percent || 4)}%` }} />
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--vc-text-secondary)' }}>
            Network state: <strong>{isOffline ? 'Offline' : 'Online'}</strong> • Fonts and math assets are stored locally on this device.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="vc-btn vc-btn-outline vc-btn-sm" onClick={onRefreshStorage}>
              Refresh Estimate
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
              ✓ Local IndexedDB progress, queued doubts & imported bundles cleared.
            </div>
          )}
        </section>

        <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {settings.highContrastDark ? <Sun size={19} color="#E7B053" /> : <Moon size={19} color="#272C42" />}
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>Display Theme</h2>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
            Switch between the warm cream editorial canvas (<code>#F9F6F0</code>) and high-contrast dark mode (<code>#0B1120</code>).
          </p>
          <button
            type="button"
            className={`vc-btn ${settings.highContrastDark ? 'vc-btn-gold' : 'vc-btn-navy'}`}
            onClick={onToggleDark}
          >
            {settings.highContrastDark ? <Sun size={16} /> : <Moon size={16} />}
            {settings.highContrastDark ? 'Switch to Light Warm Cream' : 'Enable High-Contrast Dark Mode'}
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
            <WifiOff size={16} color="#059669" />
            <span>Zero Google Fonts CDN calls • 100% Airplane Mode safe.</span>
          </div>
        </section>
      </div>

      <section className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={19} color="#059669" />
          <h2 style={{ fontSize: '1.06rem', fontWeight: 700 }}>BYOC & Schema Attribution</h2>
        </div>
        <p style={{ fontSize: '0.86rem', color: 'var(--vc-text-secondary)' }}>
          {manifest.byoc_notice}
        </p>
        <p style={{ fontSize: '0.82rem', color: 'var(--vc-text-muted)' }}>
          Active Schema: <strong>v{manifest.schema_version}</strong> • Language: <strong>{manifest.language}</strong> • Source: {manifest.source_attribution}
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--vc-text-muted)', marginTop: 4 }}>
          Supports live FastAPI compiler bundles (zero-retention uploads) and standalone offline <code>bundle.zip</code> imports.
        </p>
      </section>
    </div>
  )
}
