import JSZip from 'jszip'
import type { BundlePackage } from '../types/bundle'

export interface UnpackedBundle {
  pkg: BundlePackage
  sizeKB: number
  audioFiles: string[]
}

export async function unpackBundleZip(file: File | Blob): Promise<UnpackedBundle> {
  const zip = await JSZip.loadAsync(file)

  const manifestFile = zip.file('manifest.json')
  const lessonsFile = zip.file('lessons.json')
  const validationFile = zip.file('validation_report.json')

  if (!manifestFile || !lessonsFile) {
    throw new Error('Invalid bundle.zip: missing manifest.json or lessons.json')
  }

  const manifest = JSON.parse(await manifestFile.async('string'))
  const lessons = JSON.parse(await lessonsFile.async('string'))
  const validation_report = validationFile
    ? JSON.parse(await validationFile.async('string'))
    : {
        sympy_total_checks: 0,
        sympy_passed_checks: 0,
        sympy_pass_rate: 100,
        term_lock_total_checks: 0,
        term_lock_passed_checks: 0,
        term_lock_pass_rate: 100,
        avg_words_per_sentence_simplified: 13,
        avg_words_per_sentence_exam_ready: 19,
        compile_time_sec: 0,
        original_pdf_kb: 0,
        bundle_zip_kb: Math.round(file.size / 1024),
        audio_total_kb: 0,
        warnings: [],
      }

  const audioFiles = Object.keys(zip.files).filter((path) =>
    /\.(mp3|wav|ogg|m4a)$/i.test(path),
  )

  return {
    pkg: { manifest, lessons, validation_report },
    sizeKB: Math.max(1, Math.round(file.size / 1024)),
    audioFiles,
  }
}

export async function buildBundleZipBlob(pkg: BundlePackage): Promise<Blob> {
  const zip = new JSZip()
  zip.file('manifest.json', JSON.stringify(pkg.manifest, null, 2))
  zip.file('lessons.json', JSON.stringify(pkg.lessons, null, 2))
  zip.file('validation_report.json', JSON.stringify(pkg.validation_report, null, 2))
  zip.file(
    'README.txt',
    `VidyaCompile v2 Offline Study Bundle\nChapter: ${pkg.manifest.chapter_title}\nLanguage: ${pkg.manifest.language}\nSchema: ${pkg.manifest.schema_version}\nNote: Demo frontend-generated bundle.zip (no copyrighted textbook pages).\n`,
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
