import JSZip from 'jszip'
import type { BundlePackage, CaptionTrack } from '../types/bundle'

export interface UnpackedBundle {
  pkg: BundlePackage
  sizeKB: number
  audioFiles: string[]
  media: Record<string, Blob>
  captions: Record<string, CaptionTrack>
}

const MAX_ZIP_ENTRIES = 250
const MAX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024 // 50 MB zip-bomb safety cap

const AUDIO_MIME_MAP: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  webm: 'audio/webm',
}

export async function unpackBundleZip(file: File | Blob): Promise<UnpackedBundle> {
  const zip = await JSZip.loadAsync(file)
  const entries = Object.values(zip.files)
  if (entries.length > MAX_ZIP_ENTRIES) {
    throw new Error(`Invalid bundle.zip: too many files (${entries.length} > ${MAX_ZIP_ENTRIES}).`)
  }

  const manifestFile = zip.file('manifest.json')
  const lessonsFile = zip.file('lessons.json')
  const validationFile = zip.file('validation_report.json')

  if (!manifestFile || !lessonsFile) {
    throw new Error('Invalid bundle.zip: missing manifest.json or lessons.json')
  }

  const manifest = JSON.parse(await manifestFile.async('string'))
  const lessons = JSON.parse(await lessonsFile.async('string'))

  if (!manifest?.bundle_id || !manifest?.chapter_title) {
    throw new Error('Invalid manifest.json: missing bundle_id or chapter_title')
  }
  if (!Array.isArray(lessons?.topics) || lessons.topics.length === 0) {
    throw new Error('Invalid lessons.json: topics must be a non-empty array')
  }

  const validation_report = validationFile
    ? JSON.parse(await validationFile.async('string'))
    : {
        sympy_total_checks: 0,
        sympy_passed_checks: 0,
        sympy_pass_rate: 0,
        term_lock_total_checks: 0,
        term_lock_passed_checks: 0,
        term_lock_pass_rate: 0,
        avg_words_per_sentence_simplified: 0,
        avg_words_per_sentence_exam_ready: 0,
        compile_time_sec: 0,
        original_pdf_kb: 0,
        bundle_zip_kb: Math.round(file.size / 1024),
        audio_total_kb: 0,
        warnings: ['No validation_report.json found in this bundle.'],
      }

  const media: Record<string, Blob> = {}
  const captions: Record<string, CaptionTrack> = {}
  let totalUncompressed = 0

  for (const [path, zipObj] of Object.entries(zip.files)) {
    if (zipObj.dir || path.includes('..') || path.startsWith('/')) continue

    if (/\.(mp3|wav|ogg|m4a|webm)$/i.test(path)) {
      const buf = await zipObj.async('arraybuffer')
      totalUncompressed += buf.byteLength
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('Bundle exceeds 50 MB uncompressed safety limit.')
      }
      const ext = path.split('.').pop()?.toLowerCase() ?? 'mp3'
      media[path] = new Blob([buf], { type: AUDIO_MIME_MAP[ext] ?? 'audio/mpeg' })
    } else if (/^captions\/.+\.json$/i.test(path)) {
      const text = await zipObj.async('string')
      totalUncompressed += text.length
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('Bundle exceeds 50 MB uncompressed safety limit.')
      }
      try {
        const parsed = JSON.parse(text)
        if (parsed && Array.isArray(parsed.cues)) {
          captions[path] = parsed as CaptionTrack
        }
      } catch {
        // Skip malformed caption file rather than aborting entire bundle import
      }
    }
  }

  return {
    pkg: { manifest, lessons, validation_report },
    sizeKB: Math.max(1, Math.round(file.size / 1024)),
    audioFiles: Object.keys(media),
    media,
    captions,
  }
}

export async function buildBundleZipBlob(pkg: BundlePackage): Promise<Blob> {
  const zip = new JSZip()
  zip.file('manifest.json', JSON.stringify(pkg.manifest, null, 2))
  zip.file('lessons.json', JSON.stringify(pkg.lessons, null, 2))
  zip.file('validation_report.json', JSON.stringify(pkg.validation_report, null, 2))
  zip.file(
    'README.txt',
    `VidyaCompile v2 Offline Study Bundle\nChapter: ${pkg.manifest.chapter_title}\nLanguage: ${pkg.manifest.language}\nSchema: ${pkg.manifest.schema_version}\nBYOC Notice: ${pkg.manifest.byoc_notice}\n`,
  )
  return await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
