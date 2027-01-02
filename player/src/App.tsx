import { useCallback, useEffect, useMemo, useState } from 'react'
import { GlossaryDrawer } from './components/GlossaryDrawer'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { LAWS_OF_MOTION_BUNDLE } from './data/lawsOfMotionBundle'
import { BundlesView } from './lessons/BundlesView'
import { CompileView } from './lessons/CompileView'
import { DashboardView } from './lessons/DashboardView'
import { DiagnosticView } from './lessons/DiagnosticView'
import { LessonPlayerView } from './lessons/LessonPlayerView'
import {
  clearAllOfflineData,
  deleteBundle,
  deleteQueuedDoubt,
  listBundles,
  listLeitnerStates,
  listQueuedDoubts,
  loadProgress,
  loadSettings,
  saveBundle,
  saveLeitnerState,
  saveProgress,
  saveQueuedDoubt,
  saveSettings,
} from './offline/db'
import { getStorageEstimate, type StorageInfo } from './offline/storage'
import { AccessibilityView } from './progress/AccessibilityView'
import { GlossaryView } from './progress/GlossaryView'
import { ProgressRevisionView } from './progress/ProgressRevisionView'
import { SettingsView } from './progress/SettingsView'
import { DoubtBankView } from './quizzes/DoubtBankView'
import { MasteryEngineView } from './quizzes/MasteryEngineView'
import {
  DEFAULT_ACCESSIBILITY_SETTINGS,
  DEFAULT_PROGRESS,
  type AccessibilitySettings,
  type BundlePackage,
  type CaptionTrack,
  type GlossaryItem,
  type LearningMode,
  type LeitnerCardState,
  type NavRoute,
  type QueuedDoubt,
  type UserProgress,
} from './types/bundle'

interface StoredBundleItem {
  bundle_id: string
  addedAt: string
  sizeKB: number
  audioCount?: number
  pkg: BundlePackage
  isBuiltIn?: boolean
}

function touchStreak(prev: UserProgress): { streakDays: number; lastActiveDate: string } {
  const today = new Date().toISOString().slice(0, 10)
  if (prev.lastActiveDate === today) {
    return { streakDays: Math.max(1, prev.streakDays), lastActiveDate: today }
  }
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const streakDays = prev.lastActiveDate === yesterday ? prev.streakDays + 1 : 1
  return { streakDays, lastActiveDate: today }
}

