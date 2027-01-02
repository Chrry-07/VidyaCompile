"""
VidyaCompile v2 — Hindi TTS & Synced Caption Timestamp Generator (Person A)
Uses edge-tts (`hi-IN-SwaraNeural`) with WordBoundary events to produce:
  1. Lightweight offline MP3 audio
  2. JSON caption timestamps (start_sec, end_sec, text) for synced highlighting
"""

from __future__ import annotations

import asyncio
import json
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional

import edge_tts

DEFAULT_VOICE = "hi-IN-SwaraNeural"
TICKS_PER_SECOND = 10_000_000.0  # edge-tts returns 100-nanosecond ticks

# Ordered replacements: multi-character ASCII operators before single-character ones.
MATH_SPEECH_REPLACEMENTS = (
    # --- Multi-character ASCII operators ---
    ("<=>", " if and only if "),
    ("===", " is identical to "),
    ("!==", " is not identical to "),
    ("<=", " less than or equal to "),
    (">=", " greater than or equal to "),
    ("!=", " not equal to "),
    ("==", " equals "),
    ("=>", " implies "),
    ("->", " to "),
    ("...", " and so on "),
    ("…", " and so on "),
    # --- Set Theory & Logic ---
    ("∉", " does not belong to "),
    ("∈", " belongs to "),
    ("∋", " contains "),
    ("∌", " does not contain "),
    ("∪", " union "),
    ("∩", " intersection "),
    ("⊄", " is not a subset of "),
    ("⊆", " is a subset of "),
    ("⊂", " is a proper subset of "),
    ("⊅", " is not a superset of "),
    ("⊇", " is a superset of or equal to "),
    ("⊃", " is a proper superset of "),
    ("∅", " empty set "),
    ("∖", " set minus "),
    ("∀", " for all "),
    ("∃", " there exists "),
    ("∄", " there does not exist "),
    ("¬", " not "),
    ("∧", " and "),
    ("∨", " or "),
    ("⊕", " xor "),
    ("∴", " therefore "),
    ("∵", " because "),
    ("⇔", " if and only if "),
    ("↔", " if and only if "),
    ("⇒", " implies "),
    ("⇐", " is implied by "),
    ("↦", " maps to "),
    ("→", " to "),
    # --- Number Theory & Blackboard Bold Sets ---
    ("ℕ", " natural numbers "),
    ("ℤ", " integers "),
    ("ℚ", " rational numbers "),
    ("ℝ", " real numbers "),
    ("ℂ", " complex numbers "),
    ("ℙ", " prime numbers "),
    ("∤", " does not divide "),
    ("∣", " divides "),
    # --- Relations & Comparisons ---
    ("≪", " much less than "),
    ("≫", " much greater than "),
    ("≤", " less than or equal to "),
    ("≥", " greater than or equal to "),
    ("≠", " not equal to "),
    ("≈", " approximately equal to "),
    ("≅", " is congruent to "),
    ("≃", " is similar to "),
    ("∼", " is similar to "),
    ("≢", " is not identical to "),
    ("≡", " is identical to "),
    ("∝", " is proportional to "),
    ("<", " less than "),
    (">", " greater than "),
    ("=", " equals "),
    # --- Arithmetic, Algebra & Roots ---
    ("±", " plus or minus "),
    ("∓", " minus or plus "),
    ("−", " minus "),
    ("×", " times "),
    ("⋅", " dot "),
    ("·", " dot "),
    ("÷", " divided by "),
    ("+", " plus "),
    ("∜", " fourth root of "),
    ("∛", " cube root of "),
    ("√", " square root of "),
    ("∞", " infinity "),
    ("‰", " per mille "),
    ("½", " one half "),
    ("⅓", " one third "),
    ("⅔", " two thirds "),
    ("¼", " one quarter "),
    ("¾", " three quarters "),
    ("⅕", " one fifth "),
    ("⅖", " two fifths "),
    ("⅗", " three fifths "),
    ("⅘", " four fifths "),
    ("⅙", " one sixth "),
    ("⅚", " five sixths "),
    ("⅛", " one eighth "),
    ("⅜", " three eighths "),
    ("⅝", " five eighths "),
    ("⅞", " seven eighths "),
    # --- Calculus, Analysis & Linear Algebra ---
    ("∭", " triple integral of "),
    ("∬", " double integral of "),
    ("∮", " contour integral of "),
    ("∫", " integral of "),
    ("∑", " summation of "),
    ("∏", " product of "),
    ("∂", " partial derivative of "),
    ("∇", " nabla "),
    ("⊗", " tensor product "),
    ("∘", " composed with "),
    ("‖", " norm "),
    ("⟨", " left angle bracket "),
    ("⟩", " right angle bracket "),
    ("ᵀ", " transpose "),
    ("⁻¹", " inverse "),
    ("‴", " triple prime "),
    ("″", " double prime "),
    ("′", " prime "),
    # --- Geometry & Trigonometry ---
    ("∡", " measured angle "),
    ("∠", " angle "),
    ("△", " triangle "),
    ("□", " square "),
    ("∦", " not parallel to "),
    ("∥", " parallel to "),
    ("⊥", " perpendicular to "),
    ("⊙", " circle "),
    ("°", " degrees "),
    # --- Greek Letters (Math, Physics & Statistics) ---
    ("Δ", " delta "),
    ("∆", " delta "),
    ("Σ", " sigma "),
    ("Ω", " omega "),
    ("Π", " pi "),
    ("Φ", " phi "),
    ("Θ", " theta "),
    ("Λ", " lambda "),
    ("Γ", " gamma "),
    ("Ψ", " psi "),
    ("α", " alpha "),
    ("β", " beta "),
    ("γ", " gamma "),
    ("δ", " delta "),
    ("ε", " epsilon "),
    ("ϵ", " epsilon "),
    ("ζ", " zeta "),
    ("η", " eta "),
    ("θ", " theta "),
    ("κ", " kappa "),
    ("λ", " lambda "),
    ("μ", " mu "),
    ("ν", " nu "),
    ("ξ", " xi "),
    ("π", " pi "),
    ("ρ", " rho "),
    ("σ", " sigma "),
    ("τ", " tau "),
    ("φ", " phi "),
    ("ϕ", " phi "),
    ("χ", " chi "),
    ("ψ", " psi "),
    ("ω", " omega "),
)

