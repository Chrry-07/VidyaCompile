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
import re
import sys
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from compiler.ai_generation.content_compiler import (
    compile_lessons_document,
    get_voice_for_language,
    load_glossary_for_subject,
)
from compiler.packaging import generate_audio, prune_missing_files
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
    sections: str = "",
    language: str = "hi",
    subject: str = "Physics",
    grade_level: str = "General",
) -> None:
    started = time.perf_counter()
    print(f"[1/5] Parsing PDF: {pdf_path.name} (subject={subject}, lang={language}, max_topics={max_topics})...")
    parsed_pdf = parse_chapter_pdf(pdf_path, max_chunks=max_topics, sections=sections)
    print(f"      Extracted {len(parsed_pdf.chunks)} topics from {parsed_pdf.page_count} pages ({parsed_pdf.original_pdf_kb} KB).")

    raw_transcripts = []
    if audio_path is not None:
        print(f"[2/5] Transcribing lecture audio via Groq Whisper: {audio_path.name}...")
        raw_transcripts = transcribe_lecture_audio(audio_path)
        print(f"      Transcribed {len(raw_transcripts)} timestamped segments.")
    else:
        print("[2/5] No lecture audio provided — skipping Tier 1 STT.")

    print(f"[3/5] Running {language} GenAI compiler for {subject} ({grade_level})...")
    glossary_items = load_glossary_for_subject(subject)
    lessons, raw_tts_jobs, sympy_stats = compile_lessons_document(
        parsed_pdf=parsed_pdf,
        glossary_items=glossary_items,
        raw_transcripts=raw_transcripts,
        subject=subject,
        language=language,
        grade_level=grade_level,
    )

    extra_warnings: List[str] = []
    with tempfile.TemporaryDirectory(prefix="vidyacompile_cli_") as tmp_str:
        bundle_dir = Path(tmp_str)
        audio_total_bytes = 0

        if include_audio and raw_tts_jobs:
            voice = get_voice_for_language(language)
            print(f"[4/5] Synthesizing {len(raw_tts_jobs)} MP3 clips ({voice}) + synced word captions...")
            audio_total_bytes, tts_warnings = await generate_audio(raw_tts_jobs, bundle_dir, voice=voice)
            extra_warnings.extend(tts_warnings)
        else:
            print("[4/5] Skipping TTS audio synthesis (--no-audio).")

        print("[5/5] Building ValidationReport, Teacher Review CSV, and final bundle.zip...")
        prune_missing_files(lessons, bundle_dir)
        prune_missing_files(glossary_items, bundle_dir)
        extra_warnings.extend(parsed_pdf.warnings)
        slug = re.sub(r"[^a-zA-Z0-9]+", "-", pdf_path.stem.strip().lower()).strip("-")[:32] or "chapter"
        manifest = BundleManifest(
            bundle_id=f"vc-{slug}-{language}-{datetime.now(timezone.utc).strftime('%Y%m%d')}",
            schema_version="2.0.0",
            chapter_title=parsed_pdf.chapter_title,
            subject=subject,
            grade_level=grade_level,
            language=language,
            created_at=datetime.now(timezone.utc).isoformat(),
            source_attribution=f"Compiled from user-supplied {subject} ({grade_level}) material (BYOC)",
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
    print(f"Subject / Language       : {subject} ({grade_level}) | {language}")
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

    parser = argparse.ArgumentParser(description="VidyaCompile v2 CLI Compiler (All Subjects, hi / hi-en / en)")
    parser.add_argument("--pdf", required=True, type=Path, help="Path to source chapter PDF")
    parser.add_argument("--audio", default=None, type=Path, help="Optional lecture audio (.mp3/.wav/.m4a)")
    parser.add_argument("--out", default=DEFAULT_OUT_ZIP, type=Path, help="Output bundle.zip path")
    parser.add_argument("--review-csv", default=DEFAULT_REVIEW_CSV, type=Path, help="Teacher review CSV path")
    parser.add_argument("--max-topics", default=3, type=int, help="Max topics to compile (1-6)")
    parser.add_argument("--no-audio", action="store_true", help="Skip TTS audio generation")
    parser.add_argument("--sections", default="", help="Section numbers to compile, e.g. 4.4,4.5")
    parser.add_argument("--language", default="hi", choices=["hi", "hi-en", "en"], help="Lesson language: hi, hi-en, en")
    parser.add_argument("--subject", default="Physics", help="Any subject name (e.g. Biology, History, Mathematics)")
    parser.add_argument("--grade-level", default="General", help="Class or level (e.g. 'Class 11', 'Undergraduate')")
    args = parser.parse_args()

    asyncio.run(
        run_cli(
            pdf_path=args.pdf,
            audio_path=args.audio,
            out_zip=args.out,
            review_csv=args.review_csv,
            max_topics=max(1, min(6, args.max_topics)),
            include_audio=not args.no_audio,
            sections=args.sections,
            language=args.language,
            subject=args.subject,
            grade_level=args.grade_level,
        )
    )


if __name__ == "__main__":
    main()