export function App() {
  const [route, setRoute] = useState<NavRoute>(() => {
    if (typeof window === 'undefined') return 'dashboard'
    const view = new URLSearchParams(window.location.search).get('view')
    if (view === 'lesson' || view === 'mastery' || view === 'doubts') return view
    return 'dashboard'
  })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )
  const [simulatedOffline, setSimulatedOffline] = useState(false)
  const effectiveOffline = isOffline || simulatedOffline
  const [storage, setStorage] = useState<StorageInfo>({
    usageMB: 0.6,
    quotaMB: 500,
    percent: 0.12,
    supported: false,
  })

  // Bundles State (built-in Laws of Motion + any imported IndexedDB bundles)
  const [importedBundles, setImportedBundles] = useState<StoredBundleItem[]>([])
  const [activeBundleId, setActiveBundleId] = useState<string>(
    LAWS_OF_MOTION_BUNDLE.manifest.bundle_id,
  )
  const [activeTopicId, setActiveTopicId] = useState<string>(
    LAWS_OF_MOTION_BUNDLE.lessons.topics[0]?.topic_id ?? '',
  )
  const [learningMode, setLearningMode] = useState<LearningMode>('simplified')

  // Persistent User State
  const [progress, setProgress] = useState<UserProgress>(DEFAULT_PROGRESS)
  const [settings, setSettings] = useState<AccessibilitySettings>(
    DEFAULT_ACCESSIBILITY_SETTINGS,
  )
  const [queuedDoubts, setQueuedDoubts] = useState<QueuedDoubt[]>([])
  const [leitnerMap, setLeitnerMap] = useState<Record<string, LeitnerCardState>>({})

  // Global Search & Glossary Drawer
  const [globalSearch, setGlobalSearch] = useState('')
  const [glossarySeedQuery, setGlossarySeedQuery] = useState('')
  const [doubtSeedQuery, setDoubtSeedQuery] = useState('')
  const [drawerTerm, setDrawerTerm] = useState<GlossaryItem | null>(null)

  // Reading Ruler position
  const [rulerY, setRulerY] = useState(260)

  const refreshStorage = useCallback(async () => {
    const info = await getStorageEstimate()
    setStorage(info)
  }, [])

  // Hydrate offline IndexedDB data on mount
  useEffect(() => {
    let mounted = true
    async function hydrate() {
      const [savedBundles, savedProg, savedSet, savedDoubts, savedLeitner, est] =
        await Promise.all([
          listBundles(),
          loadProgress(),
          loadSettings(),
          listQueuedDoubts(),
          listLeitnerStates(),
          getStorageEstimate(),
        ])
      if (!mounted) return
      setImportedBundles(savedBundles)
      setProgress(savedProg)
      setSettings(savedSet)
      setQueuedDoubts(savedDoubts)
      setActiveTopicId(
        savedProg.lastTopicId || LAWS_OF_MOTION_BUNDLE.lessons.topics[0]?.topic_id || '',
      )
      setStorage(est)
      const map: Record<string, LeitnerCardState> = {}
      savedLeitner.forEach((l) => {
        map[l.cardId] = l
      })
      setLeitnerMap(map)
    }
    void hydrate()
    return () => {
      mounted = false
    }
  }, [])

  // Online / Offline listeners
  useEffect(() => {
    const goOnline = () => setIsOffline(false)
    const goOffline = () => setIsOffline(true)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  // Apply Accessibility, Theme Tokens & Dynamic PWA theme-color onto <html>
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', settings.highContrastDark ? 'dark' : 'light')
    root.setAttribute('data-dyslexia', settings.dyslexiaLatinFont ? 'true' : 'false')
    root.style.setProperty('--vc-font-scale', String(settings.fontSizeScale))
    root.style.setProperty('--vc-line-height', String(settings.lineHeight))
    root.style.setProperty('--vc-letter-spacing', `${settings.letterSpacing}em`)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.highContrastDark ? '#0F172A' : '#F9F6F0')
    }
  }, [settings])

  // Reading Ruler tracking
  useEffect(() => {
    if (!settings.readingRuler) return
    const handleMove = (e: PointerEvent) => setRulerY(e.clientY)
    window.addEventListener('pointermove', handleMove, { passive: true })
    return () => window.removeEventListener('pointermove', handleMove)
  }, [settings.readingRuler])

  const allBundles = useMemo<StoredBundleItem[]>(() => {
    const builtIn: StoredBundleItem = {
      bundle_id: LAWS_OF_MOTION_BUNDLE.manifest.bundle_id,
      addedAt: LAWS_OF_MOTION_BUNDLE.manifest.created_at,
      sizeKB: LAWS_OF_MOTION_BUNDLE.validation_report.bundle_zip_kb,
      audioCount: 0,
      pkg: LAWS_OF_MOTION_BUNDLE,
      isBuiltIn: true,
    }
    const filteredImported = importedBundles.filter(
      (b) => b.bundle_id !== builtIn.bundle_id,
    )
    return [builtIn, ...filteredImported]
  }, [importedBundles])

  const activeBundle = useMemo(() => {
    return (
      allBundles.find((b) => b.bundle_id === activeBundleId)?.pkg ??
      LAWS_OF_MOTION_BUNDLE
    )
  }, [allBundles, activeBundleId])

  const dueRevisionCount = useMemo(() => {
    const now = Date.now()
    return activeBundle.lessons.flashcards.filter((fc) => {
      const state = leitnerMap[fc.card_id]
      if (!state || state.box === 1) return true
      return new Date(state.nextReviewAt).getTime() <= now
    }).length
  }, [activeBundle.lessons.flashcards, leitnerMap])

  const updateProgress = useCallback((updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = updater(prev)
      void saveProgress(next)
      return next
    })
  }, [])

  const updateSettings = useCallback((patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      void saveSettings(next)
      return next
    })
  }, [])

  const handleOpenTopic = (topicId: string) => {
    const fallback = activeBundle.lessons.topics[0]?.topic_id ?? ''
    const resolved = activeBundle.lessons.topics.some((t) => t.topic_id === topicId)
      ? topicId
      : fallback
    setActiveTopicId(resolved)
    updateProgress((prev) => ({ ...prev, lastTopicId: resolved }))
    setRoute('lesson')
  }

  const handleSelectBundle = (bundleId: string) => {
    setActiveBundleId(bundleId)
    const found = allBundles.find((b) => b.bundle_id === bundleId)?.pkg
    const firstTopic = found?.lessons.topics[0]?.topic_id ?? ''
    setActiveTopicId(firstTopic)
    updateProgress((prev) => ({ ...prev, lastTopicId: firstTopic }))
    setRoute('lesson')
  }

  const handleToggleTopicComplete = (topicId: string) => {
    updateProgress((prev) => {
      const exists = prev.completedTopics.includes(topicId)
      const streak = exists
        ? { streakDays: prev.streakDays, lastActiveDate: prev.lastActiveDate ?? null }
        : touchStreak(prev)
      return {
        ...prev,
        ...streak,
        completedTopics: exists
          ? prev.completedTopics.filter((id) => id !== topicId)
          : [...prev.completedTopics, topicId],
      }
    })
  }

  const handleToggleBookmark = (termEn: string) => {
    updateProgress((prev) => {
      const exists = prev.bookmarkedTerms.includes(termEn)
      return {
        ...prev,
        bookmarkedTerms: exists
          ? prev.bookmarkedTerms.filter((t) => t !== termEn)
          : [...prev.bookmarkedTerms, termEn],
      }
    })
  }

  const handleRecordQuizAttempt = (quizId: string, correct: boolean, mastered: boolean) => {
    updateProgress((prev) => ({
      ...prev,
      ...touchStreak(prev),
      quizAttempts: prev.quizAttempts + 1,
      quizCorrect: prev.quizCorrect + (correct ? 1 : 0),
      masteredQuizzes:
        mastered && !prev.masteredQuizzes.includes(quizId)
          ? [...prev.masteredQuizzes, quizId]
          : prev.masteredQuizzes,
    }))
  }

  const handleDiagnosticComplete = (score: number, recommendedMode: LearningMode) => {
    setLearningMode(recommendedMode)
    updateProgress((prev) => ({
      ...prev,
      ...touchStreak(prev),
      diagnosticScore: score,
    }))
  }

  const handleImportBundle = (
    pkg: BundlePackage,
    sizeKB: number,
    media?: Record<string, Blob>,
    captions?: Record<string, CaptionTrack>,
  ) => {
    const audioCount = media ? Object.keys(media).length : 0
    void saveBundle(pkg, sizeKB, media, captions).then(() => refreshStorage())
    setImportedBundles((prev) => [
      {
        bundle_id: pkg.manifest.bundle_id,
        addedAt: new Date().toISOString(),
        sizeKB,
        audioCount,
        pkg,
      },
      ...prev.filter((b) => b.bundle_id !== pkg.manifest.bundle_id),
    ])
    setActiveBundleId(pkg.manifest.bundle_id)
    const firstTopic = pkg.lessons.topics[0]?.topic_id ?? ''
    setActiveTopicId(firstTopic)
    updateProgress((prev) => ({ ...prev, lastTopicId: firstTopic }))
  }

  const handleDeleteBundle = (bundleId: string) => {
    void deleteBundle(bundleId).then(() => refreshStorage())
    setImportedBundles((prev) => prev.filter((b) => b.bundle_id !== bundleId))
    if (activeBundleId === bundleId) {
      setActiveBundleId(LAWS_OF_MOTION_BUNDLE.manifest.bundle_id)
      setActiveTopicId(LAWS_OF_MOTION_BUNDLE.lessons.topics[0]?.topic_id ?? '')
    }
  }

  const handleSaveDoubt = (text: string, topicId: string) => {
    const doubt: QueuedDoubt = {
      id: `doubt-${Date.now()}`,
      text,
      topicId,
      createdAt: new Date().toISOString(),
      status: 'queued',
    }
    setQueuedDoubts((prev) => [doubt, ...prev])
    void saveQueuedDoubt(doubt).then(() => refreshStorage())
  }

  const handleDeleteQueuedDoubt = (id: string) => {
    setQueuedDoubts((prev) => prev.filter((d) => d.id !== id))
    void deleteQueuedDoubt(id)
  }

  const handleRateFlashcard = (cardId: string, remembered: boolean) => {
    updateProgress((prev) => ({ ...prev, ...touchStreak(prev) }))
    setLeitnerMap((prev) => {
      const currentBox = prev[cardId]?.box ?? 1
      const nextBox: 1 | 2 | 3 = remembered
        ? (Math.min(3, currentBox + 1) as 1 | 2 | 3)
        : 1
      const intervalDays = nextBox === 1 ? 1 : nextBox === 2 ? 3 : 7
      const nextState: LeitnerCardState = {
        cardId,
        box: nextBox,
        nextReviewAt: new Date(Date.now() + intervalDays * 86400000).toISOString(),
        reviews: (prev[cardId]?.reviews ?? 0) + 1,
      }
      void saveLeitnerState(nextState)
      return { ...prev, [cardId]: nextState }
    })
  }

  const handleGlobalSearchSubmit = () => {
    const q = globalSearch.trim()
    if (!q) return
    const termHit = activeBundle.manifest.glossary.some((g) =>
      g.term_en.toLowerCase().includes(q.toLowerCase()),
    )
    if (termHit) {
      setGlossarySeedQuery(q)
      setRoute('glossary')
    } else {
      setDoubtSeedQuery(q)
      setRoute('doubts')
    }
  }

  const handleClearData = () => {
    void clearAllOfflineData().then(() => refreshStorage())
    setImportedBundles([])
    setQueuedDoubts([])
    setLeitnerMap({})
    setProgress(DEFAULT_PROGRESS)
    setActiveBundleId(LAWS_OF_MOTION_BUNDLE.manifest.bundle_id)
    setActiveTopicId(LAWS_OF_MOTION_BUNDLE.lessons.topics[0]?.topic_id ?? '')
  }

  return (
    <div className="vc-shell">
      <a href="#main-content" className="vc-skip-link">
        Skip to main content
      </a>

      {settings.readingRuler && (
        <div className="vc-reading-ruler" style={{ top: rulerY }} aria-hidden="true" />
      )}

      <Sidebar
        activeRoute={route}
        onNavigate={(next) => setRoute(next)}
        isOffline={effectiveOffline}
        storage={storage}
        queuedDoubtsCount={queuedDoubts.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="vc-main">
        <TopBar
          activeRoute={route}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          onSearchSubmit={handleGlobalSearchSubmit}
          isOffline={effectiveOffline}
          simulatedOffline={simulatedOffline}
          onToggleOfflineSim={() => setSimulatedOffline((v) => !v)}
          storage={storage}
          highContrastDark={settings.highContrastDark}
          onToggleDark={() =>
            updateSettings({ highContrastDark: !settings.highContrastDark })
          }
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={(next) => setRoute(next)}
          dueRevisionCount={dueRevisionCount}
          queuedDoubtsCount={queuedDoubts.length}
        />

        <main id="main-content" tabIndex={-1} style={{ outline: 'none', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {route === 'dashboard' && (
            <DashboardView
              bundle={activeBundle}
              bundlesCount={allBundles.length}
              progress={progress}
              dueRevisionCount={dueRevisionCount}
              onNavigate={setRoute}
              onOpenTopic={handleOpenTopic}
            />
          )}

          {route === 'bundles' && (
            <BundlesView
              bundles={allBundles}
              activeBundleId={activeBundleId}
              onSelectBundle={handleSelectBundle}
              onImportBundle={handleImportBundle}
              onDeleteBundle={handleDeleteBundle}
              onStartCompile={() => setRoute('compile')}
            />
          )}

          {route === 'compile' && (
            <CompileView
              isOffline={effectiveOffline}
              onImportBundle={handleImportBundle}
              onOpenLesson={() => setRoute('lesson')}
            />
          )}

          {route === 'lesson' && (
            <LessonPlayerView
              bundle={activeBundle}
              activeTopicId={activeTopicId}
              mode={learningMode}
              onModeChange={setLearningMode}
              onSelectTopic={handleOpenTopic}
              onToggleComplete={handleToggleTopicComplete}
              progress={progress}
              settings={settings}
              onUpdateSettings={updateSettings}
              onSelectGlossaryTerm={setDrawerTerm}
              onNavigate={setRoute}
            />
          )}

          {route === 'diagnostic' && (
            <DiagnosticView
              bundle={activeBundle}
              onComplete={handleDiagnosticComplete}
              onStartLesson={(recMode) => {
                setLearningMode(recMode)
                handleOpenTopic(activeBundle.lessons.topics[0]?.topic_id ?? '')
              }}
            />
          )}

          {route === 'mastery' && (
            <MasteryEngineView
              bundle={activeBundle}
              masteredQuizIds={progress.masteredQuizzes}
              talkBackSafeMute={settings.talkBackSafeMute}
              playbackRate={settings.playbackRate}
              onRecordAttempt={handleRecordQuizAttempt}
              onSelectGlossaryTerm={setDrawerTerm}
            />
          )}

          {route === 'glossary' && (
            <GlossaryView
              bundleId={activeBundle.manifest.bundle_id}
              glossary={activeBundle.manifest.glossary}
              bookmarkedTerms={progress.bookmarkedTerms}
              initialQuery={glossarySeedQuery}
              talkBackSafeMute={settings.talkBackSafeMute}
              playbackRate={settings.playbackRate}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {route === 'doubts' && (
            <DoubtBankView
              bundle={activeBundle}
              queuedDoubts={queuedDoubts}
              initialQuery={doubtSeedQuery}
              talkBackSafeMute={settings.talkBackSafeMute}
              playbackRate={settings.playbackRate}
              onSaveDoubt={handleSaveDoubt}
              onDeleteQueuedDoubt={handleDeleteQueuedDoubt}
              onOpenTopic={handleOpenTopic}
            />
          )}

          {route === 'progress' && (
            <ProgressRevisionView
              bundle={activeBundle}
              progress={progress}
              leitnerStates={leitnerMap}
              onRateCard={handleRateFlashcard}
            />
          )}

          {route === 'accessibility' && (
            <AccessibilityView
              settings={settings}
              onUpdate={updateSettings}
              onReset={() => {
                setSettings(DEFAULT_ACCESSIBILITY_SETTINGS)
                void saveSettings(DEFAULT_ACCESSIBILITY_SETTINGS)
              }}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              manifest={activeBundle.manifest}
              storage={storage}
              isOffline={effectiveOffline}
              settings={settings}
              onToggleDark={() =>
                updateSettings({ highContrastDark: !settings.highContrastDark })
              }
              onClearData={handleClearData}
              onRefreshStorage={() => void refreshStorage()}
            />
          )}
        </main>
      </div>

      <GlossaryDrawer
        bundleId={activeBundle.manifest.bundle_id}
        term={drawerTerm}
        isBookmarked={
          drawerTerm ? progress.bookmarkedTerms.includes(drawerTerm.term_en) : false
        }
        talkBackSafeMute={settings.talkBackSafeMute}
        playbackRate={settings.playbackRate}
        onToggleBookmark={handleToggleBookmark}
        onClose={() => setDrawerTerm(null)}
        onOpenFullGlossary={(termEn) => {
          setGlossarySeedQuery(termEn)
          setRoute('glossary')
        }}
      />
    </div>
  )
}

export default App
