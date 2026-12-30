import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  AccessibilitySettings,
  BundlePackage,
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
      pkg: BundlePackage
    }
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
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<VidyaCompileDB>> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<VidyaCompileDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('bundles')) {
          db.createObjectStore('bundles', { keyPath: 'bundle_id' })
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

export async function saveBundle(pkg: BundlePackage, sizeKB?: number): Promise<void> {
  try {
    const db = await getDB()
    await db.put('bundles', {
      bundle_id: pkg.manifest.bundle_id,
      addedAt: new Date().toISOString(),
      sizeKB: sizeKB ?? pkg.validation_report.bundle_zip_kb,
      pkg,
    })
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export async function listBundles(): Promise<Array<{ bundle_id: string; addedAt: string; sizeKB: number; pkg: BundlePackage }>> {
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
      db.clear('queuedDoubts'),
      db.clear('leitner'),
      db.clear('kv'),
    ])
  } catch {
    // noop
  }
}