_SUPERSCRIPT_TRANS = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿⁱ", "0123456789+-ni")
_SUBSCRIPT_TRANS = str.maketrans("₀₁₂₃₄₅₆₇₈₉⁺⁻ₙᵢⱼₖ", "0123456789+-nijk")


def _clean_brace_block(match: re.Match[str]) -> str:
    """Convert set-brace contents cleanly: empty '{ }' drops, '{x: ...}' / '{x | ...}' says 'such that'."""
    inner = match.group(1).strip()
    if not inner:
        return " "
    # Set-builder notation like {x: x < 10} or {x | x < 10} -> "x such that x < 10"
    inner = re.sub(r"^([A-Za-z])\s*[:|]\s*", r"\1 such that ", inner)
    # Roster lists like {2,4,6} -> "2, 4, 6" so TTS reads individual elements
    inner = re.sub(r",(?=\S)", ", ", inner)
    return f" {inner} "


def _replace_superscript(match: re.Match[str]) -> str:
    exp = match.group(0).translate(_SUPERSCRIPT_TRANS)
    if exp == "2":
        return " squared "
    if exp == "3":
        return " cubed "
    return f" to the power of {exp} "


def _replace_ascii_power(match: re.Match[str]) -> str:
    base, exp = match.group(1), match.group(2)
    if exp == "2":
        return f"{base} squared"
    if exp == "3":
        return f"{base} cubed"
    return f"{base} to the power of {exp}"


def normalize_math_for_speech(text: str) -> str:
    """
    Map mathematical notations across sets, logic, algebra, calculus, geometry,
    trigonometry, statistics, linear algebra, and Greek letters to clean spoken words
    before sending text to edge-tts. Prevents WordBoundary captions from dropping symbols
    (e.g. 'x < 10' -> 'x x 10').
    """
    if not text:
        return text

    out = re.sub(r"\{([^{}]*)\}", _clean_brace_block, text)
    # Remove any unmatched stray curly braces
    out = out.replace("{", " ").replace("}", " ")

    # Vector norm ‖v‖ and absolute value / cardinality pipes |x| or |A ∪ B|
    # (run after set-builder {x | ...} so pipes inside braces become 'such that')
    out = re.sub(r"‖([^‖\n]{1,32})‖", lambda m: f" norm of {m.group(1).strip()} ", out)
    out = re.sub(r"\|([^|\n]{1,32})\|", lambda m: f" modulus of {m.group(1).strip()} ", out)

    # Unicode powers (e.g. x², a³, 10⁻³, 10⁻¹², xⁿ) and subscripts (e.g. x₁, m₂)
    # Replace standalone inverse "⁻¹" (not followed by another superscript digit) first
    out = re.sub(r"⁻¹(?![⁰¹²³⁴⁵⁶⁷⁸⁹])", " inverse ", out)
    out = re.sub(r"[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿⁱ]+", _replace_superscript, out)
    out = re.sub(r"[₀₁₂₃₄₅₆₇₈₉⁺⁻ₙᵢⱼₖ]+", lambda m: f" {m.group(0).translate(_SUBSCRIPT_TRANS)}", out)

    # ASCII exponents like x^2, (a+b)^3, 10^5
    out = re.sub(r"([A-Za-z0-9)])\^(-?[A-Za-z0-9]+)", _replace_ascii_power, out)

    for symbol, spoken in MATH_SPEECH_REPLACEMENTS:
        if symbol in out:
            out = out.replace(symbol, spoken)

    # Collapse extra spaces and tidy spacing around punctuation/parentheses/slashes
    out = re.sub(r"\s+", " ", out).strip()
    out = re.sub(r"\s+([,.;:!?।)/])", r"\1", out)
    out = re.sub(r"\(\s+", "(", out)
    return out or text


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
    """Generate one MP3 clip and optional synced caption JSON with math-safe spoken text."""
    audio_out_path.parent.mkdir(parents=True, exist_ok=True)
    if caption_out_path is not None:
        caption_out_path.parent.mkdir(parents=True, exist_ok=True)

    spoken_text = normalize_math_for_speech(text)
    last_error: Optional[Exception] = None

    for attempt in range(retries + 1):
        try:
            communicate = edge_tts.Communicate(
                text=spoken_text,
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
                cues = [{"start_sec": 0.0, "end_sec": 1.5, "text": spoken_text}]

            caption_payload = {
                "voice": voice,
                "text": text,
                "spoken_text": spoken_text,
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