"""
VidyaCompile v2 — Automated Quality Validation & Teacher Review Exporter (Person A)
Checks:
  1. Terminology-lock consistency (locked English exam terms preserved in Hindi text)
  2. Source-chunk term preservation (key glossary terms from PDF appear in compiled topics)
  3. Misconception tree integrity (every wrong MCQ option maps to a remediation node)
  4. Calibrated readability delta (avg words/sentence: Simplified vs. Exam-Ready)
  5. Exports a teacher-review CSV for human-in-the-loop Responsible AI sign-off
"""

from __future__ import annotations

import csv
import re
from pathlib import Path
from typing import List, Optional, Tuple

from compiler.ingestion.pdf_parser import ParsedPDFResult
from compiler.schemas import GlossaryItem, LessonsDocument, ValidationReport

# Split sentences on Devanagari danda (।), ?, !, newlines, or periods NOT between digits (keeps "9.8" intact)
SENTENCE_SPLIT_RE = re.compile(r"(?:[।?!\n]+|(?<!\d)\.(?!\d))")
WORD_RE = re.compile(r"[^\s,;:\"'()\[\]{}।?!]+")


def _contains_english_term(text: str, term: str) -> bool:
    """Case-insensitive match for an English technical term inside Hindi-English prose."""
    if not term.strip():
        return False
    pattern = re.compile(r"(?<![A-Za-z])" + re.escape(term.strip()) + r"(?![A-Za-z])", re.IGNORECASE)
    return bool(pattern.search(text))


def compute_avg_words_per_sentence(texts: List[str]) -> float:
    """Compute average word count per sentence across Hindi-English passages."""
    sentence_lengths: List[int] = []
    for block in texts:
        if not block or not block.strip():
            continue
        for raw_sentence in SENTENCE_SPLIT_RE.split(block):
            words = WORD_RE.findall(raw_sentence.strip())
            if len(words) >= 2:
                sentence_lengths.append(len(words))
    if not sentence_lengths:
        return 0.0
    return round(sum(sentence_lengths) / len(sentence_lengths), 2)


def verify_term_consistency(
    lessons: LessonsDocument,
    glossary_items: List[GlossaryItem],
    parsed_pdf: Optional[ParsedPDFResult] = None,
) -> Tuple[int, int, List[str]]:
    """
    Validate that locked English exam terms remain intact inside Hindi explanations.
    Returns (total_checks, passed_checks, warnings).
    """
    total = 0
    passed = 0
    warnings: List[str] = []
    master_terms = [g.term_en for g in glossary_items]
    chunk_map = {c.chunk_id: c.raw_text for c in parsed_pdf.chunks} if parsed_pdf else {}

    for topic in lessons.topics:
        combined_text = f"{topic.explanations.simplified_hi}\n{topic.explanations.exam_ready_hi}"
        declared_terms = topic.explanations.locked_terms_used

        # Check 1: Every declared locked term appears in English inside the topic explanations
        if declared_terms:
            for term in declared_terms:
                total += 1
                if _contains_english_term(combined_text, term):
                    passed += 1
                else:
                    warnings.append(
                        f"TermLock [{topic.topic_id}]: declared term '{term}' not found verbatim in explanations."
                    )
        else:
            # Fallback check: at least one master glossary term stays in English
            total += 1
            if any(_contains_english_term(combined_text, t) for t in master_terms):
                passed += 1
            else:
                warnings.append(
                    f"TermLock [{topic.topic_id}]: no master glossary English terms found in explanations."
                )

        # Check 2: If raw PDF chunk is available, verify glossary terms seen in the PDF stayed intact
        source_text = chunk_map.get(topic.topic_id, "")
        if source_text:
            source_terms = [t for t in master_terms if _contains_english_term(source_text, t)]
            topic_all_text = " ".join(
                [
                    combined_text,
                    topic.title_hi,
                    " ".join(ex.problem_hi for ex in topic.worked_examples),
                ]
            )
            for term in source_terms:
                total += 1
                if _contains_english_term(topic_all_text, term):
                    passed += 1
                else:
                    warnings.append(
                        f"SourceGrounding [{topic.topic_id}]: glossary term '{term}' from PDF missing in compiled topic."
                    )

    return total, passed, warnings


def verify_misconception_integrity(lessons: LessonsDocument) -> List[str]:
    """Ensure every wrong quiz option maps to a complete remediation node."""
    warnings: List[str] = []
    for topic in lessons.topics:
        for quiz in topic.diagnostic_quizzes:
            for opt in quiz.options:
                if opt.is_correct:
                    continue
                if not opt.misconception_id:
                    warnings.append(
                        f"Misconception [{quiz.question_id}/{opt.key}]: wrong option missing misconception_id."
                    )
                elif opt.misconception_id not in quiz.remediations:
                    warnings.append(
                        f"Misconception [{quiz.question_id}/{opt.key}]: '{opt.misconception_id}' missing from remediations."
                    )
                else:
                    vq = quiz.remediations[opt.misconception_id].verification_question
                    if not vq.prompt_hi.strip() or vq.correct_key not in vq.options:
                        warnings.append(
                            f"Misconception [{quiz.question_id}/{opt.misconception_id}]: incomplete verification question."
                        )
    return warnings


