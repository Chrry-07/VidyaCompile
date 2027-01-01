"""Shared audio synthesis and bundle clean-up for the API and CLI."""

from __future__ import annotations

import asyncio
import shutil
from pathlib import Path
from typing import Any, Dict, List, Tuple

from pydantic import BaseModel

from compiler.audio.tts_generator import synthesize_clip


async def generate_audio(
    jobs: List[Dict[str, Any]],
    bundle_dir: Path,
    max_concurrency: int = 4,
    voice: str = "hi-IN-SwaraNeural",
) -> Tuple[int, List[str]]:
    semaphore = asyncio.Semaphore(max_concurrency)

    async def _one(job: Dict[str, Any]) -> Tuple[int, str]:
        caption = bundle_dir / job["caption_rel"] if job.get("caption_rel") else None
        chosen_voice = str(job.get("voice") or voice)
        async with semaphore:
            try:
                res = await synthesize_clip(
                    job["text"],
                    bundle_dir / job["audio_rel"],
                    caption,
                    voice=chosen_voice,
                )
                return int(res["size_bytes"]), ""
            except Exception as exc:
                return 0, f"TTS warning ({job['audio_rel']}): {exc}"

    results = await asyncio.gather(*(_one(j) for j in jobs))
    warnings = [w for _, w in results if w]
    if not shutil.which("ffmpeg"):
        warnings.append("ffmpeg not found: audio left at 48 kbps (about twice the size).")
    return sum(size for size, _ in results), warnings


def prune_missing_files(model: Any, bundle_dir: Path) -> None:
    """Blank every *_path that has no file, so the player never follows a dead link."""
    if isinstance(model, BaseModel):
        for name in type(model).model_fields:
            value = getattr(model, name)
            if name.endswith("_path") and isinstance(value, str):
                if value and not (bundle_dir / value).is_file():
                    setattr(model, name, "")
            else:
                prune_missing_files(value, bundle_dir)
    elif isinstance(model, list):
        for item in model:
            prune_missing_files(item, bundle_dir)
    elif isinstance(model, dict):
        for item in model.values():
            prune_missing_files(item, bundle_dir)
