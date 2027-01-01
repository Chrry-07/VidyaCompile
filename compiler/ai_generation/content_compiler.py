"""
VidyaCompile v2 — Terminology-Locked Hindi Content Compiler (Person A)
Converts parsed PDF topic chunks (+ optional Tier 1 lecture transcript segments)
into a complete, Pydantic-validated LessonsDocument, wiring in:
  - Locked English exam terms inside natural spoken Hindi (Devanagari)
  - Parametric Accessible SVGs (Step 4)
  - SymPy Physics Verification (Step 4)
  - Precomputed Misconception-to-Mastery remediation trees & paired questions
  - Complete TTS job list for Step 6 bundling
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from compiler.ai_generation.llm_client import call_llm_json
from compiler.ingestion.lecture_stt import RawTranscriptSegment
from compiler.ingestion.pdf_parser import ExtractedTopicChunk, ParsedPDFResult
from compiler.neuro_symbolic.math_verifier import verify_lessons_math, verify_math_answer
from compiler.neuro_symbolic.svg_generator import render_parametric_diagram
from compiler.schemas import (
    ChapterSummary,
    DiagnosticQuestion,
    DiagramStep,
    DiagramWalkthrough,
    DoubtEntry,
    DualModeExplanation,
    EquationStep,
    EquationWalkthrough,
    Flashcard,
    FormulaItem,
    GlossaryItem,
    LessonsDocument,
    PrerequisiteModule,
    PrerequisiteQuestion,
    QuizOption,
    RefresherCard,
    RemediationNode,
    Topic,
    TranscriptSegment,
    VerificationQuestion,
    WorkedExample,
)

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_GLOSSARY_PATH = ROOT_DIR / "samples" / "glossary_hi.json"
VALID_KEYS = ("A", "B", "C", "D")


def load_glossary(glossary_path: Path = DEFAULT_GLOSSARY_PATH) -> List[GlossaryItem]:
    raw = json.loads(glossary_path.read_text(encoding="utf-8"))
    return [GlossaryItem(**item) for item in raw]


def _slugify(value: str, fallback: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_]+", "_", value.strip().lower()).strip("_")
    return slug[:40] if slug else fallback


def _safe_key(val: Any, default: str = "A") -> str:
    k = str(val or default).strip().upper()[:1]
    return k if k in VALID_KEYS else default


def _normalize_option_dict(raw_opts: Any) -> Dict[str, str]:
    """Ensure simple MCQ options are always a clean {"A": ..., "B": ..., "C": ..., "D": ...} dict."""
    if isinstance(raw_opts, dict):
        result = {}
        for k in VALID_KEYS:
            if k in raw_opts:
                result[k] = str(raw_opts[k])
        if len(result) >= 2:
            return result
    if isinstance(raw_opts, list):
        return {VALID_KEYS[i]: str(item) for i, item in enumerate(raw_opts[:4])}
    return {"A": "विकल्प A", "B": "विकल्प B", "C": "विकल्प C", "D": "विकल्प D"}


class ContentError(ValueError):
    """Generated content is unusable and must be regenerated."""


def _text(data: Any, key: str) -> str:
    value = data.get(key) if isinstance(data, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise ContentError(f"missing text field '{key}'")
    return value.strip()


def _strict_options(raw_opts: Any, correct_key: Any) -> Tuple[Dict[str, str], str]:
    if not isinstance(raw_opts, dict) or set(raw_opts) != set(VALID_KEYS):
        raise ContentError("options must have exactly the keys A, B, C, D")
    opts = {k: str(raw_opts[k]).strip() for k in VALID_KEYS}
    if not all(opts.values()) or len(set(opts.values())) != 4:
        raise ContentError("options must be non-empty and different")
    if correct_key not in VALID_KEYS:
        raise ContentError("correct_key must be A, B, C or D")
    return opts, correct_key


def _check_math(expression: Any, answer: str, where: str) -> None:
    if expression:
        result = verify_math_answer(str(expression), answer)
        if not result.passed:
            raise ContentError(f"{where}: {result.reason}")


def _validate_topic_json(raw: Dict[str, Any]) -> None:
    """Raise ContentError rather than ship a wrong or placeholder quiz."""
    _text(raw, "simplified_hi")
    _text(raw, "exam_ready_hi")

    example = raw.get("worked_example")
    if isinstance(example, dict) and example.get("problem_hi"):
        _check_math(example.get("sympy_expression"), _text(example, "final_answer"), "worked_example")

    quiz = raw.get("diagnostic_quiz")
    _text(quiz, "prompt_hi")
    options = quiz.get("options")
    if not isinstance(options, list) or len(options) != 4 or not all(isinstance(o, dict) for o in options):
        raise ContentError("diagnostic_quiz needs exactly 4 options")
    if sorted(str(o.get("key")) for o in options) != list(VALID_KEYS):
        raise ContentError("diagnostic_quiz option keys must be A, B, C, D")
    if len({_text(o, "text_hi") for o in options}) != 4:
        raise ContentError("diagnostic_quiz options must be different")
    correct = [o for o in options if o.get("is_correct") is True]
    if len(correct) != 1:
        raise ContentError("diagnostic_quiz needs exactly one option with is_correct=true")
    _check_math(quiz.get("sympy_expression"), correct[0]["text_hi"], "diagnostic_quiz")

    remediations = quiz.get("remediations") if isinstance(quiz.get("remediations"), dict) else {}
    seen = set()
    for option in options:
        if option.get("is_correct") is True:
            continue
        mid = _slugify(_text(option, "misconception_id"), "")
        if mid in seen:
            raise ContentError("each wrong option needs its own misconception_id")
        seen.add(mid)
        rem = remediations.get(option["misconception_id"])
        for key in ("diagnosis_label_en", "diagnosis_label_hi", "simpler_explanation_hi", "micro_worked_example_hi"):
            _text(rem, key)
        question = rem.get("verification_question")
        _text(question, "prompt_hi")
        _text(question, "success_feedback_hi")
        opts, key = _strict_options(question.get("options"), question.get("correct_key"))
        _check_math(question.get("sympy_expression"), opts[key], "verification_question")


def _call_validated(system_prompt: str, user_prompt: str, validate, attempts: int = 3) -> Any:
    """Call the LLM until validate() accepts the reply, telling it what was wrong."""
    prompt, error = user_prompt, None
    for _ in range(attempts):
        raw = call_llm_json(system_prompt=system_prompt, user_prompt=prompt, max_tokens=4096)
        try:
            return raw, validate(raw)
        except (ContentError, ValueError, TypeError, KeyError, AttributeError) as exc:
            error = exc
            prompt = f"{user_prompt}\n\nYour previous JSON was rejected: {exc}. Fix that and return the full JSON again."
    raise ContentError(f"LLM output still invalid after {attempts} attempts: {error}")


def _fallback_mathml(latex: str) -> str:
    """Guarantee a valid MathML tag even if the LLM omits one."""
    escaped = latex.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return f'<math xmlns="http://www.w3.org/1998/Math/MathML"><mtext>{escaped}</mtext></math>'


# ---------------------------------------------------------------------------
# 1. Compile One Topic Chunk -> Validated Topic + TTS Jobs
# ---------------------------------------------------------------------------
TOPIC_SYSTEM_PROMPT = """You are VidyaCompile, an expert Class 11 Indian Physics teacher compiling offline Hindi-English study bundles for regional-medium students.

