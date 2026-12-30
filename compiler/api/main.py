"""
VidyaCompile v2 — FastAPI Compile Endpoint & Zero-Retention Packager (Person A)
Run from the repository root:
    uvicorn compiler.api.main:app --reload --port 8000

Open Swagger UI in your browser to test with a real PDF:
    http://127.0.0.1:8000/docs
"""

from __future__ import annotations

import asyncio
import io
import os
import re
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from compiler.ai_generation.content_compiler import (
    compile_lessons_document,
    load_glossary,
)
from compiler.audio.tts_generator import synthesize_clip
from compiler.ingestion.lecture_stt import transcribe_lecture_audio
from compiler.ingestion.pdf_parser import parse_chapter_pdf
from compiler.schemas import BundleManifest, ValidationReport
from compiler.validation.report_builder import build_validation_report

load_dotenv()

MAX_PDF_BYTES = 25 * 1024 * 1024     # 25 MB limit
MAX_AUDIO_BYTES = 25 * 1024 * 1024   # Matches Groq Whisper 25 MB upload limit
ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".ogg", ".webm", ".flac"}
SUPPORTED_LANGUAGES = {
    "hi": {"name": "Hindi (Devanagari + English Exam Terms)", "active": True},
}

app = FastAPI(
    title="VidyaCompile Compiler API",
    description=(
        "Offline-First AI Learning Compiler (Person A). "
        "Turns an English chapter PDF (+ optional lecture audio) into a verified, "
        "copyright-safe, offline-playable Hindi bundle.zip with zero file retention."
    ),
    version="2.0.0",
)

# Allow Person B's Vite PWA dev server and deployed frontend to call /api/compile
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=[
        "Content-Disposition",
        "X-Bundle-Id",
        "X-Bundle-Size-KB",
        "X-SymPy-Pass-Rate",
        "X-Term-Lock-Pass-Rate",
        "X-VidyaCompile-Retention",
    ],
)


