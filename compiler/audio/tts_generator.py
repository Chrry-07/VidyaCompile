"""
VidyaCompile v2 — Hindi TTS & Synced Caption Timestamp Generator (Person A)
Uses edge-tts (`hi-IN-SwaraNeural`) with WordBoundary events to produce:
  1. Lightweight offline MP3 audio
  2. JSON caption timestamps (start_sec, end_sec, text) for synced highlighting
"""

from __future__ import annotations

import asyncio
import json
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional

import edge_tts

DEFAULT_VOICE = "hi-IN-SwaraNeural"
TICKS_PER_SECOND = 10_000_000.0  # edge-tts returns 100-nanosecond ticks


def _compress_audio_if_ffmpeg(mp3_path: Path) -> None:
    """Optionally compress MP3 to 24 kbps mono if ffmpeg is installed."""
    if not shutil.which("ffmpeg"):
        return

    compressed_path = mp3_path.with_suffix(".compressed.mp3")
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(mp3_path),
        "-ac",
        "1",
        "-ar",
        "22050",
        "-b:a",
        "24k",
        str(compressed_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode == 0 and compressed_path.exists():
        compressed_path.replace(mp3_path)
    elif compressed_path.exists():
        compressed_path.unlink()


async def synthesize_clip(
    text: str,
    audio_out_path: Path,
    caption_out_path: Optional[Path] = None,
    voice: str = DEFAULT_VOICE,
    rate: str = "-5%",
    retries: int = 2,
) -> Dict[str, Any]:
    """Generate one Hindi-English MP3 clip and optional synced caption JSON."""
    audio_out_path.parent.mkdir(parents=True, exist_ok=True)
    if caption_out_path is not None:
        caption_out_path.parent.mkdir(parents=True, exist_ok=True)

    last_error: Optional[Exception] = None

    for attempt in range(retries + 1):
        try:
            communicate = edge_tts.Communicate(
                text=text,
                voice=voice,
                rate=rate,
                boundary="WordBoundary",
            )
            audio_chunks: List[bytes] = []
            cues: List[Dict[str, Any]] = []

            async for chunk in communicate.stream():
                chunk_type = chunk.get("type")
                if chunk_type == "audio":
                    audio_chunks.append(chunk["data"])
                elif chunk_type in ("WordBoundary", "SentenceBoundary"):
                    start_sec = round(chunk["offset"] / TICKS_PER_SECOND, 3)
                    end_sec = round((chunk["offset"] + chunk["duration"]) / TICKS_PER_SECOND, 3)
                    cues.append(
                        {
                            "start_sec": start_sec,
                            "end_sec": end_sec,
                            "text": chunk["text"],
                        }
                    )

            if not audio_chunks:
                raise RuntimeError(f"No audio bytes returned for text: {text[:40]!r}")

            audio_out_path.write_bytes(b"".join(audio_chunks))
            _compress_audio_if_ffmpeg(audio_out_path)

            # Fallback cue if the voice omits boundary events on very short phrases
            if not cues:
                cues = [{"start_sec": 0.0, "end_sec": 1.5, "text": text}]

            caption_payload = {
                "voice": voice,
                "text": text,
                "cues": cues,
            }
            if caption_out_path is not None:
                caption_out_path.write_text(
                    json.dumps(caption_payload, indent=2, ensure_ascii=False),
                    encoding="utf-8",
                )

            return {
                "audio_path": str(audio_out_path),
                "size_bytes": audio_out_path.stat().st_size,
                "cue_count": len(cues),
            }

        except Exception as exc:
            last_error = exc
            if attempt < retries:
                await asyncio.sleep(1.0)

    raise RuntimeError(f"TTS failed after {retries + 1} attempts: {last_error}")


async def synthesize_batch(
    jobs: List[Dict[str, Any]],
    max_concurrency: int = 4,
) -> List[Dict[str, Any]]:
    """
    Run multiple TTS jobs safely with bounded concurrency.
    Each job dict expects: {"text": str, "audio_path": Path, "caption_path": Optional[Path]}
    """
    semaphore = asyncio.Semaphore(max_concurrency)

    async def _run_one(job: Dict[str, Any]) -> Dict[str, Any]:
        async with semaphore:
            return await synthesize_clip(
                text=job["text"],
                audio_out_path=job["audio_path"],
                caption_out_path=job.get("caption_path"),
            )

    return await asyncio.gather(*(_run_one(job) for job in jobs))