STRICT PEDAGOGICAL & FORMATTING RULES:
1. Language: Write natural, conversational spoken Hindi in Devanagari script (polite 'आप' form).
2. TERMINOLOGY LOCK: NEVER translate these exam-critical English terms into formal Hindi. Keep them written in English script inside your Hindi sentences:
   {locked_terms}
3. BYOC ORIGINALITY: Write original explanations, original numerical examples, and original quiz questions. Do NOT copy raw textbook paragraphs verbatim.
4. Calibrated Reading Levels:
   - `simplified_hi`: Short sentences (~10–15 words each), everyday Indian analogy (bus, cricket, bicycle, tug-of-war).
   - `exam_ready_hi`: Structured board-exam style explanation using precise locked English keywords.
5. Parametric Diagram: Do NOT write raw SVG. Output ONLY `template_type` (one of: "horizontal_block", "inclined_plane", "pulley", "force_vectors") and numeric `params`.
6. SymPy Verifiable Math: Every numerical worked example, numerical diagnostic quiz, and numerical verification question MUST include a valid Python/SymPy arithmetic expression in `sympy_expression` (e.g. "(20 - 8) / 4") whose numeric result matches the correct answer. For purely conceptual questions, set `sympy_expression` to null.
7. Misconception-to-Mastery: In `diagnostic_quizzes`, EVERY wrong option (is_correct=false) MUST have a unique snake_case `misconception_id` that exists as a key inside `remediations`, with a simpler Hindi remediation, a micro worked example, and a paired isomorphic `verification_question` (same concept, new numbers/scenario).

Return ONLY a valid JSON object matching the exact structure requested by the user."""


def compile_topic_chunk(
    chunk: ExtractedTopicChunk,
    locked_terms: List[str],
) -> Tuple[Topic, List[Dict[str, Any]]]:
    """Compile one PDF topic chunk into a Pydantic-validated Topic + audio job specs."""
    system_prompt = TOPIC_SYSTEM_PROMPT.format(locked_terms=", ".join(locked_terms))

    user_prompt = f"""Compile this Physics section into ONE complete VidyaCompile Topic JSON object.