def _slugify_id(text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return cleaned[:32] or "chapter"


def _is_key_set(env_name: str) -> bool:
    val = os.getenv(env_name, "")
    return bool(val) and "paste_your" not in val and not val.startswith("your_")


def _pack_directory_to_zip_bytes(bundle_dir: Path) -> bytes:
    """Zip every file inside bundle_dir into memory (no leftover zip file on disk)."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in sorted(bundle_dir.rglob("*")):
            if file_path.is_file():
                arcname = file_path.relative_to(bundle_dir).as_posix()
                zf.write(file_path, arcname=arcname)
    return buf.getvalue()


async def _generate_audio_batch_safe(
    raw_jobs: List[Dict[str, Any]],
    bundle_dir: Path,
    max_concurrency: int = 4,
) -> Tuple[int, List[str]]:
    """
    Generate Hindi MP3 + caption JSON clips with bounded concurrency.
    Logs warnings for individual failed clips instead of aborting the whole compile.
    """
    semaphore = asyncio.Semaphore(max_concurrency)
    total_bytes = 0
    warnings: List[str] = []

    async def _run_one(job: Dict[str, Any]) -> Tuple[int, Optional[str]]:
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

    outcomes = await asyncio.gather(*(_run_one(job) for job in raw_jobs))
    for size_b, warn in outcomes:
        total_bytes += size_b
        if warn:
            warnings.append(warn)
    return total_bytes, warnings


@app.get("/health")
async def health_check() -> Dict[str, Any]:
    """Readiness probe (never exposes API keys)."""
    return {
        "status": "ok",
        "service": "vidyacompile-compiler",
        "schema_version": "2.0.0",
        "llm_model": os.getenv("LLM_MODEL", "openai/gpt-oss-120b"),
        "stt_model": os.getenv("STT_MODEL", "whisper-large-v3-turbo"),
        "llm_key_configured": _is_key_set("LLM_API_KEY"),
        "stt_key_configured": _is_key_set("STT_API_KEY") or _is_key_set("LLM_API_KEY"),
        "retention_policy": "zero-retention (ephemeral temp directories deleted before response)",
    }


@app.get("/api/languages")
async def list_languages() -> Dict[str, Any]:
    """Return currently active compiler target languages."""
    return {"languages": SUPPORTED_LANGUAGES}


@app.post("/api/compile")
async def compile_chapter(
    pdf_file: UploadFile = File(..., description="English chapter PDF (BYOC)"),
    audio_file: Optional[UploadFile] = File(
        default=None, description="Optional short teacher lecture audio (.mp3/.wav/.m4a)"
    ),
    language: str = Form(default="hi", description="Target language code (currently 'hi')"),
    max_topics: int = Form(default=3, description="Max topic chunks to compile (1 to 6)"),
    include_audio: bool = Form(default=True, description="Include compressed Hindi MP3 + captions"),
) -> Response:
    """
    Compile an uploaded English PDF (+ optional lecture audio) into a self-contained,
    offline-ready Hindi `bundle.zip`. All uploaded files are deleted automatically
    when the temporary workspace exits before the HTTP response is sent.
    """
    lang = language.strip().lower()
    if lang not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Language '{lang}' is not configured yet. Supported: {list(SUPPORTED_LANGUAGES.keys())}",
        )

    pdf_name = pdf_file.filename or "chapter.pdf"
    if not pdf_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Uploaded pdf_file must have a .pdf extension.")

    pdf_bytes = await pdf_file.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
    if len(pdf_bytes) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF file exceeds the 25 MB upload limit.")
    if not pdf_bytes[:4] == b"%PDF":
        raise HTTPException(status_code=400, detail="Uploaded file does not appear to be a valid PDF.")

    audio_bytes: Optional[bytes] = None
    audio_ext = ""
    if audio_file is not None and audio_file.filename:
        audio_ext = Path(audio_file.filename).suffix.lower()
        if audio_ext not in ALLOWED_AUDIO_EXTS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported audio format '{audio_ext}'. Allowed: {sorted(ALLOWED_AUDIO_EXTS)}",
            )
        audio_bytes = await audio_file.read()
        if len(audio_bytes) > MAX_AUDIO_BYTES:
            raise HTTPException(status_code=413, detail="Lecture audio exceeds the 25 MB limit.")

    clamped_topics = max(1, min(6, int(max_topics)))
    started = time.perf_counter()
    extra_warnings: List[str] = []

    # Ephemeral workspace: automatically wiped on exit (success OR exception)
    with tempfile.TemporaryDirectory(prefix="vidyacompile_") as tmp_str:
        tmp_dir = Path(tmp_str)
        upload_dir = tmp_dir / "uploads"
        bundle_dir = tmp_dir / "bundle"
        upload_dir.mkdir(parents=True, exist_ok=True)
        bundle_dir.mkdir(parents=True, exist_ok=True)

        temp_pdf_path = upload_dir / "input.pdf"
        temp_pdf_path.write_bytes(pdf_bytes)

        temp_audio_path: Optional[Path] = None
        if audio_bytes:
            temp_audio_path = upload_dir / f"lecture{audio_ext}"
            temp_audio_path.write_bytes(audio_bytes)

        try:
            # 1. Parse PDF (PyMuPDF) in worker thread
            parsed_pdf = await asyncio.to_thread(
                parse_chapter_pdf, temp_pdf_path, clamped_topics
            )
            if not parsed_pdf.chunks:
                raise HTTPException(
                    status_code=422, detail="Could not extract readable topics from the uploaded PDF."
                )

            # 2. Optional Tier 1 Compile-Time Lecture STT (Groq Whisper)
            raw_transcripts = []
            if temp_audio_path is not None:
                raw_transcripts = await asyncio.to_thread(
                    transcribe_lecture_audio, temp_audio_path
                )

            # 3. Compile bilingual Hindi lessons, parametric SVGs, misconceptions & SymPy checks
            glossary_items = load_glossary()
            lessons, raw_tts_jobs, sympy_stats = await asyncio.to_thread(
                compile_lessons_document,
                parsed_pdf,
                glossary_items,
                raw_transcripts,
            )

            # 4. Synthesize Hindi audio + synced caption JSONs
            audio_total_bytes = 0
            if include_audio and raw_tts_jobs:
                audio_total_bytes, tts_warnings = await _generate_audio_batch_safe(
                    raw_tts_jobs, bundle_dir, max_concurrency=4
                )
                extra_warnings.extend(tts_warnings)
            elif not include_audio:
                extra_warnings.append("Audio synthesis skipped (include_audio=false).")

            # 5. Assemble manifest + lessons JSON
            stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
            bundle_id = f"vc-{_slugify_id(Path(pdf_name).stem)}-{lang}-{stamp}"
            manifest = BundleManifest(
                bundle_id=bundle_id,
                schema_version="2.0.0",
                chapter_title=parsed_pdf.chapter_title,
                subject="Physics",
                language=lang,
                created_at=datetime.now(timezone.utc).isoformat(),
                glossary=glossary_items,
            )

            (bundle_dir / "manifest.json").write_text(
                manifest.model_dump_json(indent=2), encoding="utf-8"
            )
            (bundle_dir / "lessons.json").write_text(
                lessons.model_dump_json(indent=2), encoding="utf-8"
            )

            elapsed_sec = round(time.perf_counter() - started, 2)
            audio_total_kb = round(audio_total_bytes / 1024, 2)

            # First-pass report + zip to measure real compressed bundle_zip_kb
            val_path = bundle_dir / "validation_report.json"
            report: ValidationReport = build_validation_report(
                lessons=lessons,
                glossary_items=glossary_items,
                sympy_stats=sympy_stats,
                original_pdf_kb=parsed_pdf.original_pdf_kb,
                bundle_zip_kb=0.0,
                audio_total_kb=audio_total_kb,
                compile_time_sec=elapsed_sec,
                parsed_pdf=parsed_pdf,
                extra_warnings=extra_warnings,
            )
            val_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")
            zip_bytes = _pack_directory_to_zip_bytes(bundle_dir)

            # Second pass writes accurate final bundle_zip_kb inside validation_report.json
            report.bundle_zip_kb = round(len(zip_bytes) / 1024, 2)
            val_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")
            zip_bytes = _pack_directory_to_zip_bytes(bundle_dir)

        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Compilation failed: {exc}")

    # At this line, TemporaryDirectory has already deleted all uploaded & intermediate files.
    headers = {
        "Content-Disposition": f'attachment; filename="{bundle_id}.zip"',
        "X-Bundle-Id": bundle_id,
        "X-Bundle-Size-KB": str(report.bundle_zip_kb),
        "X-SymPy-Pass-Rate": str(report.sympy_pass_rate),
        "X-Term-Lock-Pass-Rate": str(report.term_lock_pass_rate),
        "X-VidyaCompile-Retention": "zero-retention-temp-deleted",
    }
    return Response(content=zip_bytes, media_type="application/zip", headers=headers)