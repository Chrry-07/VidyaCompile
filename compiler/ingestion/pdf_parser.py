"""
VidyaCompile v2 — PDF Ingestion & Topic Chunking (Person A)
Parses an English academic PDF (e.g., NCERT Class 11 Physics: Laws of Motion)
into structured topic chunks for compile-time AI generation.

BYOC Compliance:
- Raw PDF bytes and extracted textbook images are ONLY used transiently
  in memory/temp storage during compilation and are never copied into bundle.zip.
"""

from __future__ import annotations

import base64
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List

import pymupdf  # PyMuPDF


# Matches NCERT-style numbered headings like "4.1 INTRODUCTION" or "5.4 NEWTON'S SECOND LAW"
SECTION_HEADING_RE = re.compile(r"^(?:\d+\.\d+)\s+[A-Z][A-Za-z0-9\s,'’\-()]{2,80}$")


@dataclass
class ExtractedTopicChunk:
    chunk_id: str
    heading: str
    page_numbers: List[int]
    raw_text: str
    has_equations_hint: bool
    needs_vision_ocr: bool
    page_preview_b64: List[str] = field(default_factory=list)


@dataclass
class ParsedPDFResult:
    chapter_title: str
    page_count: int
    original_pdf_kb: float
    chunks: List[ExtractedTopicChunk]
    total_characters: int
    warnings: List[str] = field(default_factory=list)


def _clean_page_text(text: str) -> str:
    """Remove repetitive page footers, stray whitespace, and hyphenated line breaks."""
    # Fix words broken across lines with hyphens (e.g. "accele-\nration" -> "acceleration")
    text = re.sub(r"-\n([a-z])", r"\1", text)
    lines = []
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        # Skip pure page numbers or NCERT reprint watermarks
        if re.fullmatch(r"\d{1,3}", line):
            continue
        if "reprint" in line.lower() and "ncert" in line.lower():
            continue
        lines.append(line)
    return "\n".join(lines)


def _detect_equations_hint(text: str) -> bool:
    """Quick heuristic to flag chunks that likely contain physics formulas."""
    patterns = [r"=", r"m/s", r"kg", r"\bF\b", r"\bma\b", r"Δ", r"∑", r"θ"]
    return any(re.search(p, text) for p in patterns)


def _render_page_png_base64(page: pymupdf.Page, dpi: int = 120) -> str:
    """Render a low-res PNG of a page only if text extraction is sparse (OCR fallback)."""
    pix = page.get_pixmap(dpi=dpi)
    return base64.b64encode(pix.tobytes("png")).decode("ascii")


def parse_chapter_pdf(
    pdf_path: Path,
    max_chunks: int = 4,
    max_chars_per_chunk: int = 4500,
    sections: str = "",
    title: str = "",
) -> ParsedPDFResult:
    """
    Read a PDF file and split it into clean topic chunks ready for the AI compiler.

    Args:
        pdf_path: Path to the temporary uploaded PDF file.
        max_chunks: Caps chunk count for fast hackathon compile times (default 4 core topics).
        max_chars_per_chunk: Keeps each LLM prompt concise and reliable.
    """
    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    original_pdf_kb = round(pdf_path.stat().st_size / 1024, 2)
    # Open from bytes so corrupt PDFs never leave a locked OS file handle on Windows
    doc = pymupdf.open(stream=pdf_path.read_bytes(), filetype="pdf")

    try:
        page_count = len(doc)
        if page_count == 0:
            raise ValueError("Uploaded PDF has 0 pages.")

        chapter_title = (title or pdf_path.stem).replace("_", " ").replace("-", " ").title()
        raw_sections: List[Dict[str, Any]] = []
        current_section: Dict[str, Any] = {
            "heading": "Chapter Overview",
            "pages": [],
            "lines": [],
            "needs_ocr": False,
            "previews": [],
        }

        for page_idx in range(page_count):
            page = doc[page_idx]
            page_num = page_idx + 1
            cleaned = _clean_page_text(page.get_text("text"))

            # If a page has almost no extractable text (scanned PDF), render PNG for OCR fallback
            sparse_text = len(cleaned) < 80
            preview_b64 = _render_page_png_base64(page) if sparse_text else None

            if page_idx == 0 and cleaned:
                first_lines = [ln for ln in cleaned.splitlines() if len(ln) > 4][:3]
                if first_lines:
                    chapter_title = first_lines[0][:80]

            if sparse_text:
                current_section["pages"].append(page_num)
                current_section["needs_ocr"] = True
                if preview_b64 and len(current_section["previews"]) < 2:
                    current_section["previews"].append(preview_b64)
                continue

            for line in cleaned.splitlines():
                if SECTION_HEADING_RE.match(line):
                    # Save previous section if it has meaningful content
                    if len(" ".join(current_section["lines"])) > 150:
                        raw_sections.append(current_section)
                    current_section = {
                        "heading": line.strip(),
                        "pages": [page_num],
                        "lines": [],
                        "needs_ocr": False,
                        "previews": [],
                    }
                else:
                    if page_num not in current_section["pages"]:
                        current_section["pages"].append(page_num)
                    current_section["lines"].append(line)

        # Append final section
        if current_section["lines"] or current_section["needs_ocr"]:
            raw_sections.append(current_section)

        # Fallback: if the PDF had no numbered headings, group cleanly by every 2 pages
        if len(raw_sections) <= 1 and page_count > 2:
            raw_sections = _fallback_group_by_pages(doc, pages_per_chunk=2)

        # Refuse to let the LLM invent lessons from pages we could not read
        unread = [i + 1 for i in range(page_count) if len(_clean_page_text(doc[i].get_text("text"))) < 80]
        if len(unread) == page_count:
            raise ValueError("No readable text in this PDF. Scanned PDFs are not supported yet.")
        warnings: List[str] = []
        if unread:
            warnings.append(f"Pages with little or no text were skipped: {unread}")

        raw_sections = [sec for sec in raw_sections if sec["lines"]]
        wanted = [w.strip() for w in sections.split(",") if w.strip()]
        if wanted:
            found = {sec["heading"].split()[0]: sec for sec in raw_sections}
            missing = [w for w in wanted if w not in found]
            if missing:
                raise ValueError(f"Sections {missing} not found. Available: {list(found)}")
            raw_sections = [found[w] for w in wanted]
            max_chunks = len(raw_sections)
        elif len(raw_sections) > max_chunks:
            warnings.append(
                "Not compiled (topic limit): " + "; ".join(s["heading"] for s in raw_sections[max_chunks:])
            )
        for sec in raw_sections[:max_chunks]:
            if len("\n".join(sec["lines"])) > max_chars_per_chunk:
                warnings.append(f"Section truncated to {max_chars_per_chunk} characters: {sec['heading']}")

        # Convert into typed chunks (capped to max_chunks for fast compile)
        chunks: List[ExtractedTopicChunk] = []
        total_chars = 0

        for idx, sec in enumerate(raw_sections[:max_chunks], start=1):
            body_text = "\n".join(sec["lines"]).strip()[:max_chars_per_chunk]
            total_chars += len(body_text)
            chunks.append(
                ExtractedTopicChunk(
                    chunk_id=f"topic_{idx}",
                    heading=sec["heading"],
                    page_numbers=sec["pages"],
                    raw_text=body_text,
                    has_equations_hint=_detect_equations_hint(body_text),
                    needs_vision_ocr=sec["needs_ocr"],
                    page_preview_b64=sec["previews"],
                )
            )

        return ParsedPDFResult(
            chapter_title=chapter_title,
            page_count=page_count,
            original_pdf_kb=original_pdf_kb,
            chunks=chunks,
            total_characters=total_chars,
            warnings=warnings,
        )
    finally:
        doc.close()