SECTION HEADING: {chunk.heading}
TOPIC ID: {chunk.chunk_id}

SOURCE NOTES (for conceptual accuracy only — rewrite originally in Hindi-English):
{chunk.raw_text}

Return a single JSON object with these EXACT keys:
{{
  "title_en": "Short English topic title",
  "title_hi": "Hindi-English topic title keeping key English terms",
  "simplified_hi": "4-6 short sentences (~10-15 words each) in spoken Hindi with an everyday analogy and locked English terms",
  "exam_ready_hi": "3-5 exam-ready sentences in Hindi keeping locked English exam terms",
  "locked_terms_used": ["Inertia", "Net Force"],
  "equation": {{
    "latex": "F_{{\\\\text{{net}}}} = m \\\\cdot a",
    "mathml": "<math xmlns='http://www.w3.org/1998/Math/MathML'><msub><mi>F</mi><mtext>net</mtext></msub><mo>=</mo><mi>m</mi><mi>a</mi></math>",
    "verbalized_hi": "Plain spoken Hindi pronunciation of the equation (no LaTeX symbols)",
    "steps": [
      {{"step_number": 1, "expression_latex": "...", "explanation_hi": "..."}},
      {{"step_number": 2, "expression_latex": "...", "explanation_hi": "..."}}
    ]
  }},
  "diagram": {{
    "template_type": "horizontal_block",
    "title_hi": "Hindi-English diagram title",
    "params": {{"mass_kg": 4, "force_right_n": 20, "force_left_n": 8, "friction_n": 0}},
    "steps": [
      {{"step_number": 1, "highlight_element_id": "block", "label_hi": "...", "explanation_hi": "..."}},
      {{"step_number": 2, "highlight_element_id": "force-right", "label_hi": "...", "explanation_hi": "..."}},
      {{"step_number": 3, "highlight_element_id": "force-net", "label_hi": "...", "explanation_hi": "..."}}
    ]
  }},
  "worked_example": {{
    "problem_hi": "Original numerical problem in Hindi-English",
    "given_values": {{"m": "4 kg", "F1": "20 N", "F2": "8 N"}},
    "solution_steps_hi": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
    "final_answer": "3 m/s²",
    "sympy_expression": "(20 - 8) / 4"
  }},
  "diagnostic_quiz": {{
    "prompt_hi": "Original numerical or conceptual MCQ in Hindi-English",
    "sympy_expression": "(10 - 4) / 2",
    "options": [
      {{"key": "A", "text_hi": "Correct answer", "is_correct": true, "misconception_id": null}},
      {{"key": "B", "text_hi": "Plausible wrong answer 1", "is_correct": false, "misconception_id": "wrong_reason_1"}},
      {{"key": "C", "text_hi": "Plausible wrong answer 2", "is_correct": false, "misconception_id": "wrong_reason_2"}},
      {{"key": "D", "text_hi": "Plausible wrong answer 3", "is_correct": false, "misconception_id": "wrong_reason_3"}}
    ],
    "remediations": {{
      "wrong_reason_1": {{
        "diagnosis_label_en": "Short English error diagnosis",
        "diagnosis_label_hi": "Short Hindi diagnosis of the mistake",
        "simpler_explanation_hi": "2-3 warm, simpler sentences in Hindi fixing this exact misconception",
        "micro_worked_example_hi": "Tiny 1-2 line numerical/conceptual example in Hindi",
        "verification_question": {{
          "prompt_hi": "Paired verification MCQ testing the same concept with new numbers",
          "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}},
          "correct_key": "B",
          "success_feedback_hi": "Encouraging Hindi confirmation showing why it is right",
          "sympy_expression": "(20 - 5) / 5"
        }}
      }}
    }}
  }}
}}

Diagram params reference by template_type:
- "horizontal_block": {{"mass_kg", "force_right_n", "force_left_n", "friction_n"}} -> ids: block, force-right, force-left, force-net
- "inclined_plane": {{"mass_kg", "angle_deg", "friction_n"}} -> ids: incline, block, force-normal, force-gravity, force-friction, force-net
- "pulley": {{"mass1_kg", "mass2_kg"}} -> ids: pulley-wheel, mass-1, mass-2, force-tension, force-weight, force-net
- "force_vectors": {{"label", "right_n", "left_n", "up_n", "down_n"}} -> ids: block, force-up, force-down, force-right, force-left, force-net

