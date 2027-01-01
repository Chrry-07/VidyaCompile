import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  AccessibilitySettings,
  BundlePackage,
  CaptionTrack,
  LeitnerCardState,
  QueuedDoubt,
  UserProgress,
} from '../types/bundle'
import { DEFAULT_ACCESSIBILITY_SETTINGS, DEFAULT_PROGRESS } from '../types/bundle'

interface VidyaCompileDB extends DBSchema {
  bundles: {
    key: string
    value: {
      bundle_id: string
      addedAt: string
      sizeKB: number
      audioCount?: number
      pkg: BundlePackage
    }
  }
  media: {
    key: string // `${bundle_id}:${relPath}`
    value: Blob
  }
  captions: {
    key: string // `${bundle_id}:${relPath}`
    value: CaptionTrack
  }
  queuedDoubts: {
    key: string
    value: QueuedDoubt
  }
  leitner: {
    key: string
    value: LeitnerCardState
  }
  kv: {
    key: string
    value: unknown
  }
}

const DB_NAME = 'vidyacompile-v2'
const DB_VERSION = 2

let dbPromise: Promise<IDBPDatabase<VidyaCompileDB>> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<VidyaCompileDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('bundles')) {
          db.createObjectStore('bundles', { keyPath: 'bundle_id' })
        }
        if (!db.objectStoreNames.contains('media')) {
          db.createObjectStore('media')
        }
        if (!db.objectStoreNames.contains('captions')) {
          db.createObjectStore('captions')
        }
        if (!db.objectStoreNames.contains('queuedDoubts')) {
          db.createObjectStore('queuedDoubts', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('leitner')) {
          db.createObjectStore('leitner', { keyPath: 'cardId' })
        }
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv')
        }
      },
    })
  }
  return dbPromise
}

export async function saveBundle(
  pkg: BundlePackage,
  sizeKB?: number,
  media?: Record<string, Blob>,
  captions?: Record<string, CaptionTrack>,
): Promise<void> {
  try {
    const db = await getDB()
    const audioCount = media ? Object.keys(media).length : 0
    await db.put('bundles', {
      bundle_id: pkg.manifest.bundle_id,
      addedAt: new Date().toISOString(),
      sizeKB: sizeKB ?? pkg.validation_report.bundle_zip_kb,
      audioCount,
      pkg,
    })
    if (media && Object.keys(media).length > 0) {
      const tx = db.transaction('media', 'readwrite')
      await Promise.all(
        Object.entries(media).map(([rel, blob]) =>
          tx.store.put(blob, `${pkg.manifest.bundle_id}:${rel}`),
        ),
      )
      await tx.done
    }
    if (captions && Object.keys(captions).length > 0) {
      const tx = db.transaction('captions', 'readwrite')
      await Promise.all(
        Object.entries(captions).map(([rel, track]) =>
          tx.store.put(track, `${pkg.manifest.bundle_id}:${rel}`),
        ),
      )
      await tx.done
    }
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export async function getBundleAudioBlob(
  bundleId: string,
  relPath: string,
): Promise<Blob | null> {
  if (!bundleId || !relPath) return null
  try {
    const db = await getDB()
    return (await db.get('media', `${bundleId}:${relPath}`)) ?? null
  } catch {
    return null
  }
}

export async function getBundleCaption(
  bundleId: string,
  relPath: string,
): Promise<CaptionTrack | null> {
  if (!bundleId || !relPath) return null
  try {
    const db = await getDB()
    return (await db.get('captions', `${bundleId}:${relPath}`)) ?? null
  } catch {
    return null
  }
}

export async function listBundles(): Promise<
  Array<{
    bundle_id: string
    addedAt: string
    sizeKB: number
    audioCount?: number
    pkg: BundlePackage
  }>
> {
  try {
    const db = await getDB()
    return await db.getAll('bundles')
  } catch {
    return []
  }
}

export async function deleteBundle(bundleId: string): Promise<void> {
  try {
    const db = await getDB()
    await db.delete('bundles', bundleId)
    const prefix = `${bundleId}:`
    const mediaTx = db.transaction('media', 'readwrite')
    const mediaKeys = await mediaTx.store.getAllKeys()
    await Promise.all(
      mediaKeys.filter((k) => k.startsWith(prefix)).map((k) => mediaTx.store.delete(k)),
    )
    await mediaTx.done

    const capTx = db.transaction('captions', 'readwrite')
    const capKeys = await capTx.store.getAllKeys()
    await Promise.all(
      capKeys.filter((k) => k.startsWith(prefix)).map((k) => capTx.store.delete(k)),
    )
    await capTx.done
  } catch {
    // noop
  }
}

export async function saveQueuedDoubt(doubt: QueuedDoubt): Promise<void> {
  try {
    const db = await getDB()
    await db.put('queuedDoubts', doubt)
  } catch {
    // noop
  }
}

export async function listQueuedDoubts(): Promise<QueuedDoubt[]> {
  try {
    const db = await getDB()
    const all = await db.getAll('queuedDoubts')
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  } catch {
    return []
  }
}

export async function deleteQueuedDoubt(id: string): Promise<void> {
  try {
    const db = await getDB()
    await db.delete('queuedDoubts', id)
  } catch {
    // noop
  }
}

export async function saveLeitnerState(state: LeitnerCardState): Promise<void> {
  try {
    const db = await getDB()
    await db.put('leitner', state)
  } catch {
    // noop
  }
}

export async function listLeitnerStates(): Promise<LeitnerCardState[]> {
  try {
    const db = await getDB()
    return await db.getAll('leitner')
  } catch {
    return []
  }
}

export async function loadProgress(): Promise<UserProgress> {
  try {
    const db = await getDB()
    const saved = (await db.get('kv', 'progress')) as UserProgress | undefined
    return saved ? { ...DEFAULT_PROGRESS, ...saved } : DEFAULT_PROGRESS
  } catch {
    return DEFAULT_PROGRESS
  }
}

export async function saveProgress(progress: UserProgress): Promise<void> {
  try {
    const db = await getDB()
    await db.put('kv', progress, 'progress')
  } catch {
    // noop
  }
}

export async function loadSettings(): Promise<AccessibilitySettings> {
  try {
    const db = await getDB()
    const saved = (await db.get('kv', 'a11y_settings')) as AccessibilitySettings | undefined
    return saved ? { ...DEFAULT_ACCESSIBILITY_SETTINGS, ...saved } : DEFAULT_ACCESSIBILITY_SETTINGS
  } catch {
    return DEFAULT_ACCESSIBILITY_SETTINGS
  }
}

export async function saveSettings(settings: AccessibilitySettings): Promise<void> {
  try {
    const db = await getDB()
    await db.put('kv', settings, 'a11y_settings')
  } catch {
    // noop
  }
}

export async function clearAllOfflineData(): Promise<void> {
  try {
    const db = await getDB()
    await Promise.all([
      db.clear('bundles'),
      db.clear('media'),
      db.clear('captions'),
      db.clear('queuedDoubts'),
      db.clear('leitner'),
      db.clear('kv'),
    ])
  } catch {
    // noop
  }
}
