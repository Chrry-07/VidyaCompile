"""
VidyaCompile v2 — Frozen Bundle Data Contract (Person A)
Run this file directly to generate `schema/bundle.schema.json` for Person B:
    python compiler/schemas.py
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


# -----------------------------
# 1. Manifest & Glossary Models
# -----------------------------
class GlossaryItem(BaseModel):
    term_en: str = Field(..., description="Exam-critical English term kept locked in Hindi text")
    meaning_hi: str = Field(..., description="Simple Hindi-English explanation")
    phonetic_en: str = Field(..., description="English phonetic spelling for non-audio learners")
    phonetic_hi: str = Field(..., description="Devanagari pronunciation guide")
    audio_path: str = Field(..., description="Relative path inside bundle.zip, e.g. audio/glossary_inertia.mp3")


class BundleManifest(BaseModel):
    bundle_id: str
    schema_version: str = "2.0.0"
    chapter_title: str
    subject: str = Field(default="Physics", description="Any subject, e.g. Physics, Biology, History, CS, Mathematics")
    grade_level: str = Field(default="General", description="Optional class/level, e.g. Class 11, Undergraduate, Competitive")
    language: str = Field(default="hi", description="Target lesson language: 'hi' (Hindi), 'hi-en' (Hinglish), or 'en' (English)")
    created_at: str
    byoc_notice: str = (
        "Compiled via Bring-Your-Own-Content (BYOC). Contains original transformative "
        "explanations, parametric diagrams, and practice items; no raw copyrighted textbook pages."
    )
    source_attribution: str = "Compiled from user-supplied course material (BYOC)"
    glossary: List[GlossaryItem] = Field(default_factory=list)


# -----------------------------
# 2. Pre-Flight Diagnostic Models
# -----------------------------
class PrerequisiteQuestion(BaseModel):
    question_id: str
    prompt_hi: str
    options: Dict[str, str] = Field(..., description='Map of option keys like {"A": "...", "B": "..."}')
    correct_key: Literal["A", "B", "C", "D"]
    explanation_hi: str


class RefresherCard(BaseModel):
    card_id: str
    title_hi: str
    body_hi: str
    key_takeaway_hi: str


class PrerequisiteModule(BaseModel):
    routing_threshold: int = Field(
        default=2,
        description="Scores below threshold auto-route to Simplified Mode + Refresher Cards",
    )
    diagnostic_questions: List[PrerequisiteQuestion]
    refresher_cards: List[RefresherCard]


# -----------------------------
# 3. Lesson, Equation & Diagram Models
# -----------------------------
class DualModeExplanation(BaseModel):
    simplified_hi: str = Field(..., description="Conversational Hindi (~12-15 words/sentence) with locked English terms")
    exam_ready_hi: str = Field(..., description="Board-exam structured Hindi-English explanation")
    simplified_audio_path: str
    simplified_caption_path: str
    exam_ready_audio_path: str
    exam_ready_caption_path: str
    locked_terms_used: List[str] = Field(default_factory=list)


class EquationStep(BaseModel):
    step_number: int
    expression_latex: str
    explanation_hi: str
    audio_path: str
    caption_path: str


class EquationWalkthrough(BaseModel):
    equation_id: str
    latex: str
    mathml: str
    verbalized_hi: str = Field(..., description="Plain spoken Hindi form so screen readers never read raw LaTeX")
    steps: List[EquationStep]


class DiagramStep(BaseModel):
    step_number: int
    highlight_element_id: str = Field(..., description="SVG element id to highlight in player")
    label_hi: str
    explanation_hi: str
    audio_path: str


class DiagramWalkthrough(BaseModel):
    diagram_id: str
    template_type: Literal[
        "horizontal_block",
        "inclined_plane",
        "pulley",
        "force_vectors",
        "venn_diagram",
        "coordinate_graph",
        "bar_chart",
        "line_chart",
        "timeline",
        "concept_flow",
    ]
    title_hi: str
    aria_description: str = Field(..., description="Full text description for screen readers")
    svg_markup: str = Field(..., description="Deterministic parametric SVG with ARIA title/desc")
    steps: List[DiagramStep]


class WorkedExample(BaseModel):
    example_id: str
    problem_hi: str
    given_values: Dict[str, str]
    solution_steps_hi: List[str]
    final_answer: str
    sympy_expression: str = Field(..., description="Python/SymPy expression used to verify numerical answer")
    sympy_verified: bool = False


# -----------------------------
# 4. Misconception-to-Mastery Models
# -----------------------------
class VerificationQuestion(BaseModel):
    prompt_hi: str
    options: Dict[str, str]
    correct_key: Literal["A", "B", "C", "D"]
    success_feedback_hi: str
    sympy_expression: Optional[str] = None
    sympy_verified: bool = False


class RemediationNode(BaseModel):
    misconception_id: str
    diagnosis_label_en: str
    diagnosis_label_hi: str
    simpler_explanation_hi: str
    audio_path: str
    caption_path: str
    micro_worked_example_hi: str
    verification_question: VerificationQuestion


class QuizOption(BaseModel):
    key: Literal["A", "B", "C", "D"]
    text_hi: str
    is_correct: bool
    misconception_id: Optional[str] = Field(
        default=None,
        description="Must match a key in remediations when is_correct is False",
    )


class DiagnosticQuestion(BaseModel):
    question_id: str
    prompt_hi: str
    options: List[QuizOption]
    sympy_expression: Optional[str] = None
    sympy_verified: bool = False
    remediations: Dict[str, RemediationNode] = Field(default_factory=dict)


class Topic(BaseModel):
    topic_id: str
    title_en: str
    title_hi: str
    explanations: DualModeExplanation
    equations: List[EquationWalkthrough] = Field(default_factory=list)
    diagrams: List[DiagramWalkthrough] = Field(default_factory=list)
    worked_examples: List[WorkedExample] = Field(default_factory=list)
    diagnostic_quizzes: List[DiagnosticQuestion] = Field(default_factory=list)


# -----------------------------
# 5. Summary, Flashcards, Doubt Bank & Lecture Transcript
# -----------------------------
class FormulaItem(BaseModel):
    name_en: str
    latex: str
    meaning_hi: str


class ChapterSummary(BaseModel):
    one_screen_points_hi: List[str]
    formula_sheet: List[FormulaItem]


class Flashcard(BaseModel):
    card_id: str
    front_hi: str
    back_hi: str
    locked_terms: List[str] = Field(default_factory=list)


class DoubtEntry(BaseModel):
    doubt_id: str
    question_hi: str
    keywords: List[str] = Field(..., description="Hindi + English search keywords for offline Fuse.js search")
    answer_hi: str
    related_topic_id: str
    audio_path: str


class TranscriptSegment(BaseModel):
    segment_id: str
    start_sec: float
    end_sec: float
    text_original: str
    text_hi: str
    key_concept: Optional[str] = None


class LessonsDocument(BaseModel):
    prerequisites: PrerequisiteModule
    topics: List[Topic]
    summary: ChapterSummary
    flashcards: List[Flashcard] = Field(default_factory=list)
    doubt_bank: List[DoubtEntry] = Field(default_factory=list)
    transcript_segments: List[TranscriptSegment] = Field(default_factory=list)


# -----------------------------
# 6. Validation Report & Root Contract
# -----------------------------
class ValidationReport(BaseModel):
    sympy_total_checks: int
    sympy_passed_checks: int
    sympy_pass_rate: float
    term_lock_total_checks: int
    term_lock_passed_checks: int
    term_lock_pass_rate: float
    avg_words_per_sentence_simplified: float
    avg_words_per_sentence_exam_ready: float
    compile_time_sec: float
    original_pdf_kb: float
    bundle_zip_kb: float
    audio_total_kb: float
    warnings: List[str] = Field(default_factory=list)


class BundlePackageSchema(BaseModel):
    """Master contract representing the 3 JSON files packaged inside bundle.zip."""
    manifest: BundleManifest
    lessons: LessonsDocument
    validation_report: ValidationReport


def export_json_schema() -> Path:
    root_dir = Path(__file__).resolve().parent.parent
    schema_path = root_dir / "schema" / "bundle.schema.json"
    schema_path.parent.mkdir(parents=True, exist_ok=True)

    schema_dict = BundlePackageSchema.model_json_schema()
    schema_path.write_text(json.dumps(schema_dict, indent=2, ensure_ascii=False), encoding="utf-8")
    return schema_path


if __name__ == "__main__":
    output_file = export_json_schema()
    print(f"Schema generated successfully at: {output_file}")