Make sure EVERY wrong option's `misconception_id` has a complete entry in `remediations`!"""

    def _validate(data: Dict[str, Any]) -> None:
        _validate_topic_json(data)
        diagram = data.get("diagram")
        if isinstance(diagram, dict):  # rejects zero or negative masses
            params = diagram.get("params") if isinstance(diagram.get("params"), dict) else {}
            render_parametric_diagram(str(diagram.get("template_type")), params)

    raw, _ = _call_validated(system_prompt, user_prompt, _validate)
    tid = chunk.chunk_id
    tts_jobs: List[Dict[str, Any]] = []

    # --- A. Dual-mode explanations ---
    simplified_hi = str(raw.get("simplified_hi", "")).strip() or "इस topic में हम basic concepts समझेंगे।"
    exam_ready_hi = str(raw.get("exam_ready_hi", "")).strip() or simplified_hi

    simp_audio = f"audio/{tid}_simplified.mp3"
    simp_cap = f"captions/{tid}_simplified.json"
    exam_audio = f"audio/{tid}_exam_ready.mp3"
    exam_cap = f"captions/{tid}_exam_ready.json"

    tts_jobs.append({"text": simplified_hi, "audio_rel": simp_audio, "caption_rel": simp_cap})
    tts_jobs.append({"text": exam_ready_hi, "audio_rel": exam_audio, "caption_rel": exam_cap})

    explanations = DualModeExplanation(
        simplified_hi=simplified_hi,
        exam_ready_hi=exam_ready_hi,
        simplified_audio_path=simp_audio,
        simplified_caption_path=simp_cap,
        exam_ready_audio_path=exam_audio,
        exam_ready_caption_path=exam_cap,
        locked_terms_used=[str(t) for t in raw.get("locked_terms_used", [])],
    )

    # --- B. Equation walkthrough ---
    equations: List[EquationWalkthrough] = []
    eq_raw = raw.get("equation")
    if isinstance(eq_raw, dict) and eq_raw.get("latex"):
        eq_steps: List[EquationStep] = []
        for idx, st in enumerate(eq_raw.get("steps", [])[:4], start=1):
            st_expl = str(st.get("explanation_hi", "")).strip()
            st_audio = f"audio/{tid}_eq_step{idx}.mp3"
            st_cap = f"captions/{tid}_eq_step{idx}.json"
            if st_expl:
                tts_jobs.append({"text": st_expl, "audio_rel": st_audio, "caption_rel": st_cap})
            eq_steps.append(
                EquationStep(
                    step_number=idx,
                    expression_latex=str(st.get("expression_latex", eq_raw["latex"])),
                    explanation_hi=st_expl or "इस step को ध्यान से देखें।",
                    audio_path=st_audio,
                    caption_path=st_cap,
                )
            )
        latex_str = str(eq_raw["latex"])
        mathml_str = str(eq_raw.get("mathml", "")).strip()
        if "<math" not in mathml_str:
            mathml_str = _fallback_mathml(latex_str)
        equations.append(
            EquationWalkthrough(
                equation_id=f"{tid}_eq1",
                latex=latex_str,
                mathml=mathml_str,
                verbalized_hi=str(eq_raw.get("verbalized_hi", "")).strip() or latex_str,
                steps=eq_steps,
            )
        )

    # --- C. Deterministic Parametric SVG Diagram (Step 4) ---
    diagrams: List[DiagramWalkthrough] = []
    diag_raw = raw.get("diagram")
    if isinstance(diag_raw, dict):
        ttype = str(diag_raw.get("template_type", "horizontal_block"))
        if ttype not in ("horizontal_block", "inclined_plane", "pulley", "force_vectors"):
            ttype = "horizontal_block"
        params = diag_raw.get("params") if isinstance(diag_raw.get("params"), dict) else {}
        diag_title = str(diag_raw.get("title_hi", f"{chunk.heading} Diagram"))
        generated_svg = render_parametric_diagram(ttype, params, title_hi=diag_title)

        diag_steps: List[DiagramStep] = []
        raw_dsteps = diag_raw.get("steps", []) if isinstance(diag_raw.get("steps"), list) else []
        for idx, dst in enumerate(raw_dsteps[:4], start=1):
            elem_id = str(dst.get("highlight_element_id", ""))
            if elem_id not in generated_svg.element_ids:
                elem_id = generated_svg.element_ids[(idx - 1) % len(generated_svg.element_ids)]
            d_expl = str(dst.get("explanation_hi", "")).strip() or generated_svg.aria_description
            d_audio = f"audio/{tid}_diag_step{idx}.mp3"
            tts_jobs.append({"text": d_expl, "audio_rel": d_audio, "caption_rel": None})
            diag_steps.append(
                DiagramStep(
                    step_number=idx,
                    highlight_element_id=elem_id,
                    label_hi=str(dst.get("label_hi", f"Step {idx}")),
                    explanation_hi=d_expl,
                    audio_path=d_audio,
                )
            )
        diagrams.append(
            DiagramWalkthrough(
                diagram_id=f"{tid}_diag1",
                template_type=generated_svg.template_type,  # type: ignore[arg-type]
                title_hi=diag_title,
                aria_description=generated_svg.aria_description,
                svg_markup=generated_svg.svg_markup,
                steps=diag_steps,
            )
        )

    # --- D. Worked example ---
    worked_examples: List[WorkedExample] = []
    ex_raw = raw.get("worked_example")
    if isinstance(ex_raw, dict) and ex_raw.get("problem_hi"):
        given_raw = ex_raw.get("given_values")
        given_dict = (
            {str(k): str(v) for k, v in given_raw.items()}
            if isinstance(given_raw, dict)
            else {}
        )
        worked_examples.append(
            WorkedExample(
                example_id=f"{tid}_ex1",
                problem_hi=str(ex_raw["problem_hi"]),
                given_values=given_dict,
                solution_steps_hi=[str(s) for s in ex_raw.get("solution_steps_hi", [])],
                final_answer=str(ex_raw.get("final_answer", "")),
                sympy_expression=str(ex_raw.get("sympy_expression") or ""),
                sympy_verified=False,
            )
        )

    # --- E. Diagnostic Quiz + Misconception-to-Mastery Tree ---
    diagnostic_quizzes: List[DiagnosticQuestion] = []
    qz_raw = raw.get("diagnostic_quiz")
    if isinstance(qz_raw, dict) and qz_raw.get("prompt_hi"):
        raw_options = qz_raw.get("options", [])
        raw_rems = qz_raw.get("remediations", {}) if isinstance(qz_raw.get("remediations"), dict) else {}

        quiz_options: List[QuizOption] = []
        remediations: Dict[str, RemediationNode] = {}
        has_correct = False

        for idx, opt in enumerate(raw_options[:4]):
            okey = _safe_key(opt.get("key"), VALID_KEYS[idx])
            is_corr = bool(opt.get("is_correct", False))
            if is_corr:
                has_correct = True
                m_id = None
            else:
                m_id = _slugify(str(opt.get("misconception_id") or f"misconception_{okey}"), f"misconception_{okey}")

            quiz_options.append(
                QuizOption(
                    key=okey,  # type: ignore[arg-type]
                    text_hi=str(opt.get("text_hi", f"Option {okey}")),
                    is_correct=is_corr,
                    misconception_id=m_id,
                )
            )

        # Ensure EVERY wrong option has a matching RemediationNode
        for opt in quiz_options:
            if opt.is_correct or not opt.misconception_id:
                continue
            mid = opt.misconception_id
            original_id = next(o["misconception_id"] for o in raw_options if str(o.get("key")) == opt.key)
            rem_data = raw_rems.get(original_id) or {}
            if not isinstance(rem_data, dict):
                rem_data = {}

            simpler_rem_hi = str(
                rem_data.get("simpler_explanation_hi")
                or "इस विकल्प में concept को थोड़ा अलग समझ लिया गया है। आइए इसे फिर से आसान भाषा में देखें।"
            ).strip()
            rem_audio = f"audio/{tid}_rem_{mid}.mp3"
            rem_cap = f"captions/{tid}_rem_{mid}.json"
            tts_jobs.append({"text": simpler_rem_hi, "audio_rel": rem_audio, "caption_rel": rem_cap})

            vq_raw = rem_data.get("verification_question") if isinstance(rem_data.get("verification_question"), dict) else {}
            vq_options = _normalize_option_dict(vq_raw.get("options"))
            vq_correct = _safe_key(vq_raw.get("correct_key"), "A")
            if vq_correct not in vq_options:
                vq_correct = next(iter(vq_options.keys()))

            remediations[mid] = RemediationNode(
                misconception_id=mid,
                diagnosis_label_en=str(rem_data.get("diagnosis_label_en") or "Conceptual mismatch in applying the law"),
                diagnosis_label_hi=str(rem_data.get("diagnosis_label_hi") or "यहाँ concept लागू करने में छोटी गलती हुई है"),
                simpler_explanation_hi=simpler_rem_hi,
                audio_path=rem_audio,
                caption_path=rem_cap,
                micro_worked_example_hi=str(
                    rem_data.get("micro_worked_example_hi")
                    or "मिनी उदाहरण: हमेशा पहले Net Force निकालें, फिर formula में मान रखें।"
                ),
                verification_question=VerificationQuestion(
                    prompt_hi=str(vq_raw.get("prompt_hi") or "जाँच सवाल: सही उत्तर चुनकर अपनी समझ पक्की करें।"),
                    options=vq_options,
                    correct_key=vq_correct,  # type: ignore[arg-type]
                    success_feedback_hi=str(vq_raw.get("success_feedback_hi") or "बहुत बढ़िया! अब यह concept बिलकुल साफ हो गया।"),
                    sympy_expression=(str(vq_raw["sympy_expression"]) if vq_raw.get("sympy_expression") else None),
                    sympy_verified=False,
                ),
            )

        diagnostic_quizzes.append(
            DiagnosticQuestion(
                question_id=f"{tid}_q1",
                prompt_hi=str(qz_raw["prompt_hi"]),
                options=quiz_options,
                sympy_expression=(str(qz_raw["sympy_expression"]) if qz_raw.get("sympy_expression") else None),
                sympy_verified=False,
                remediations=remediations,
            )
        )

    topic = Topic(
        topic_id=tid,
        title_en=str(raw.get("title_en") or chunk.heading),
        title_hi=str(raw.get("title_hi") or chunk.heading),
        explanations=explanations,
        equations=equations,
        diagrams=diagrams,
        worked_examples=worked_examples,
        diagnostic_quizzes=diagnostic_quizzes,
    )
    return topic, tts_jobs


