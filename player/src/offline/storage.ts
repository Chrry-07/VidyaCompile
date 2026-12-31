export interface StorageInfo {
  usageMB: number
  quotaMB: number
  percent: number
  supported: boolean
}

export async function getStorageEstimate(): Promise<StorageInfo> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate()
      const usageBytes = est.usage ?? 0
      const quotaBytes = est.quota ?? 0
      const usageMB = usageBytes / (1024 * 1024)
      const quotaMB = quotaBytes / (1024 * 1024)
      const percent = quotaMB > 0 ? Math.min(100, (usageMB / quotaMB) * 100) : 0
      return {
        usageMB: Math.max(0.6, Number(usageMB.toFixed(1))),
        quotaMB: Math.round(quotaMB),
        percent: Number(percent.toFixed(2)),
        supported: true,
      }
    }
  } catch {
    // Fallback below if browser blocks storage estimate
  }
  return {
    usageMB: 0.6,
    quotaMB: 500,
    percent: 0.12,
    supported: false,
  }
}

export function formatMB(value: number): string {
  return `${value.toFixed(1)} MB`
}

export function formatKB(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB`
  }
  return `${Math.round(kb)} KB`
}
