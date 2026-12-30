"""
VidyaCompile v2 — Mock Hindi Bundle Builder (Person A)
Generates `samples/laws-of-motion-hi-mock.zip` validated against BundlePackageSchema
so Person B can build and test the offline PWA immediately.

Run from the repository root:
    python -m compiler.build_mock_bundle
"""

from __future__ import annotations

import asyncio
import json
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from compiler.audio.tts_generator import synthesize_batch
from compiler.schemas import (
    BundleManifest,
    BundlePackageSchema,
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
    ValidationReport,
    VerificationQuestion,
    WorkedExample,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
GLOSSARY_PATH = ROOT_DIR / "samples" / "glossary_hi.json"
OUTPUT_ZIP_PATH = ROOT_DIR / "samples" / "laws-of-motion-hi-mock.zip"


SAMPLE_FBD_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220" role="img" aria-labelledby="fbd-title fbd-desc">
  <title id="fbd-title">2 kg Block पर लगने वाले Opposite Forces का Free Body Diagram</title>
  <desc id="fbd-desc">एक 2 kg का block समतल सतह पर रखा है। दाईं ओर 10 N का force और बाईं ओर 4 N का force लग रहा है, जिससे दाईं ओर 6 N का Net Force बनता है।</desc>
  <rect x="0" y="0" width="420" height="220" fill="#f8fafc" rx="12" />
  <line x1="30" y1="160" x2="390" y2="160" stroke="#475569" stroke-width="3" />
  <g id="block">
    <rect x="165" y="95" width="90" height="65" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.5" rx="6" />
    <text x="210" y="133" text-anchor="middle" font-size="16" font-weight="bold" fill="#1e3a8a">2 kg</text>
  </g>
  <g id="force-right">
    <line x1="255" y1="127" x2="355" y2="127" stroke="#16a34a" stroke-width="4" />
    <polygon points="355,120 370,127 355,134" fill="#16a34a" />
    <text x="312" y="114" text-anchor="middle" font-size="14" font-weight="bold" fill="#15803d">F1 = 10 N (Right)</text>
  </g>
  <g id="force-left">
    <line x1="165" y1="127" x2="95" y2="127" stroke="#dc2626" stroke-width="4" />
    <polygon points="95,120 80,127 95,134" fill="#dc2626" />
    <text x="122" y="114" text-anchor="middle" font-size="14" font-weight="bold" fill="#b91c1c">F2 = 4 N (Left)</text>
  </g>
  <g id="force-net">
    <line x1="165" y1="55" x2="270" y2="55" stroke="#7c3aed" stroke-width="4" stroke-dasharray="6,3" />
    <polygon points="270,48 285,55 270,62" fill="#7c3aed" />
    <text x="225" y="42" text-anchor="middle" font-size="14" font-weight="bold" fill="#6d28d9">Net Force = 10 - 4 = 6 N (Right)</text>
  </g>
</svg>"""


def build_sample_package() -> tuple[BundlePackageSchema, List[Dict[str, Any]]]:
    """Assemble the complete mock Hindi bundle and list all TTS audio jobs."""
    glossary_raw = json.loads(GLOSSARY_PATH.read_text(encoding="utf-8"))
    glossary_items = [GlossaryItem(**item) for item in glossary_raw]

    manifest = BundleManifest(
        bundle_id="ncert-phy-11-ch4-laws-of-motion-hi-mock",
        chapter_title="Laws of Motion (गति के नियम)",
        subject="Physics",
        language="hi",
        created_at=datetime.now(timezone.utc).isoformat(),
        glossary=glossary_items,
    )

    prerequisites = PrerequisiteModule(
        routing_threshold=2,
        diagnostic_questions=[
            PrerequisiteQuestion(
                question_id="pre_q1",
                prompt_hi="यदि कोई कार 40 km/h की constant velocity से सीधी सड़क पर चल रही है, तो उसका Acceleration कितना है?",
                options={
                    "A": "0 m/s²",
                    "B": "40 m/s²",
                    "C": "10 m/s²",
                    "D": "पता नहीं लगाया जा सकता",
                },
                correct_key="A",
                explanation_hi="जब velocity नहीं बदलती, तो Acceleration शून्य (0 m/s²) होता है।",
            ),
            PrerequisiteQuestion(
                question_id="pre_q2",
                prompt_hi="Force की SI unit क्या होती है?",
                options={
                    "A": "Joule (J)",
                    "B": "Newton (N)",
                    "C": "Watt (W)",
                    "D": "Pascal (Pa)",
                },
                correct_key="B",
                explanation_hi="Force को Newton (N) में मापा जाता है, जहाँ 1 N = 1 kg·m/s² होता है।",
            ),
            PrerequisiteQuestion(
                question_id="pre_q3",
                prompt_hi="एक box पर 8 N दाईं ओर और 3 N बाईं ओर Force लग रहा है। कुल Net Force कितना होगा?",
                options={
                    "A": "11 N दाईं ओर",
                    "B": "5 N दाईं ओर",
                    "C": "5 N बाईं ओर",
                    "D": "24 N दाईं ओर",
                },
                correct_key="B",
                explanation_hi="Opposite directions के forces आपस में घटते हैं: 8 N - 3 N = 5 N दाईं ओर।",
            ),
        ],
        refresher_cards=[
            RefresherCard(
                card_id="ref_1",
                title_hi="Velocity बनाम Acceleration",
                body_hi="Velocity बताती है कि वस्तु कितनी तेज़ और किस दिशा में चल रही है। Acceleration तब होता है जब velocity की speed या direction बदले।",
                key_takeaway_hi="Constant velocity का मतलब है: Acceleration = 0।",
            ),
            RefresherCard(
                card_id="ref_2",
                title_hi="Net Force कैसे निकालें?",
                body_hi="एक ही दिशा के forces जुड़ते हैं (+), और उल्टी दिशा के forces घटते हैं (-)। बड़ा force तय करता है कि वस्तु किस तरफ जाएगी।",
                key_takeaway_hi="Opposite forces को हमेशा घटाएँ (F_net = F_big - F_small)।",
            ),
        ],
    )

    simplified_text = (
        "सोचिए आप एक बस में खड़े हैं। बस अचानक चलती है तो आप पीछे की तरफ झुक जाते हैं। "
        "ऐसा Inertia के कारण होता है। हर वस्तु अपनी rest या uniform motion की हालत में रहना चाहती है। "
        "जब तक कोई बाहर से Net Force न लगे, उसकी velocity नहीं बदलती। यही Newton's First Law है। "
        "और जब Net Force लगता है, तो वस्तु में Acceleration पैदा होता है, जिसका formula है F net बराबर mass गुना acceleration।"
    )
    exam_ready_text = (
        "Newton's First Law के अनुसार, यदि किसी वस्तु पर लगने वाला बाहरी Net Force शून्य है, तो उसका Acceleration भी शून्य होता है। "
        "वस्तु का अपनी अवस्था में परिवर्तन का विरोध करने का गुण Inertia कहलाता है, जो सीधे mass पर निर्भर करता है। "
        "Newton's Second Law बताता है कि वस्तु के Momentum में परिवर्तन की दर उस पर लगे Net Force के समानुपाती होती है, "
        "जिसे constant mass के लिए F_net = m × a लिखा जाता है।"
    )

    eq_step1_text = "पहले वस्तु पर लगने वाले सभी horizontal forces को पहचानें और Net Force का सूत्र लिखें: F net बराबर F1 minus F2।"
    eq_step2_text = "अब Newton's Second Law लगाएँ: Net Force बराबर mass गुना acceleration, यानी 6 Newton बराबर 2 kilogram गुना a।"
    eq_step3_text = "दोनों तरफ mass 2 से भाग दें, तो Acceleration a बराबर 3 meter per second squared मिलता है।"

    diag_step1_text = "यह 2 kilogram का block है जो एक चिकनी सतह पर रखा हुआ है।"
    diag_step2_text = "दाईं ओर 10 Newton का Force और बाईं ओर 4 Newton का opposite Force लग रहा है।"
    diag_step3_text = "क्योंकि दोनों forces उल्टी दिशा में हैं, उन्हें घटाने पर दाईं ओर 6 Newton का Net Force मिलता है।"

    rem_opposing_text = (
        "यहाँ एक आम गलती हुई है: आपने opposite direction के forces को जोड़ दिया (10 + 4 = 14)। "
        "याद रखें, रस्साकशी (tug-of-war) में दोनों टीमें उल्टी दिशा में खींचती हैं, इसलिए Net Force निकालने के लिए हमेशा घटाते हैं: 10 minus 4 बराबर 6 Newton।"
    )
    rem_ignored_text = (
        "आपने सिर्फ दाईं ओर का 10 Newton Force लिया और बाईं ओर के 4 Newton Force को नज़रअंदाज़ कर दिया। "
        "Newton's Second Law हमेशा कुल Net Force पर काम करता है, किसी एक अकेले force पर नहीं। इसलिए पहले 10 minus 4 बराबर 6 Newton निकालें।"
    )
    rem_multiply_text = (
        "ध्यान दें! Formula F net बराबर mass गुना acceleration है, इसलिए Acceleration निकालने के लिए Net Force को mass से भाग (divide) करना होता है, गुणा नहीं। "
        "यानी a बराबर 6 divide by 2, जो 3 m/s² होता है।"
    )

    doubt1_answer = (
        "नहीं! अगर Friction और हवा का विरोध न हो, तो space में चलती हुई वस्तु बिना किसी Force के हमेशा उसी velocity से चलती रहेगी। "
        "Force सिर्फ velocity बदलने (Acceleration देने) या Friction को balance करने के लिए चाहिए।"
    )
    doubt2_answer = (
        "Action और Reaction हमेशा दो अलग-अलग वस्तुओं पर लगते हैं। एक ही वस्तु पर न लगने के कारण वे एक-दूसरे को cancel नहीं करते।"
    )
    doubt3_answer = (
        "Mass वस्तु के अंदर मौजूद matter की मात्रा है जो हर जगह समान रहती है (kg में)। "
        "Weight वह gravitational Force है जिससे पृथ्वी उसे खींचती है (W = m × g, Newton में)।"
    )

    topic_1 = Topic(
        topic_id="topic_newton_1_2",
        title_en="Newton's First & Second Law of Motion",
        title_hi="Newton का पहला और दूसरा नियम (Inertia और F = ma)",
        explanations=DualModeExplanation(
            simplified_hi=simplified_text,
            exam_ready_hi=exam_ready_text,
            simplified_audio_path="audio/topic1_simplified.mp3",
            simplified_caption_path="captions/topic1_simplified.json",
            exam_ready_audio_path="audio/topic1_exam_ready.mp3",
            exam_ready_caption_path="captions/topic1_exam_ready.json",
            locked_terms_used=["Inertia", "Net Force", "Acceleration", "Momentum"],
        ),
        equations=[
            EquationWalkthrough(
                equation_id="eq_f_ma",
                latex=r"F_{\text{net}} = m \cdot a \implies a = \frac{F_{\text{net}}}{m}",
                mathml=(
                    '<math xmlns="http://www.w3.org/1998/Math/MathML">'
                    "<msub><mi>F</mi><mtext>net</mtext></msub><mo>=</mo>"
                    "<mi>m</mi><mo>&#x22C5;</mo><mi>a</mi>"
                    "</math>"
                ),
                verbalized_hi="Net Force बराबर mass गुना Acceleration, इसलिए Acceleration बराबर Net Force बटा mass।",
                steps=[
                    EquationStep(
                        step_number=1,
                        expression_latex=r"F_{\text{net}} = F_1 - F_2 = 10 - 4 = 6\text{ N}",
                        explanation_hi=eq_step1_text,
                        audio_path="audio/eq1_step1.mp3",
                        caption_path="captions/eq1_step1.json",
                    ),
                    EquationStep(
                        step_number=2,
                        expression_latex=r"6 = 2 \cdot a",
                        explanation_hi=eq_step2_text,
                        audio_path="audio/eq1_step2.mp3",
                        caption_path="captions/eq1_step2.json",
                    ),
                    EquationStep(
                        step_number=3,
                        expression_latex=r"a = \frac{6}{2} = 3\text{ m/s}^2",
                        explanation_hi=eq_step3_text,
                        audio_path="audio/eq1_step3.mp3",
                        caption_path="captions/eq1_step3.json",
                    ),
                ],
            )
        ],
        diagrams=[
            DiagramWalkthrough(
                diagram_id="diag_fbd_block",
                template_type="horizontal_block",
                title_hi="2 kg Block पर Opposite Forces का Free Body Diagram",
                aria_description="एक 2 kg block पर दाईं ओर 10 N और बाईं ओर 4 N का Force लग रहा है। कुल Net Force दाईं ओर 6 N है।",
                svg_markup=SAMPLE_FBD_SVG,
                steps=[
                    DiagramStep(
                        step_number=1,
                        highlight_element_id="block",
                        label_hi="Step 1: Object का Mass पहचानें (2 kg)",
                        explanation_hi=diag_step1_text,
                        audio_path="audio/diag1_step1.mp3",
                    ),
                    DiagramStep(
                        step_number=2,
                        highlight_element_id="force-right",
                        label_hi="Step 2: दोनों Opposite Forces देखें (10 N और 4 N)",
                        explanation_hi=diag_step2_text,
                        audio_path="audio/diag1_step2.mp3",
                    ),
                    DiagramStep(
                        step_number=3,
                        highlight_element_id="force-net",
                        label_hi="Step 3: Net Force निकालें (6 N Right)",
                        explanation_hi=diag_step3_text,
                        audio_path="audio/diag1_step3.mp3",
                    ),
                ],
            )
        ],
        worked_examples=[
            WorkedExample(
                example_id="ex_1",
                problem_hi="एक 4 kg के block पर चिकनी सतह पर 20 N का Force दाईं ओर और 8 N का Force बाईं ओर लग रहा है। Block का Acceleration निकालें।",
                given_values={"m": "4 kg", "F1 (right)": "20 N", "F2 (left)": "8 N"},
                solution_steps_hi=[
                    "Step 1: Opposite forces को घटाकर Net Force निकालें: F_net = 20 - 8 = 12 N (दाईं ओर)।",
                    "Step 2: Newton's Second Law लगाएँ: a = F_net / m।",
                    "Step 3: मान रखें: a = 12 / 4 = 3 m/s²।",
                ],
                final_answer="3 m/s²",
                sympy_expression="(20 - 8) / 4",
                sympy_verified=True,
            )
        ],
        diagnostic_quizzes=[
            DiagnosticQuestion(
                question_id="quiz_q1",
                prompt_hi="एक 2 kg के block को दाईं ओर 10 N और बाईं ओर 4 N के Force से खींचा जाता है (Friction शून्य है)। Block का Acceleration क्या होगा?",
                options=[
                    QuizOption(key="A", text_hi="3 m/s² (दाईं ओर)", is_correct=True, misconception_id=None),
                    QuizOption(key="B", text_hi="7 m/s² (दाईं ओर)", is_correct=False, misconception_id="added_opposing_forces"),
                    QuizOption(key="C", text_hi="5 m/s² (दाईं ओर)", is_correct=False, misconception_id="ignored_opposing_force"),
                    QuizOption(key="D", text_hi="12 m/s² (दाईं ओर)", is_correct=False, misconception_id="multiplied_instead_of_divide"),
                ],
                sympy_expression="(10 - 4) / 2",
                sympy_verified=True,
                remediations={
                    "added_opposing_forces": RemediationNode(
                        misconception_id="added_opposing_forces",
                        diagnosis_label_en="Added forces acting in opposite directions instead of subtracting",
                        diagnosis_label_hi="आपने उल्टी दिशा (opposite direction) के Forces को जोड़ दिया",
                        simpler_explanation_hi=rem_opposing_text,
                        audio_path="audio/rem_added_opposing.mp3",
                        caption_path="captions/rem_added_opposing.json",
                        micro_worked_example_hi="मिनी उदाहरण: यदि 12 N दाईं ओर और 2 N बाईं ओर लगे, तो Net Force = 12 - 2 = 10 N होगा (14 N नहीं)।",
                        verification_question=VerificationQuestion(
                            prompt_hi="जाँच सवाल: एक 5 kg के box पर 20 N पूर्व (East) और 5 N पश्चिम (West) की ओर Force लग रहा है। Acceleration कितना होगा?",
                            options={
                                "A": "5 m/s²",
                                "B": "3 m/s²",
                                "C": "4 m/s²",
                                "D": "15 m/s²",
                            },
                            correct_key="B",
                            success_feedback_hi="शानदार! Net Force = 20 - 5 = 15 N, और a = 15 / 5 = 3 m/s²। अब आपका concept पक्का हो गया!",
                            sympy_expression="(20 - 5) / 5",
                            sympy_verified=True,
                        ),
                    ),
                    "ignored_opposing_force": RemediationNode(
                        misconception_id="ignored_opposing_force",
                        diagnosis_label_en="Used only one applied force instead of total Net Force",
                        diagnosis_label_hi="आपने बाईं ओर के opposing Force को नज़रअंदाज़ कर दिया",
                        simpler_explanation_hi=rem_ignored_text,
                        audio_path="audio/rem_ignored_force.mp3",
                        caption_path="captions/rem_ignored_force.json",
                        micro_worked_example_hi="मिनी उदाहरण: 3 kg के object पर 15 N आगे और 6 N पीछे लगे तो Net Force = 15 - 6 = 9 N, इसलिए a = 9 / 3 = 3 m/s²।",
                        verification_question=VerificationQuestion(
                            prompt_hi="जाँच सवाल: एक 4 kg के block पर 18 N आगे और 6 N पीछे Force लग रहा है। इसका Acceleration क्या होगा?",
                            options={
                                "A": "4.5 m/s²",
                                "B": "6 m/s²",
                                "C": "3 m/s²",
                                "D": "12 m/s²",
                            },
                            correct_key="C",
                            success_feedback_hi="बिलकुल सही! आपने दोनों forces को घटाकर Net Force = 12 N निकाला और 12 / 4 = 3 m/s² पाया।",
                            sympy_expression="(18 - 6) / 4",
                            sympy_verified=True,
                        ),
                    ),
                    "multiplied_instead_of_divide": RemediationNode(
                        misconception_id="multiplied_instead_of_divide",
                        diagnosis_label_en="Multiplied Net Force by mass instead of dividing",
                        diagnosis_label_hi="आपने Net Force को mass से भाग करने की बजाय गुणा कर दिया",
                        simpler_explanation_hi=rem_multiply_text,
                        audio_path="audio/rem_multiply.mp3",
                        caption_path="captions/rem_multiply.json",
                        micro_worked_example_hi="मिनी उदाहरण: यदि Net Force = 10 N और mass = 5 kg है, तो a = F_net / m = 10 / 5 = 2 m/s² होगा।",
                        verification_question=VerificationQuestion(
                            prompt_hi="जाँच सवाल: यदि एक 3 kg की वस्तु पर कुल Net Force 12 N है, तो उसका Acceleration कितना होगा?",
                            options={
                                "A": "36 m/s²",
                                "B": "4 m/s²",
                                "C": "9 m/s²",
                                "D": "15 m/s²",
                            },
                            correct_key="B",
                            success_feedback_hi="एकदम सही! a = F_net / m = 12 / 3 = 4 m/s²।",
                            sympy_expression="12 / 3",
                            sympy_verified=True,
                        ),
                    ),
                },
            )
        ],
    )

    lessons = LessonsDocument(
        prerequisites=prerequisites,
        topics=[topic_1],
        summary=ChapterSummary(
            one_screen_points_hi=[
                "Inertia वस्तु का वह गुण है जिससे वह अपनी rest या uniform motion की अवस्था बनाए रखती है।",
                "यदि Net Force = 0 है, तो Acceleration = 0 (वस्तु रुकी रहेगी या constant velocity से चलती रहेगी)।",
                "Newton's Second Law: F_net = m × a; हमेशा सभी forces का vector sum (Net Force) लें।",
                "Opposite directions के forces घटते हैं, और same direction के forces जुड़ते हैं।",
            ],
            formula_sheet=[
                FormulaItem(name_en="Momentum", latex=r"p = m \cdot v", meaning_hi="Mass और Velocity का गुणनफल"),
                FormulaItem(name_en="Newton's Second Law", latex=r"F_{\text{net}} = m \cdot a", meaning_hi="कुल Net Force बराबर mass गुना Acceleration"),
                FormulaItem(name_en="Impulse", latex=r"J = F \cdot \Delta t = \Delta p", meaning_hi="Momentum में कुल बदलाव"),
            ],
        ),
        flashcards=[
            Flashcard(
                card_id="fc_1",
                front_hi="किसका Inertia ज़्यादा होगा: 10 kg का पत्थर या 1 kg की गेंद?",
                back_hi="10 kg के पत्थर का, क्योंकि Inertia सीधे mass के समानुपाती होता है।",
                locked_terms=["Inertia"],
            ),
            Flashcard(
                card_id="fc_2",
                front_hi="क्या constant velocity से चलती वस्तु को आगे चलाने के लिए Force चाहिए?",
                back_hi="नहीं (यदि Friction न हो)। Net Force = 0 होने पर वस्तु constant velocity से चलती रहती है।",
                locked_terms=["Force", "Friction", "Net Force"],
            ),
            Flashcard(
                card_id="fc_3",
                front_hi="यदि mass दोगुना हो जाए और Net Force वही रहे, तो Acceleration पर क्या असर होगा?",
                back_hi="Acceleration आधा हो जाएगा, क्योंकि a = F_net / m।",
                locked_terms=["Net Force", "Acceleration"],
            ),
        ],
        doubt_bank=[
            DoubtEntry(
                doubt_id="doubt_1",
                question_hi="क्या किसी वस्तु को चलते रहने के लिए लगातार Force चाहिए?",
                keywords=["force", "moving", "constant velocity", "inertia", "चलते रहने", "बल"],
                answer_hi=doubt1_answer,
                related_topic_id="topic_newton_1_2",
                audio_path="audio/doubt_1.mp3",
            ),
            DoubtEntry(
                doubt_id="doubt_2",
                question_hi="अगर Action और Reaction बराबर और उल्टे होते हैं, तो वे एक-दूसरे को cancel क्यों नहीं करते?",
                keywords=["action", "reaction", "third law", "cancel", "रिएक्शन", "कैंसल"],
                answer_hi=doubt2_answer,
                related_topic_id="topic_newton_1_2",
                audio_path="audio/doubt_2.mp3",
            ),
            DoubtEntry(
                doubt_id="doubt_3",
                question_hi="Mass और Weight में क्या अंतर है?",
                keywords=["mass", "weight", "kg", "newton", "द्रव्यमान", "भार"],
                answer_hi=doubt3_answer,
                related_topic_id="topic_newton_1_2",
                audio_path="audio/doubt_3.mp3",
            ),
        ],
        transcript_segments=[
            TranscriptSegment(
                segment_id="tr_1",
                start_sec=0.0,
                end_sec=14.5,
                text_original="Today we start Laws of Motion. First, remember that inertia means an object resists any change in its state of rest or uniform motion.",
                text_hi="आज हम Laws of Motion शुरू कर रहे हैं। सबसे पहले याद रखें कि Inertia का मतलब है कि कोई वस्तु अपनी rest या uniform motion की अवस्था में बदलाव का विरोध करती है।",
                key_concept="Inertia",
            ),
            TranscriptSegment(
                segment_id="tr_2",
                start_sec=14.5,
                end_sec=28.0,
                text_original="In Newton's Second Law, never plug in just one force. Always find the net force first, then divide by mass to get acceleration.",
                text_hi="Newton's Second Law में कभी सिर्फ एक force न रखें। हमेशा पहले Net Force निकालें, फिर Acceleration पाने के लिए mass से भाग दें।",
                key_concept="Net Force",
            ),
        ],
    )

    validation_report = ValidationReport(
        sympy_total_checks=5,
        sympy_passed_checks=5,
        sympy_pass_rate=100.0,
        term_lock_total_checks=10,
        term_lock_passed_checks=10,
        term_lock_pass_rate=100.0,
        avg_words_per_sentence_simplified=13.5,
        avg_words_per_sentence_exam_ready=21.0,
        compile_time_sec=0.0,  # Filled after TTS finishes
        original_pdf_kb=1420.0,
        bundle_zip_kb=0.0,  # Filled after zip creation
        audio_total_kb=0.0,  # Filled after TTS finishes
        warnings=[],
    )

    package = BundlePackageSchema(
        manifest=manifest,
        lessons=lessons,
        validation_report=validation_report,
    )

    # Collect every TTS job needed by this bundle
    tts_jobs: List[Dict[str, Any]] = []
    for item in glossary_items:
        tts_jobs.append(
            {
                "text": f"{item.term_en}. {item.meaning_hi}",
                "audio_rel": item.audio_path,
                "caption_rel": None,
            }
        )

    tts_jobs.extend(
        [
            {"text": simplified_text, "audio_rel": "audio/topic1_simplified.mp3", "caption_rel": "captions/topic1_simplified.json"},
            {"text": exam_ready_text, "audio_rel": "audio/topic1_exam_ready.mp3", "caption_rel": "captions/topic1_exam_ready.json"},
            {"text": eq_step1_text, "audio_rel": "audio/eq1_step1.mp3", "caption_rel": "captions/eq1_step1.json"},
            {"text": eq_step2_text, "audio_rel": "audio/eq1_step2.mp3", "caption_rel": "captions/eq1_step2.json"},
            {"text": eq_step3_text, "audio_rel": "audio/eq1_step3.mp3", "caption_rel": "captions/eq1_step3.json"},
            {"text": diag_step1_text, "audio_rel": "audio/diag1_step1.mp3", "caption_rel": None},
            {"text": diag_step2_text, "audio_rel": "audio/diag1_step2.mp3", "caption_rel": None},
            {"text": diag_step3_text, "audio_rel": "audio/diag1_step3.mp3", "caption_rel": None},
            {"text": rem_opposing_text, "audio_rel": "audio/rem_added_opposing.mp3", "caption_rel": "captions/rem_added_opposing.json"},
            {"text": rem_ignored_text, "audio_rel": "audio/rem_ignored_force.mp3", "caption_rel": "captions/rem_ignored_force.json"},
            {"text": rem_multiply_text, "audio_rel": "audio/rem_multiply.mp3", "caption_rel": "captions/rem_multiply.json"},
            {"text": doubt1_answer, "audio_rel": "audio/doubt_1.mp3", "caption_rel": None},
            {"text": doubt2_answer, "audio_rel": "audio/doubt_2.mp3", "caption_rel": None},
            {"text": doubt3_answer, "audio_rel": "audio/doubt_3.mp3", "caption_rel": None},
        ]
    )

    return package, tts_jobs


async def build_mock_zip() -> None:
    started = time.perf_counter()
    package, raw_jobs = build_sample_package()

    with tempfile.TemporaryDirectory() as tmp_str:
        tmp_dir = Path(tmp_str)
        batch_jobs: List[Dict[str, Any]] = []
        for job in raw_jobs:
            batch_jobs.append(
                {
                    "text": job["text"],
                    "audio_path": tmp_dir / job["audio_rel"],
                    "caption_path": (tmp_dir / job["caption_rel"]) if job["caption_rel"] else None,
                }
            )

        print(f"Generating {len(batch_jobs)} Hindi audio + caption files via edge-tts...")
        results = await synthesize_batch(batch_jobs, max_concurrency=4)
        total_audio_bytes = sum(r["size_bytes"] for r in results)

        elapsed = round(time.perf_counter() - started, 2)
        package.validation_report.compile_time_sec = elapsed
        package.validation_report.audio_total_kb = round(total_audio_bytes / 1024, 2)

        # Write JSON files first
        (tmp_dir / "manifest.json").write_text(
            package.manifest.model_dump_json(indent=2), encoding="utf-8"
        )
        (tmp_dir / "lessons.json").write_text(
            package.lessons.model_dump_json(indent=2), encoding="utf-8"
        )

        # First pass zip to compute final bundle_zip_kb accurately
        OUTPUT_ZIP_PATH.parent.mkdir(parents=True, exist_ok=True)
        val_path = tmp_dir / "validation_report.json"
        val_path.write_text(
            package.validation_report.model_dump_json(indent=2), encoding="utf-8"
        )

        def _pack_zip() -> None:
            with zipfile.ZipFile(OUTPUT_ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for file_path in sorted(tmp_dir.rglob("*")):
                    if file_path.is_file():
                        arcname = file_path.relative_to(tmp_dir).as_posix()
                        zf.write(file_path, arcname=arcname)

        _pack_zip()
        package.validation_report.bundle_zip_kb = round(
            OUTPUT_ZIP_PATH.stat().st_size / 1024, 2
        )
        val_path.write_text(
            package.validation_report.model_dump_json(indent=2), encoding="utf-8"
        )
        _pack_zip()

    print("\nMock Hindi bundle built and validated successfully!")
    print(f"  Output file : {OUTPUT_ZIP_PATH}")
    print(f"  Audio clips : {len(results)} ({package.validation_report.audio_total_kb} KB)")
    print(f"  Bundle size : {package.validation_report.bundle_zip_kb} KB")
    print(f"  Build time  : {elapsed} sec")


if __name__ == "__main__":
    asyncio.run(build_mock_zip())