# ---------------------------------------------------------------------------
# 2. Compile Chapter Extras (Prerequisites, Summary, Flashcards, Doubts, Transcript)
# ---------------------------------------------------------------------------
EXTRAS_SYSTEM_PROMPT = """You are VidyaCompile, building the adaptive wrap-around study kit for an offline Hindi-English Class 11 Physics chapter bundle.

STRICT RULES:
1. Write natural spoken Hindi in Devanagari (polite 'आप' form).
2. TERMINOLOGY LOCK: Keep these English exam terms in English script: {locked_terms}.
3. Every Doubt Bank entry must include BOTH Hindi and English search keywords so offline Fuse.js search finds it whether a student searches in English or Hindi.
4. Return ONLY valid JSON."""


def compile_chapter_extras(
    chapter_title: str,
    topics: List[Topic],
    locked_terms: List[str],
    raw_transcripts: List[RawTranscriptSegment],
) -> Tuple[
    PrerequisiteModule,
    ChapterSummary,
    List[Flashcard],
    List[DoubtEntry],
    List[TranscriptSegment],
    List[Dict[str, Any]],
]:
    """Generate chapter-wide prerequisites, summary, flashcards, doubt bank, and Hindi transcripts."""
    system_prompt = EXTRAS_SYSTEM_PROMPT.format(locked_terms=", ".join(locked_terms))

    topic_overview = "\n".join(
        f"- [{t.topic_id}] {t.title_en}: {t.explanations.exam_ready_hi[:260]}"
        for t in topics
    )
    transcript_block = (
        json.dumps(
            [
                {
                    "segment_id": s.segment_id,
                    "start_sec": s.start_sec,
                    "end_sec": s.end_sec,
                    "text_original": s.text_original,
                }
                for s in raw_transcripts[:20]
            ],
            ensure_ascii=False,
        )
        if raw_transcripts
        else "[]"
    )

    user_prompt = f"""Chapter: {chapter_title}

Compiled Topics:
{topic_overview}

Optional Raw Lecture Transcript Segments (translate each to Hindi-English keeping locked terms if non-empty):
{transcript_block}

Return a single JSON object with these EXACT keys:
{{
  "prerequisites": {{
    "diagnostic_questions": [
      {{
        "question_id": "pre_q1",
        "prompt_hi": "Basic prerequisite MCQ testing prior knowledge",
        "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}},
        "correct_key": "A",
        "explanation_hi": "1-line Hindi explanation"
      }}
    ],
    "refresher_cards": [
      {{
        "card_id": "ref_1",
        "title_hi": "Short title",
        "body_hi": "2-sentence quick refresher in Hindi-English",
        "key_takeaway_hi": "1 bold takeaway line"
      }}
    ]
  }},
  "summary": {{
    "one_screen_points_hi": ["Bullet 1", "Bullet 2", "Bullet 3", "Bullet 4"],
    "formula_sheet": [
      {{"name_en": "Newton's Second Law", "latex": "F_{{\\\\text{{net}}}} = m \\\\cdot a", "meaning_hi": "..."}}
    ]
  }},
  "flashcards": [
    {{"card_id": "fc_1", "front_hi": "Quick active-recall question", "back_hi": "Concise answer", "locked_terms": ["Inertia"]}}
  ],
  "doubt_bank": [
    {{
      "doubt_id": "doubt_1",
      "question_hi": "Common 'Wait, why...?' student doubt in Hindi-English",
      "keywords": ["inertia", "force", "moving", "बल", "इनर्शिया"],
      "answer_hi": "Clear 2-sentence answer in Hindi-English",
      "related_topic_id": "{topics[0].topic_id if topics else 'topic_1'}"
    }}
  ],
  "transcript_segments": [
    {{
      "segment_id": "tr_1",
      "start_sec": 0.0,
      "end_sec": 12.0,
      "text_original": "...",
      "text_hi": "Natural Hindi-English translation keeping locked English terms",
      "key_concept": "Inertia"
    }}
  ]
}}

Counts required:
- 3 prerequisite diagnostic_questions and 2 refresher_cards
- 4-5 summary bullets and 3 formula_sheet items
- 4 flashcards
- 6 high-frequency doubt_bank entries
- If raw transcript segments were empty, return `"transcript_segments": []`."""

    def _validate(data: Dict[str, Any]) -> None:
        questions = data["prerequisites"]["diagnostic_questions"]
        if len(questions) < 3:
            raise ContentError("need 3 prerequisite questions")
        for question in questions[:3]:
            _text(question, "prompt_hi")
            _strict_options(question.get("options"), question.get("correct_key"))

    raw, _ = _call_validated(system_prompt, user_prompt, _validate)
    tts_jobs: List[Dict[str, Any]] = []
    valid_topic_ids = {t.topic_id for t in topics}
    default_topic_id = topics[0].topic_id if topics else "topic_1"

    # Prerequisites
    pre_raw = raw.get("prerequisites") if isinstance(raw.get("prerequisites"), dict) else {}
    pre_qs: List[PrerequisiteQuestion] = []
    for idx, pq in enumerate(pre_raw.get("diagnostic_questions", [])[:3], start=1):
        opts = _normalize_option_dict(pq.get("options"))
        ckey = _safe_key(pq.get("correct_key"), "A")
        if ckey not in opts:
            ckey = next(iter(opts.keys()))
        pre_qs.append(
            PrerequisiteQuestion(
                question_id=str(pq.get("question_id") or f"pre_q{idx}"),
                prompt_hi=str(pq.get("prompt_hi") or "सही विकल्प चुनें।"),
                options=opts,
                correct_key=ckey,  # type: ignore[arg-type]
                explanation_hi=str(pq.get("explanation_hi") or ""),
            )
        )

    ref_cards: List[RefresherCard] = []
    for idx, rc in enumerate(pre_raw.get("refresher_cards", [])[:2], start=1):
        ref_cards.append(
            RefresherCard(
                card_id=str(rc.get("card_id") or f"ref_{idx}"),
                title_hi=str(rc.get("title_hi") or f"Refresher {idx}"),
                body_hi=str(rc.get("body_hi") or ""),
                key_takeaway_hi=str(rc.get("key_takeaway_hi") or ""),
            )
        )
    prerequisites = PrerequisiteModule(
        routing_threshold=2,
        diagnostic_questions=pre_qs,
        refresher_cards=ref_cards,
    )

    # Summary
    sum_raw = raw.get("summary") if isinstance(raw.get("summary"), dict) else {}
    summary = ChapterSummary(
        one_screen_points_hi=[str(p) for p in sum_raw.get("one_screen_points_hi", [])],
        formula_sheet=[
            FormulaItem(
                name_en=str(f.get("name_en", "Formula")),
                latex=str(f.get("latex", "")),
                meaning_hi=str(f.get("meaning_hi", "")),
            )
            for f in sum_raw.get("formula_sheet", [])
            if isinstance(f, dict)
        ],
    )

    # Flashcards
    flashcards: List[Flashcard] = []
    for idx, fc in enumerate(raw.get("flashcards", [])[:6], start=1):
        if not isinstance(fc, dict):
            continue
        flashcards.append(
            Flashcard(
                card_id=str(fc.get("card_id") or f"fc_{idx}"),
                front_hi=str(fc.get("front_hi") or ""),
                back_hi=str(fc.get("back_hi") or ""),
                locked_terms=[str(t) for t in fc.get("locked_terms", [])],
            )
        )

    # Offline Doubt Bank (+ audio jobs)
    doubt_bank: List[DoubtEntry] = []
    for idx, d in enumerate(raw.get("doubt_bank", [])[:10], start=1):
        if not isinstance(d, dict):
            continue
        did = _slugify(str(d.get("doubt_id") or f"doubt_{idx}"), f"doubt_{idx}")
        ans_hi = str(d.get("answer_hi") or "").strip()
        audio_rel = f"audio/{did}.mp3"
        if ans_hi:
            tts_jobs.append({"text": ans_hi, "audio_rel": audio_rel, "caption_rel": None})
        rel_tid = str(d.get("related_topic_id") or default_topic_id)
        if rel_tid not in valid_topic_ids:
            rel_tid = default_topic_id
        doubt_bank.append(
            DoubtEntry(
                doubt_id=did,
                question_hi=str(d.get("question_hi") or ""),
                keywords=[str(k) for k in d.get("keywords", [])],
                answer_hi=ans_hi,
                related_topic_id=rel_tid,
                audio_path=audio_rel,
            )
        )

    # Lecture Transcript Segments
    transcripts: List[TranscriptSegment] = []
    if raw_transcripts:
        llm_tr_map = {
            str(item.get("segment_id")): item
            for item in raw.get("transcript_segments", [])
            if isinstance(item, dict) and item.get("segment_id")
        }
        for seg in raw_transcripts:
            tr_info = llm_tr_map.get(seg.segment_id, {})
            transcripts.append(
                TranscriptSegment(
                    segment_id=seg.segment_id,
                    start_sec=seg.start_sec,
                    end_sec=seg.end_sec,
                    text_original=seg.text_original,
                    text_hi=str(tr_info.get("text_hi") or seg.text_original),
                    key_concept=(str(tr_info["key_concept"]) if tr_info.get("key_concept") else None),
                )
            )

    return prerequisites, summary, flashcards, doubt_bank, transcripts, tts_jobs


