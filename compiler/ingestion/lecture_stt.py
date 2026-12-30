"""
VidyaCompile v2 — Tier 1 Compile-Time Lecture Speech-to-Text (Person A)
Transcribes optional teacher lecture audio (.mp3 / .wav / .m4a) at compile time
using a free OpenAI-compatible Whisper endpoint (Groq `whisper-large-v3-turbo`)
so students get timestamped transcripts offline with ZERO ASR bloat on phones.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()


@dataclass
class RawTranscriptSegment:
    segment_id: str
    start_sec: float
    end_sec: float
    text_original: str


def _get_stt_client() -> tuple[OpenAI, str]:
    api_key = os.getenv("STT_API_KEY") or os.getenv("LLM_API_KEY")
    if not api_key or "paste_your" in api_key or api_key.startswith("your_"):
        raise RuntimeError(
            "STT_API_KEY is missing or still a placeholder in your .env file."
        )
    base_url = os.getenv("STT_BASE_URL", "https://api.groq.com/openai/v1")
    stt_model = os.getenv("STT_MODEL", "whisper-large-v3-turbo")
    return OpenAI(api_key=api_key, base_url=base_url), stt_model


def transcribe_lecture_audio(
    audio_path: Optional[Path],
    stt_model: Optional[str] = None,
) -> List[RawTranscriptSegment]:
    """
    Transcribe an optional lecture audio file into timestamped segments.
    Returns an empty list if no audio file was provided.
    """
    if audio_path is None:
        return []

    if not audio_path.exists():
        raise FileNotFoundError(f"Lecture audio file not found: {audio_path}")

    client, default_model = _get_stt_client()
    chosen_model = stt_model or default_model

    with audio_path.open("rb") as audio_file:
        response = client.audio.transcriptions.create(
            model=chosen_model,
            file=audio_file,
            response_format="verbose_json",
            timestamp_granularities=["segment"],
        )

    raw_segments = getattr(response, "segments", None) or []
    segments: List[RawTranscriptSegment] = []

    for idx, seg in enumerate(raw_segments, start=1):
        start = seg["start"] if isinstance(seg, dict) else getattr(seg, "start", 0.0)
        end = seg["end"] if isinstance(seg, dict) else getattr(seg, "end", 0.0)
        text = seg["text"] if isinstance(seg, dict) else getattr(seg, "text", "")

        cleaned_text = str(text).strip()
        if not cleaned_text:
            continue

        segments.append(
            RawTranscriptSegment(
                segment_id=f"tr_{idx}",
                start_sec=round(float(start), 2),
                end_sec=round(float(end), 2),
                text_original=cleaned_text,
            )
        )

    if not segments:
        full_text = str(getattr(response, "text", "")).strip()
        if full_text:
            segments.append(
                RawTranscriptSegment(
                    segment_id="tr_1",
                    start_sec=0.0,
                    end_sec=15.0,
                    text_original=full_text,
                )
            )

    return segments