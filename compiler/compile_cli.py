"""
VidyaCompile v2 — One-Command Chapter Compiler CLI (Person A)
Compiles a real English Physics PDF (+ optional lecture audio) into a verified
offline Hindi bundle.zip, exports the teacher-review CSV, and prints benchmark stats.

Example usage (PowerShell):
    python -m compiler.compile_cli --pdf "C:\path\to\keph104.pdf" --max-topics 3
    python -m compiler.compile_cli --pdf "C:\path\to\keph104.pdf" --audio "C:\path\to\lecture.mp3" --max-topics 3
"""

from __future__ import annotations

import argparse
import asyncio
import sys
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from compiler.ai_generation.content_compiler import (
    compile_lessons_document,
    load_glossary,
)
from compiler.audio.tts_generator import synthesize_clip
from compiler.ingestion.lecture_stt import transcribe_lecture_audio
from compiler.ingestion.pdf_parser import parse_chapter_pdf
from compiler.schemas import BundleManifest
from compiler.validation.report_builder import (
    build_validation_report,
    export_teacher_review_csv,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_OUT_ZIP = ROOT_DIR / "samples" / "laws-of-motion-hi-compiled.zip"
DEFAULT_REVIEW_CSV = ROOT_DIR / "docs" / "teacher_review_sample.csv"


async def _run_tts_jobs(
    raw_jobs: List[Dict[str, Any]],
    bundle_dir: Path,
    max_concurrency: int = 4,
) -> Tuple[int, List[str]]:
    semaphore = asyncio.Semaphore(max_concurrency)
    total_bytes = 0
    warnings: List[str] = []

    async def _one(job: Dict[str, Any]) -> Tuple[int, Optional[str]]:
        audio_path = bundle_dir / job["audio_rel"]
        caption_path = (bundle_dir / job["caption_rel"]) if job.get("caption_rel") else None
        async with semaphore:
            try:
                res = await synthesize_clip(
                    text=job["text"],
                    audio_out_path=audio_path,
                    caption_out_path=caption_path,
                )
                return int(res.get("size_bytes", 0)), None
            except Exception as exc:
                return 0, f"TTS warning ({job['audio_rel']}): {exc}"

    results = await asyncio.gather(*(_one(j) for j in raw_jobs))
    for size_b, warn in results:
        total_bytes += size_b
        if warn:
            warnings.append(warn)
    return total_bytes, warnings


def _write_zip(bundle_dir: Path, out_zip: Path) -> None:
    out_zip.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in sorted(bundle_dir.rglob("*")):
            if file_path.is_file():
                zf.write(file_path, arcname=file_path.relative_to(bundle_dir).as_posix())


async def run_cli(
    pdf_path: Path,
    audio_path: Optional[Path],
    out_zip: Path,
    review_csv: Path,
    max_topics: int,
    include_audio: bool,
) -> None:
    started = time.perf_counter()
    print(f"[1/5] Parsing PDF: {pdf_path.name} (max_topics={max_topics})...")
    parsed_pdf = parse_chapter_pdf(pdf_path, max_chunks=max_topics)
    print(f"      Extracted {len(parsed_pdf.chunks)} topics from {parsed_pdf.page_count} pages ({parsed_pdf.original_pdf_kb} KB).")

    raw_transcripts = []
    if audio_path is not None:
        print(f"[2/5] Transcribing lecture audio via Groq Whisper: {audio_path.name}...")
        raw_transcripts = transcribe_lecture_audio(audio_path)
        print(f"      Transcribed {len(raw_transcripts)} timestamped segments.")
    else:
        print("[2/5] No lecture audio provided — skipping Tier 1 STT.")

    print("[3/5] Running Hindi GenAI compiler + Parametric SVGs + SymPy math verification...")
    glossary_items = load_glossary()
    lessons, raw_tts_jobs, sympy_stats = compile_lessons_document(
        parsed_pdf=parsed_pdf,
        glossary_items=glossary_items,
        raw_transcripts=raw_transcripts,
    )

    extra_warnings: List[str] = []
    with tempfile.TemporaryDirectory(prefix="vidyacompile_cli_") as tmp_str:
        bundle_dir = Path(tmp_str)
        audio_total_bytes = 0

        if include_audio and raw_tts_jobs:
            print(f"[4/5] Synthesizing {len(raw_tts_jobs)} Hindi MP3 clips + synced captions...")
            audio_total_bytes, tts_warnings = await _run_tts_jobs(raw_tts_jobs, bundle_dir)
            extra_warnings.extend(tts_warnings)
        else:
            print("[4/5] Skipping TTS audio synthesis (--no-audio).")

        print("[5/5] Building ValidationReport, Teacher Review CSV, and final bundle.zip...")
        manifest = BundleManifest(
            bundle_id=f"vc-laws-of-motion-hi-{datetime.now(timezone.utc).strftime('%Y%m%d')}",
            schema_version="2.0.0",
            chapter_title=parsed_pdf.chapter_title,
            subject="Physics",
            language="hi",
            created_at=datetime.now(timezone.utc).isoformat(),
            glossary=glossary_items,
        )

        (bundle_dir / "manifest.json").write_text(manifest.model_dump_json(indent=2), encoding="utf-8")
        (bundle_dir / "lessons.json").write_text(lessons.model_dump_json(indent=2), encoding="utf-8")

        elapsed = round(time.perf_counter() - started, 2)
        report = build_validation_report(
            lessons=lessons,
            glossary_items=glossary_items,
            sympy_stats=sympy_stats,
            original_pdf_kb=parsed_pdf.original_pdf_kb,
            bundle_zip_kb=0.0,
            audio_total_kb=round(audio_total_bytes / 1024, 2),
            compile_time_sec=elapsed,
            parsed_pdf=parsed_pdf,
            extra_warnings=extra_warnings,
        )
        val_path = bundle_dir / "validation_report.json"
        val_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")
        _write_zip(bundle_dir, out_zip)

        report.bundle_zip_kb = round(out_zip.stat().st_size / 1024, 2)
        val_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")
        _write_zip(bundle_dir, out_zip)

    export_teacher_review_csv(lessons, review_csv)

    print("\n================ COMPILE COMPLETE ================")
    print(f"Bundle ZIP               : {out_zip}")
    print(f"Teacher Review CSV       : {review_csv}")
    print(f"Original PDF Size        : {report.original_pdf_kb} KB")
    print(f"Compiled Bundle Size     : {report.bundle_zip_kb} KB (Audio: {report.audio_total_kb} KB)")
    print(f"Compile Time             : {report.compile_time_sec} sec")
    print(f"SymPy Math Pass Rate     : {report.sympy_passed_checks}/{report.sympy_total_checks} ({report.sympy_pass_rate}%)")
    print(f"Term-Lock Pass Rate      : {report.term_lock_passed_checks}/{report.term_lock_total_checks} ({report.term_lock_pass_rate}%)")
    print(f"Avg Words/Sent (Simple)  : {report.avg_words_per_sentence_simplified}")
    print(f"Avg Words/Sent (Exam)    : {report.avg_words_per_sentence_exam_ready}")
    print(f"Warnings                 : {len(report.warnings)}")
    for w in report.warnings:
        print(f"  - {w}")


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="VidyaCompile v2 CLI Compiler (Person A)")
    parser.add_argument("--pdf", required=True, type=Path, help="Path to English chapter PDF")
    parser.add_argument("--audio", default=None, type=Path, help="Optional lecture audio (.mp3/.wav/.m4a)")
    parser.add_argument("--out", default=DEFAULT_OUT_ZIP, type=Path, help="Output bundle.zip path")
    parser.add_argument("--review-csv", default=DEFAULT_REVIEW_CSV, type=Path, help="Teacher review CSV path")
    parser.add_argument("--max-topics", default=3, type=int, help="Max topics to compile (1-6)")
    parser.add_argument("--no-audio", action="store_true", help="Skip Hindi TTS audio generation")
    args = parser.parse_args()

    asyncio.run(
        run_cli(
            pdf_path=args.pdf,
            audio_path=args.audio,
            out_zip=args.out,
            review_csv=args.review_csv,
            max_topics=max(1, min(6, args.max_topics)),
            include_audio=not args.no_audio,
        )
    )


if __name__ == "__main__":
    main()