# ---------------------------------------------------------------------------
# 3. Full Orchestrator: ParsedPDF -> LessonsDocument + TTS Jobs + SymPy Stats
# ---------------------------------------------------------------------------
def compile_lessons_document(
    parsed_pdf: ParsedPDFResult,
    glossary_items: List[GlossaryItem],
    raw_transcripts: Optional[List[RawTranscriptSegment]] = None,
) -> Tuple[LessonsDocument, List[Dict[str, Any]], Tuple[int, int, List[str]]]:
    """
    End-to-end compile of all PDF chunks + optional lecture audio into a
    SymPy-verified LessonsDocument and a flat list of TTS jobs.
    """
    locked_terms = [g.term_en for g in glossary_items]
    topics: List[Topic] = []
    all_tts_jobs: List[Dict[str, Any]] = []

    # Glossary pronunciation audio jobs
    for item in glossary_items:
        all_tts_jobs.append(
            {
                "text": f"{item.term_en}. {item.meaning_hi}",
                "audio_rel": item.audio_path,
                "caption_rel": None,
            }
        )

    for chunk in parsed_pdf.chunks:
        topic, topic_jobs = compile_topic_chunk(chunk, locked_terms)
        topics.append(topic)
        all_tts_jobs.extend(topic_jobs)

    prerequisites, summary, flashcards, doubt_bank, transcripts, extras_jobs = compile_chapter_extras(
        chapter_title=parsed_pdf.chapter_title,
        topics=topics,
        locked_terms=locked_terms,
        raw_transcripts=raw_transcripts or [],
    )
    all_tts_jobs.extend(extras_jobs)

    lessons = LessonsDocument(
        prerequisites=prerequisites,
        topics=topics,
        summary=summary,
        flashcards=flashcards,
        doubt_bank=doubt_bank,
        transcript_segments=transcripts,
    )

    # Run deterministic SymPy verification across all numericals
    sympy_stats = verify_lessons_math(lessons)
    return lessons, all_tts_jobs, sympy_stats


