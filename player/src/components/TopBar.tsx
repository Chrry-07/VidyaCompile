import { useEffect, useState } from 'react'
import { Bell, HardDrive, Menu, Moon, Search, Sun, Wifi, WifiOff, X } from 'lucide-react'
import { formatMB, type StorageInfo } from '../offline/storage'
import type { NavRoute } from '../types/bundle'

const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'VidyaCompile',
  bundles: 'Study Bundles',
  compile: 'Compile PDF',
  progress: 'Progress',
  doubts: 'Doubt Bank',
  glossary: 'Glossary',
  accessibility: 'Accessibility',
  settings: 'Settings',
  lesson: 'Lesson Player',
  diagnostic: 'Pre-Flight Check',
  mastery: 'Concept Check',
}

interface TopBarProps {
  activeRoute: NavRoute
  searchQuery: string
  onSearchChange: (q: string) => void
  onSearchSubmit: () => void
  isOffline: boolean
  simulatedOffline: boolean
  onToggleOfflineSim: () => void
  storage: StorageInfo
  highContrastDark: boolean
  onToggleDark: () => void
  onOpenMobileMenu: () => void
  onNavigate: (route: NavRoute) => void
  dueRevisionCount: number
  queuedDoubtsCount: number
}

export function TopBar({
  activeRoute,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  isOffline,
  simulatedOffline,
  onToggleOfflineSim,
  storage,
  highContrastDark,
  onToggleDark,
  onOpenMobileMenu,
  onNavigate,
  dueRevisionCount,
  queuedDoubtsCount,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  useEffect(() => {
    if (!notifOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [notifOpen])

  return (
    <header className={`vc-topbar ${mobileSearchOpen ? 'is-search-open' : ''}`}>
      <div className="vc-topbar-left" style={{ minWidth: 0, flex: '0 1 auto' }}>
        <button
          type="button"
          className="vc-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="vc-greeting">Welcome back</div>
        <div className="vc-mobile-title">{ROUTE_TITLES[activeRoute]}</div>
      </div>

      <form
        className="vc-search-wrap"
        onSubmit={(e) => {
          e.preventDefault()
          setMobileSearchOpen(false)
          onSearchSubmit()
        }}
        role="search"
      >
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search terms or doubts..."
          aria-label="Search glossary terms and doubts"
        />
        <button type="submit" className="vc-search-btn" aria-label="Search">
          <Search size={15} />
        </button>
      </form>

      <div className="vc-topbar-right">
        <button
          type="button"
          className="vc-icon-btn vc-mobile-search-btn"
          onClick={() => setMobileSearchOpen((v) => !v)}
          aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
          aria-expanded={mobileSearchOpen}
        >
          {mobileSearchOpen ? <X size={18} /> : <Search size={18} />}
        </button>
        <button
          type="button"
          className={`vc-pill vc-offline-toggle vc-hide-xs ${isOffline ? 'is-offline' : 'vc-pill-muted'}`}
          onClick={onToggleOfflineSim}
          aria-pressed={simulatedOffline}
          title={
            simulatedOffline
              ? 'Simulated Airplane Mode is ON — click to return online'
              : 'Click to simulate Airplane Mode (100% offline demo)'
          }
        >
          {isOffline ? <WifiOff size={13} /> : <Wifi size={13} />}
          <span>{isOffline ? 'Airplane Mode' : 'Offline Ready'}</span>
        </button>

        <span className="vc-pill tabular-nums vc-hide-xs" title="Estimated browser offline storage">
          <HardDrive size={13} />
          {formatMB(storage.usageMB)}
        </span>

        <button
          type="button"
          className="vc-icon-btn"
          onClick={onToggleDark}
          aria-label={highContrastDark ? 'Switch to light warm theme' : 'Switch to high-contrast dark mode'}
          title={highContrastDark ? 'Light Cream Mode' : 'High-Contrast Dark Mode'}
        >
          {highContrastDark ? <Sun size={16} color="#E7B053" /> : <Moon size={16} />}
        </button>

        <div className="vc-notif-wrap">
          <button
            type="button"
            className="vc-icon-btn"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            style={{ position: 'relative' }}
          >
            <Bell size={16} />
            {(dueRevisionCount > 0 || queuedDoubtsCount > 0) && (
                <span
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 9,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#C2410C',
                }}
              />
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="vc-notif-backdrop"
                aria-hidden="true"
                onClick={() => setNotifOpen(false)}
              />
              <div className="vc-notif-popover" role="region" aria-label="Study alerts">
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>
                  Study Alerts
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className="vc-btn vc-btn-outline vc-btn-sm"
                    style={{ justifyContent: 'space-between', width: '100%' }}
                    onClick={() => {
                      setNotifOpen(false)
                      onNavigate('progress')
                    }}
                  >
                    <span>Flashcards due</span>
                    <span className="vc-pill vc-pill-muted tabular-nums">{dueRevisionCount}</span>
                  </button>
                  <button
                    type="button"
                    className="vc-btn vc-btn-outline vc-btn-sm"
                    style={{ justifyContent: 'space-between', width: '100%' }}
                    onClick={() => {
                      setNotifOpen(false)
                      onNavigate('doubts')
                    }}
                  >
                    <span>Saved doubts</span>
                    <span className={`vc-pill tabular-nums ${queuedDoubtsCount > 0 ? 'vc-pill-orange' : 'vc-pill-muted'}`}>
                      {queuedDoubtsCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="vc-btn vc-btn-primary vc-btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => {
                      setNotifOpen(false)
                      onNavigate('mastery')
                    }}
                  >
                    Open Concept Check
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
