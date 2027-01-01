import {
  Accessibility,
  BookMarked,
  BookOpen,
  FolderKanban,
  HelpCircle,
  Home,
  Settings,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { BrandMark } from './BrandMark'
import { formatMB, type StorageInfo } from '../offline/storage'
import type { NavRoute } from '../types/bundle'

interface SidebarProps {
  activeRoute: NavRoute
  onNavigate: (route: NavRoute) => void
  isOffline: boolean
  storage: StorageInfo
  queuedDoubtsCount: number
  mobileOpen: boolean
  onCloseMobile: () => void
}

const PRIMARY_ITEMS: Array<{ id: NavRoute; label: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'bundles', label: 'My Study Bundles', icon: FolderKanban },
  { id: 'compile', label: 'Compile New Chapter', icon: UploadCloud },
  { id: 'progress', label: 'Learning Progress', icon: TrendingUp },
  { id: 'doubts', label: 'Doubt Bank', icon: HelpCircle },
  { id: 'glossary', label: 'Glossary', icon: BookMarked },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const QUICK_ITEMS: Array<{ id: NavRoute; label: string; icon: typeof Home }> = [
  { id: 'lesson', label: 'Lesson Player', icon: BookOpen },
  { id: 'diagnostic', label: 'Pre-Flight Check', icon: Sparkles },
  { id: 'mastery', label: 'Concept Check', icon: Sparkles },
]

export function Sidebar({
  activeRoute,
  onNavigate,
  isOffline,
  storage,
  queuedDoubtsCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (route: NavRoute) => {
    onNavigate(route)
    onCloseMobile()
  }

  const content = (
    <>
      <div className="vc-sidebar-brand">
        <BrandMark size={34} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="vc-brand-title">VidyaCompile</div>
          <div className="vc-brand-sub">Offline Learning</div>
        </div>
        {mobileOpen && (
          <button
            type="button"
            className="vc-icon-btn"
            style={{ width: 32, height: 32, background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <nav className="vc-nav-list" aria-label="Main navigation">
        {PRIMARY_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeRoute === item.id
          return (
            <button
              key={item.id}
              type="button"
              className="vc-nav-item"
              data-active={active}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleSelect(item.id)}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
              {item.id === 'doubts' && queuedDoubtsCount > 0 && (
                <span
                  className="tabular-nums"
                  style={{
                    background: '#F36E2B',
                    color: '#fff',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    borderRadius: 999,
                    padding: '1px 7px',
                  }}
                >
                  {queuedDoubtsCount}
                </span>
              )}
            </button>
          )
        })}

        <div className="vc-sidebar-section-label">Active Study</div>
        {QUICK_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeRoute === item.id
          return (
            <button
              key={item.id}
              type="button"
              className="vc-nav-item"
              data-active={active}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleSelect(item.id)}
            >
              <Icon size={16} strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="vc-sidebar-status" aria-live="polite">
        <div className="vc-status-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
            <span className={`vc-offline-dot ${isOffline ? 'is-offline' : ''}`} />
            {isOffline ? 'Airplane Mode' : 'Offline Ready'}
          </span>
          {isOffline ? <WifiOff size={14} color="#E7B053" /> : <Wifi size={14} color="#34D399" />}
        </div>
        <div className="vc-status-row tabular-nums" style={{ color: '#CBD5E1' }}>
          <span>Device Storage</span>
          <strong style={{ color: '#FFFFFF' }}>{formatMB(storage.usageMB)}</strong>
        </div>
        <div className="vc-progress-track" style={{ background: 'rgba(255,255,255,0.14)', height: 6 }}>
          <div
            className="vc-progress-fill emerald"
            style={{ width: `${Math.max(4, Math.min(100, storage.percent || 4))}%` }}
          />
        </div>
      </div>
    </>
  )

  return (
    <>
      <aside className="vc-sidebar" aria-label="Sidebar navigation">
        {content}
      </aside>

      {mobileOpen && (
        <div
          className="vc-mobile-drawer-backdrop"
          onClick={onCloseMobile}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile menu"
        >
          <div className="vc-mobile-drawer" onClick={(e) => e.stopPropagation()}>
            {content}
          </div>
        </div>
      )}

      <nav className="vc-bottom-nav" aria-label="Quick mobile navigation">
        {[
          { id: 'dashboard' as NavRoute, label: 'Home', icon: Home },
          { id: 'lesson' as NavRoute, label: 'Learn', icon: BookOpen },
          { id: 'mastery' as NavRoute, label: 'Quiz', icon: Sparkles },
          { id: 'doubts' as NavRoute, label: 'Doubts', icon: HelpCircle },
          { id: 'glossary' as NavRoute, label: 'Terms', icon: BookMarked },
        ].map((item) => {
          const Icon = item.icon
          const active = activeRoute === item.id
          return (
            <button
              key={item.id}
              type="button"
              className="vc-bottom-nav-btn"
              data-active={active}
              onClick={() => handleSelect(item.id)}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 2} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>
    </>
  )
}