if __name__ == "__main__":
    # Built-in live self-test: compiles 1 short Physics chunk through Groq + Parametric SVG + SymPy
    print("Running live Hindi GenAI Compiler self-test via Groq...")
    glossary = load_glossary()
    demo_chunk = ExtractedTopicChunk(
        chunk_id="topic_1",
        heading="4.2 NEWTON'S SECOND LAW OF MOTION",
        page_numbers=[1],
        raw_text=(
            "Newton's Second Law states that the rate of change of momentum of a body is directly "
            "proportional to the applied net force and takes place in the direction of the net force. "
            "For constant mass m, F_net = m * a. If two opposite forces act on a block on a smooth "
            "horizontal table, subtract the smaller force from the larger force to find F_net, then "
            "divide by mass m to find acceleration a."
        ),
        has_equations_hint=True,
        needs_vision_ocr=False,
    )
    demo_pdf = ParsedPDFResult(
        chapter_title="Laws of Motion",
        page_count=1,
        original_pdf_kb=120.0,
        chunks=[demo_chunk],
        total_characters=len(demo_chunk.raw_text),
    )

    lessons_doc, jobs, (sym_total, sym_passed, sym_warnings) = compile_lessons_document(
        parsed_pdf=demo_pdf,
        glossary_items=glossary,
    )
    t0 = lessons_doc.topics[0]
    print("\n--- LIVE COMPILE SUCCEEDED ---")
    print(f"Topic Title (HI) : {t0.title_hi}")
    print(f"Locked Terms Used: {t0.explanations.locked_terms_used}")
    print(f"Simplified (HI)  : {t0.explanations.simplified_hi[:160]}...")
    print(f"Diagram Template : {t0.diagrams[0].template_type if t0.diagrams else 'None'} (SVG chars: {len(t0.diagrams[0].svg_markup) if t0.diagrams else 0})")
    print(f"Remediation Nodes: {list(t0.diagnostic_quizzes[0].remediations.keys()) if t0.diagnostic_quizzes else []}")
    print(f"Doubt Bank Count : {len(lessons_doc.doubt_bank)} | Flashcards: {len(lessons_doc.flashcards)}")
    print(f"SymPy Verified   : {sym_passed}/{sym_total} passed | Warnings: {sym_warnings}")
    print(f"TTS Jobs Queued  : {len(jobs)}")