def build_validation_report(
    lessons: LessonsDocument,
    glossary_items: List[GlossaryItem],
    sympy_stats: Tuple[int, int, List[str]],
    original_pdf_kb: float,
    bundle_zip_kb: float,
    audio_total_kb: float,
    compile_time_sec: float,
    parsed_pdf: Optional[ParsedPDFResult] = None,
    extra_warnings: Optional[List[str]] = None,
) -> ValidationReport:
    """Assemble the complete ValidationReport written to validation_report.json."""
    sym_total, sym_passed, sym_warnings = sympy_stats
    term_total, term_passed, term_warnings = verify_term_consistency(
        lessons=lessons,
        glossary_items=glossary_items,
        parsed_pdf=parsed_pdf,
    )
    misc_warnings = verify_misconception_integrity(lessons)

    simplified_blocks = [t.explanations.simplified_hi for t in lessons.topics]
    exam_ready_blocks = [t.explanations.exam_ready_hi for t in lessons.topics]

    avg_simp = compute_avg_words_per_sentence(simplified_blocks)
    avg_exam = compute_avg_words_per_sentence(exam_ready_blocks)

    warnings: List[str] = []
    warnings.extend(sym_warnings)
    warnings.extend(term_warnings)
    warnings.extend(misc_warnings)
    if extra_warnings:
        warnings.extend(extra_warnings)

    if avg_simp > 0 and avg_exam > 0 and avg_simp > avg_exam:
        warnings.append(
            f"Readability: Simplified ({avg_simp} words/sentence) is longer than Exam-Ready ({avg_exam})."
        )

    sym_rate = round((sym_passed / sym_total) * 100, 1) if sym_total > 0 else 0.0
    term_rate = round((term_passed / term_total) * 100, 1) if term_total > 0 else 0.0

    return ValidationReport(
        sympy_total_checks=sym_total,
        sympy_passed_checks=sym_passed,
        sympy_pass_rate=sym_rate,
        term_lock_total_checks=term_total,
        term_lock_passed_checks=term_passed,
        term_lock_pass_rate=term_rate,
        avg_words_per_sentence_simplified=avg_simp,
        avg_words_per_sentence_exam_ready=avg_exam,
        compile_time_sec=round(compile_time_sec, 2),
        original_pdf_kb=round(original_pdf_kb, 2),
        bundle_zip_kb=round(bundle_zip_kb, 2),
        audio_total_kb=round(audio_total_kb, 2),
        warnings=warnings,
    )


def export_teacher_review_csv(lessons: LessonsDocument, output_path: Path) -> Path:
    """
    Export sampled misconception mappings and paired verification questions to a
    UTF-8-with-BOM CSV so Excel displays Hindi Devanagari cleanly for teacher review.
    """
    output_path.parent.mkdir(parents=True, exist_ok=True)
    headers = [
        "topic_id",
        "question_id",
        "question_prompt_hi",
        "wrong_option_key",
        "wrong_option_text_hi",
        "misconception_id",
        "diagnosis_label_en",
        "diagnosis_label_hi",
        "simpler_explanation_hi",
        "micro_worked_example_hi",
        "verification_prompt_hi",
        "verification_correct_key",
        "sympy_verified",
        "teacher_physics_ok (Y/N)",
        "teacher_hindi_natural_ok (Y/N)",
        "teacher_notes",
    ]

    with output_path.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(headers)
        for topic in lessons.topics:
            for quiz in topic.diagnostic_quizzes:
                for opt in quiz.options:
                    if opt.is_correct or not opt.misconception_id:
                        continue
                    rem = quiz.remediations.get(opt.misconception_id)
                    if not rem:
                        continue
                    vq = rem.verification_question
                    writer.writerow(
                        [
                            topic.topic_id,
                            quiz.question_id,
                            quiz.prompt_hi,
                            opt.key,
                            opt.text_hi,
                            rem.misconception_id,
                            rem.diagnosis_label_en,
                            rem.diagnosis_label_hi,
                            rem.simpler_explanation_hi,
                            rem.micro_worked_example_hi,
                            vq.prompt_hi,
                            vq.correct_key,
                            "YES" if vq.sympy_verified else "NO",
                            "",
                            "",
                            "",
                        ]
                    )
    return output_path


if __name__ == "__main__":
    # Built-in self-test using the mock package (no API call needed)
    from compiler.build_mock_bundle import build_sample_package
    from compiler.neuro_symbolic.math_verifier import verify_lessons_math

    sample_pkg, _ = build_sample_package()
    sym_stats = verify_lessons_math(sample_pkg.lessons)
    report = build_validation_report(
        lessons=sample_pkg.lessons,
        glossary_items=sample_pkg.manifest.glossary,
        sympy_stats=sym_stats,
        original_pdf_kb=1420.0,
        bundle_zip_kb=sample_pkg.validation_report.bundle_zip_kb,
        audio_total_kb=sample_pkg.validation_report.audio_total_kb,
        compile_time_sec=12.4,
    )
    csv_out = Path(__file__).resolve().parent.parent.parent / "docs" / "teacher_review_sample.csv"
    export_teacher_review_csv(sample_pkg.lessons, csv_out)

    print("Validation Report self-test:")
    print(report.model_dump_json(indent=2))
    print(f"\nTeacher review CSV written to: {csv_out}")