def _fallback_group_by_pages(doc: pymupdf.Document, pages_per_chunk: int = 2) -> List[Dict[str, Any]]:
    """Fallback splitter when a PDF doesn't follow numbered section headings."""
    grouped: List[Dict[str, Any]] = []
    for start in range(0, len(doc), pages_per_chunk):
        pages = []
        lines = []
        needs_ocr = False
        previews = []
        for idx in range(start, min(start + pages_per_chunk, len(doc))):
            page = doc[idx]
            pages.append(idx + 1)
            cleaned = _clean_page_text(page.get_text("text"))
            if len(cleaned) < 80:
                needs_ocr = True
                if len(previews) < 2:
                    previews.append(_render_page_png_base64(page))
            else:
                lines.append(cleaned)
        grouped.append(
            {
                "heading": f"Section (Pages {pages[0]}–{pages[-1]})",
                "pages": pages,
                "lines": lines,
                "needs_ocr": needs_ocr,
                "previews": previews,
            }
        )
    return grouped


if __name__ == "__main__":
    # Quick built-in self-test: creates a tiny temporary physics PDF, parses it, and deletes it
    import tempfile

    sample_text = (
        "CHAPTER 4: LAWS OF MOTION\n\n"
        "4.1 NEWTON'S FIRST LAW OF MOTION\n"
        "Every body continues to be in its state of rest or of uniform motion in a straight line "
        "unless compelled by some external net force to act otherwise. This property is called inertia.\n"
        "When net force F_net = 0, acceleration a = 0.\n\n"
        "4.2 NEWTON'S SECOND LAW OF MOTION\n"
        "The rate of change of momentum of a body is directly proportional to the applied net force "
        "and takes place in the direction in which the force acts. For constant mass m, F_net = m * a.\n"
        "Example: A 2 kg block pushed with 10 N right and 4 N left has F_net = 6 N and a = 3 m/s^2.\n"
    )

    with tempfile.TemporaryDirectory() as tmp_dir:
        test_pdf = Path(tmp_dir) / "sample_laws_of_motion.pdf"
        demo_doc = pymupdf.open()
        page = demo_doc.new_page()
        page.insert_text((50, 60), sample_text, fontsize=11)
        demo_doc.save(test_pdf)
        demo_doc.close()

        result = parse_chapter_pdf(test_pdf)
        print(f"Title       : {result.chapter_title}")
        print(f"Pages       : {result.page_count} ({result.original_pdf_kb} KB)")
        print(f"Topics found: {len(result.chunks)}")
        for ch in result.chunks:
            print(f"  - [{ch.chunk_id}] {ch.heading} | pages={ch.page_numbers} | eq_hint={ch.has_equations_hint} | chars={len(ch.raw_text)}")