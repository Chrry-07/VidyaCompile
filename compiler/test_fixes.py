"""Offline regression tests: the LLM and TTS are replaced by stand-ins."""
import copy, io, json, unittest, zipfile
from pathlib import Path
from unittest import mock

import pymupdf
from fastapi.testclient import TestClient

import compiler.ai_generation.content_compiler as cc
import compiler.packaging as packaging
from compiler.api.main import app
from compiler.neuro_symbolic.math_verifier import verify_math_answer
from compiler.neuro_symbolic.svg_generator import render_parametric_diagram

OPTS = {"A": "5 m/s²", "B": "3 m/s²", "C": "4 m/s²", "D": "15 m/s²"}
QUESTION = {"prompt_hi": "प्रश्न", "options": OPTS, "correct_key": "B",
            "success_feedback_hi": "सही", "sympy_expression": "(20-5)/5"}
REM = {"diagnosis_label_en": "x", "diagnosis_label_hi": "गलती", "simpler_explanation_hi": "Net Force देखें।",
       "micro_worked_example_hi": "उदाहरण", "verification_question": QUESTION}
TOPIC = {
    "simplified_hi": "Net Force से Acceleration आता है।", "exam_ready_hi": "Net Force और Acceleration समानुपाती होते हैं।",
    "diagram": {"template_type": "horizontal_block", "params": {"mass_kg": 2, "force_right_n": 10, "force_left_n": 4},
                "steps": [{"highlight_element_id": "force-net", "label_hi": "Net", "explanation_hi": "घटाएँ।"}]},
    "diagnostic_quiz": {
        "prompt_hi": "प्रश्न", "sympy_expression": "(10-4)/2",
        "options": [{"key": k, "text_hi": t, "is_correct": k == "A", "misconception_id": None if k == "A" else f"m_{k}"}
                    for k, t in zip("ABCD", ["3 m/s²", "7 m/s²", "5 m/s²", "2 m/s²"])],
        "remediations": {f"m_{k}": REM for k in "BCD"},
    },
}
EXTRAS = {
    "prerequisites": {
        "diagnostic_questions": [dict(QUESTION, explanation_hi="x")] * 3,
        "refresher_cards": [{"card_id": "ref_1", "title_hi": "Ref", "body_hi": "Body", "key_takeaway_hi": "Key"}],
    },
    "summary": {
        "one_screen_points_hi": ["Net Force = m × a"],
        "formula_sheet": [{"name_en": "Second Law", "latex": "F=ma", "meaning_hi": "Force"}],
    },
    "flashcards": [{"card_id": "fc_1", "front_hi": "Q", "back_hi": "A", "locked_terms": ["Force"]}],
    "doubt_bank": [{"doubt_id": "d_1", "question_hi": "Q?", "keywords": ["force"], "answer_hi": "A"}],
}


def fake_llm(**kwargs):
    return copy.deepcopy(EXTRAS if "prerequisite" in kwargs["user_prompt"] else TOPIC)


async def fake_tts(text, audio_out_path, caption_out_path=None):
    if "eq" in audio_out_path.name or "diag" in audio_out_path.name:
        raise RuntimeError("simulated TTS failure")
    audio_out_path.parent.mkdir(parents=True, exist_ok=True)
    audio_out_path.write_bytes(b"mp3")
    if caption_out_path:
        caption_out_path.parent.mkdir(parents=True, exist_ok=True)
        caption_out_path.write_text("{}")
    return {"size_bytes": 3}


def make_pdf(text=True) -> bytes:
    doc = pymupdf.open()
    for i in range(1, 6):
        page = doc.new_page()
        if text:
            page.insert_text((50, 60), f"4.{i} SECTION {i}\n" + "body text about force and motion here\n" * 8)
    return doc.tobytes()


class Fixes(unittest.TestCase):
    def post(self, pdf, **data):
        return TestClient(app).post("/api/compile", files={"pdf_file": ("ch.pdf", pdf, "application/pdf")}, data=data)

    def test_no_correct_option_is_rejected(self):
        bad = copy.deepcopy(TOPIC)
        bad["diagnostic_quiz"]["options"][0]["is_correct"] = False
        with self.assertRaises(cc.ContentError):
            cc._validate_topic_json(bad)

    def test_missing_follow_up_is_rejected(self):
        bad = copy.deepcopy(TOPIC)
        bad["diagnostic_quiz"]["remediations"] = {}
        with self.assertRaises(cc.ContentError):
            cc._validate_topic_json(bad)

    def test_bad_reply_is_retried(self):
        with mock.patch.object(cc, "call_llm_json", side_effect=[{}, copy.deepcopy(TOPIC)]) as llm:
            cc._call_validated("s", "u", cc._validate_topic_json)
        self.assertEqual(llm.call_count, 2)

    def test_math_checks_the_final_value_only(self):
        self.assertFalse(verify_math_answer("2*3", "m = 6 kg, a = 2 m/s²").passed)
        self.assertTrue(verify_math_answer("500*2", "1,000 N").passed)
        self.assertFalse(verify_math_answer("9**999999", "1").passed)

    def test_friction_cannot_reverse_a_block(self):
        d = render_parametric_diagram("horizontal_block", {"mass_kg": 2, "force_right_n": 5, "force_left_n": 0, "friction_n": 10})
        self.assertEqual(d.computed_summary["net_force_n"], 0)

    def test_scanned_pdf_is_refused(self):
        self.assertEqual(self.post(make_pdf(text=False)).status_code, 422)

    def test_end_to_end_bundle_has_no_dead_links(self):
        with mock.patch.object(cc, "call_llm_json", side_effect=fake_llm), \
             mock.patch.object(packaging, "synthesize_clip", fake_tts):
            res = self.post(make_pdf(), sections="4.4,4.5")
        self.assertEqual(res.status_code, 200, res.text if res.status_code != 200 else "")
        z = zipfile.ZipFile(io.BytesIO(res.content))
        lessons = json.loads(z.read("lessons.json"))
        self.assertEqual(len(lessons["topics"]), 2)

        def walk(node):
            if isinstance(node, dict):
                for key, value in node.items():
                    if key.endswith("_path") and value:
                        self.assertIn(value, z.namelist())
                    walk(value)
            elif isinstance(node, list):
                for item in node:
                    walk(item)

        walk(lessons)

    def test_pulley_masses_do_not_overlap(self):
        import xml.etree.ElementTree as ET
        d = render_parametric_diagram("pulley", {"mass1_kg": 3, "mass2_kg": 5})
        root = ET.fromstring(d.svg_markup)
        ns = {"s": "http://www.w3.org/2000/svg"}
        r1 = root.find(".//s:g[@id='mass-1']/s:rect", ns)
        r2 = root.find(".//s:g[@id='mass-2']/s:rect", ns)
        self.assertIsNotNone(r1)
        self.assertIsNotNone(r2)
        m1_right = float(r1.attrib["x"]) + float(r1.attrib["width"])
        m2_left = float(r2.attrib["x"])
        self.assertLess(m1_right, m2_left)

    def test_horizontal_block_leftward_friction_is_labeled(self):
        d = render_parametric_diagram(
            "horizontal_block",
            {"mass_kg": 2, "force_right_n": 0, "force_left_n": 10, "friction_n": 3},
        )
        self.assertEqual(d.computed_summary["net_force_n"], -7.0)
        self.assertIn("Friction = 3 N (Right)", d.svg_markup)

    def test_negative_applied_forces_rejected(self):
        with self.assertRaises(ValueError):
            render_parametric_diagram("horizontal_block", {"mass_kg": 2, "force_right_n": -5, "force_left_n": 0})
        with self.assertRaises(ValueError):
            render_parametric_diagram("force_vectors", {"right_n": -1, "left_n": 0, "up_n": 10, "down_n": 10})

    def test_scientific_notation_math_verifier(self):
        self.assertTrue(verify_math_answer("2.5 * 10**3", "2.5 × 10^3 N").passed)
        self.assertTrue(verify_math_answer("2500", "2.5e3 N").passed)

    def test_corrupt_pdf_returns_422(self):
        resp = self.post(b"%PDF-1.4\nnot a real pdf structure at all")
        self.assertEqual(resp.status_code, 422)

    def test_api_token_enforced_when_configured(self):
        with mock.patch.dict("os.environ", {"COMPILE_API_TOKEN": "secret-token"}):
            resp = TestClient(app).post(
                "/api/compile",
                files={"pdf_file": ("ch.pdf", make_pdf(text=False), "application/pdf")},
                headers={"X-API-Token": "wrong-token"},
            )
            self.assertEqual(resp.status_code, 401)

    def test_missing_declared_locked_term_is_filtered_not_fatal(self):
        data = copy.deepcopy(TOPIC)
        data["locked_terms_used"] = ["Net Force", "Cardinality"]  # Cardinality absent from prose
        # Must NOT crash validation (e.g. Math Sets chapter kemh101.pdf regression)
        cc._validate_topic_json(data)
        from compiler.ingestion.pdf_parser import ExtractedTopicChunk
        chunk = ExtractedTopicChunk(
            chunk_id="topic_1",
            heading="1.1 SETS",
            page_numbers=[1],
            raw_text="Sets and cardinality.",
            has_equations_hint=False,
            needs_vision_ocr=False,
        )
        with mock.patch.object(cc, "call_llm_json", return_value=data):
            topic, _ = cc.compile_topic_chunk(chunk, [], subject="Mathematics", language="hi", grade_level="Class 11")
        self.assertEqual(topic.explanations.locked_terms_used, ["Net Force"])

    def test_languages_and_subjects_endpoints(self):
        langs = TestClient(app).get("/api/languages").json()["languages"]
        for code in ("hi", "hi-en", "en"):
            self.assertIn(code, langs)
        subs = TestClient(app).get("/api/subjects").json()
        self.assertIn("Biology", subs["subjects"])
        self.assertIn("Computer Science", subs["subjects"])
        self.assertTrue(subs["custom_subjects_allowed"])

    def test_non_physics_hinglish_compilation_generates_glossary(self):
        bio_topic = copy.deepcopy(TOPIC)
        bio_topic["diagram"] = None
        bio_topic["simplified_hi"] = "Cell photosynthesis se apna food khud banata hai."
        bio_topic["exam_ready_hi"] = "Photosynthesis sunlight, water, aur CO2 ko glucose mein convert karta hai."
        bio_topic["locked_terms_used"] = ["Photosynthesis"]
        bio_extras = copy.deepcopy(EXTRAS)
        bio_extras["glossary"] = [
            {
                "term_en": "Photosynthesis",
                "meaning_hi": "Sunlight se plants ka food banane ka process.",
                "phonetic_en": "foh-toh-SIN-thuh-sis",
                "phonetic_hi": "foto-sin-the-sis",
            }
        ]

        def bio_llm(**kwargs):
            return copy.deepcopy(bio_extras if "prerequisite" in kwargs["user_prompt"] else bio_topic)

        with mock.patch.object(cc, "call_llm_json", side_effect=bio_llm), \
             mock.patch.object(packaging, "synthesize_clip", fake_tts):
            res = self.post(
                make_pdf(),
                sections="4.4",
                language="hi-en",
                subject="Biology",
                grade_level="Class 10",
            )
        self.assertEqual(res.status_code, 200, res.text if res.status_code != 200 else "")
        self.assertEqual(res.headers.get("X-VidyaCompile-Language"), "hi-en")
        self.assertEqual(res.headers.get("X-VidyaCompile-Subject"), "Biology")
        z = zipfile.ZipFile(io.BytesIO(res.content))
        manifest = json.loads(z.read("manifest.json"))
        lessons = json.loads(z.read("lessons.json"))
        self.assertEqual(manifest["subject"], "Biology")
        self.assertEqual(manifest["language"], "hi-en")
        self.assertEqual(manifest["grade_level"], "Class 10")
        self.assertEqual(manifest["glossary"][0]["term_en"], "Photosynthesis")
        self.assertEqual(lessons["topics"][0]["diagrams"], [])

    def test_all_universal_svg_templates_valid_aria_xml(self):
        import xml.etree.ElementTree as ET
        specs = [
            ("venn_diagram", {
                "left_label": "Even", "right_label": "Prime",
                "left_items": ["4", "6"], "both_items": ["2"],
                "right_items": ["3", "5"], "outside_items": ["1"],
            }),
            ("coordinate_graph", {
                "x_label": "Quantity", "y_label": "Price",
                "series": [
                    {"label": "Demand", "points": [[1, 9], [5, 5], [9, 1]]},
                    {"label": "Supply", "points": [[1, 1], [5, 5], [9, 9]]},
                ],
                "highlight_points": [{"x": 5, "y": 5, "label": "Equilibrium"}],
            }),
            ("bar_chart", {
                "y_label": "Literacy", "unit": "%",
                "bars": [{"label": "1991", "value": 52.2}, {"label": "2011", "value": 74.0}],
            }),
            ("line_chart", {
                "labels": ["2000", "2010", "2020"], "values": [320, 560, 890], "y_label": "GDP",
            }),
            ("timeline", {
                "events": [
                    {"year": "1919", "title": "Rowlatt Act", "note": "Protest"},
                    {"year": "1930", "title": "Dandi March", "note": "Salt"},
                    {"year": "1942", "title": "Quit India", "note": "Movement"},
                ],
            }),
            ("concept_flow", {
                "layout": "horizontal",
                "nodes": [{"label": "Input", "detail": "CO2"}, {"label": "Output", "detail": "O2"}],
            }),
            ("concept_flow", {
                "layout": "cycle",
                "nodes": [
                    {"label": "Evaporation", "detail": "Liquid->Gas"},
                    {"label": "Condensation", "detail": "Clouds"},
                    {"label": "Precipitation", "detail": "Rain"},
                ],
            }),
        ]
        ns = {"s": "http://www.w3.org/2000/svg"}
        for ttype, params in specs:
            with self.subTest(template_type=ttype, layout=params.get("layout")):
                d = render_parametric_diagram(ttype, params, title_hi="Test Title < & >")
                self.assertEqual(d.template_type, ttype)
                root = ET.fromstring(d.svg_markup)
                self.assertEqual(root.attrib.get("role"), "img")
                self.assertIsNotNone(root.find("s:title", ns))
                self.assertIsNotNone(root.find("s:desc", ns))
                found_ids = {g.attrib["id"] for g in root.findall(".//s:g[@id]", ns)}
                for eid in d.element_ids:
                    self.assertIn(eid, found_ids)

    def test_universal_svg_invalid_inputs_rejected(self):
        with self.assertRaises(ValueError):
            render_parametric_diagram("venn_diagram", {})
        with self.assertRaises(ValueError):
            render_parametric_diagram("timeline", {"events": [{"year": "1947", "title": "Only one"}]})
        with self.assertRaises(ValueError):
            render_parametric_diagram("bar_chart", {"bars": [{"label": "Neg", "value": -5}]})
        with self.assertRaises(ValueError):
            render_parametric_diagram("coordinate_graph", {"series": []})
        with self.assertRaises(ValueError):
            render_parametric_diagram("line_chart", {"values": [5]})
        with self.assertRaises(ValueError):
            render_parametric_diagram("concept_flow", {"nodes": [{"label": "Solo"}]})

    def test_unknown_diagram_template_rejected_in_validation(self):
        bad = copy.deepcopy(TOPIC)
        bad["diagram"] = {"template_type": "pie_chart_fake", "params": {}}
        from compiler.ingestion.pdf_parser import ExtractedTopicChunk
        chunk = ExtractedTopicChunk(
            chunk_id="topic_1", heading="1.1 TEST", page_numbers=[1],
            raw_text="Sample.", has_equations_hint=False, needs_vision_ocr=False,
        )
        with mock.patch.object(cc, "call_llm_json", side_effect=[bad, copy.deepcopy(TOPIC)]) as llm:
            topic, _ = cc.compile_topic_chunk(chunk, [], subject="Mathematics", language="en")
        self.assertEqual(llm.call_count, 2)
        self.assertEqual(topic.diagrams[0].template_type, "horizontal_block")

    def test_math_and_social_e2e_bundles_include_universal_diagrams(self):
        cases = [
            (
                "Mathematics",
                "en",
                {
                    "template_type": "venn_diagram",
                    "title_hi": "Even vs Prime Sets",
                    "params": {"left_label": "Even", "right_label": "Prime", "left_items": ["4", "6"], "both_items": ["2"], "right_items": ["3", "5"]},
                    "steps": [{"highlight_element_id": "intersection", "label_hi": "Intersection", "explanation_hi": "2 is both even and prime."}],
                },
                "intersection",
            ),
            (
                "Social Studies",
                "hi",
                {
                    "template_type": "timeline",
                    "title_hi": "National Movement Timeline",
                    "params": {"events": [{"year": "1919", "title": "Rowlatt", "note": "Act"}, {"year": "1930", "title": "Dandi", "note": "March"}, {"year": "1942", "title": "Quit India", "note": "Call"}]},
                    "steps": [{"highlight_element_id": "event-2", "label_hi": "1930", "explanation_hi": "Dandi March started in 1930."}],
                },
                "event-2",
            ),
        ]
        for subject, lang, diag_spec, expected_id in cases:
            with self.subTest(subject=subject):
                topic_data = copy.deepcopy(TOPIC)
                topic_data["diagram"] = diag_spec
                topic_data["diagnostic_quiz"]["sympy_expression"] = None
                extras_data = copy.deepcopy(EXTRAS)
                extras_data["glossary"] = [
                    {"term_en": "Net Force", "meaning_hi": "Combined force", "phonetic_en": "net fors", "phonetic_hi": "net fors"}
                ]

                def _llm(**kwargs):
                    return copy.deepcopy(extras_data if "prerequisite" in kwargs["user_prompt"] else topic_data)

                with mock.patch.object(cc, "call_llm_json", side_effect=_llm), \
                     mock.patch.object(packaging, "synthesize_clip", fake_tts):
                    res = self.post(make_pdf(), sections="4.4", subject=subject, language=lang, grade_level="Class 10")
                self.assertEqual(res.status_code, 200, res.text if res.status_code != 200 else "")
                z = zipfile.ZipFile(io.BytesIO(res.content))
                lessons = json.loads(z.read("lessons.json"))
                diag = lessons["topics"][0]["diagrams"][0]
                self.assertEqual(diag["template_type"], diag_spec["template_type"])
                self.assertIn("<svg", diag["svg_markup"])
                self.assertEqual(diag["steps"][0]["highlight_element_id"], expected_id)

    def test_normalize_math_for_speech_maps_symbols(self):
        from compiler.audio.tts_generator import normalize_math_for_speech

        self.assertEqual(normalize_math_for_speech("a ∈ A"), "a belongs to A")
        self.assertEqual(normalize_math_for_speech("b ∉ A"), "b does not belong to A")
        self.assertEqual(normalize_math_for_speech("A ∪ B"), "A union B")
        self.assertEqual(normalize_math_for_speech("A ∩ B"), "A intersection B")
        self.assertEqual(normalize_math_for_speech("A ⊂ B"), "A is a proper subset of B")
        self.assertEqual(normalize_math_for_speech("A ⊆ B"), "A is a subset of B")
        self.assertEqual(normalize_math_for_speech("A ⊄ B"), "A is not a subset of B")
        self.assertEqual(normalize_math_for_speech("A = ∅"), "A equals empty set")
        self.assertEqual(normalize_math_for_speech("x ≤ 5 और y ≥ 2"), "x less than or equal to 5 और y greater than or equal to 2")
        self.assertEqual(normalize_math_for_speech("x <= 5, y >= 2, x != y"), "x less than or equal to 5, y greater than or equal to 2, x not equal to y")
        self.assertEqual(normalize_math_for_speech("कर्ली ब्रैकेट { } में लिखना"), "कर्ली ब्रैकेट में लिखना")
        self.assertEqual(normalize_math_for_speech("उदाहरण के लिए: {2,4,6}"), "उदाहरण के लिए: 2, 4, 6")
        self.assertEqual(
            normalize_math_for_speech("{x: x < 10 और x > 0}"),
            "x such that x less than 10 और x greater than 0",
        )
        # Stray unmatched braces are stripped cleanly
        self.assertEqual(normalize_math_for_speech("{x < 5"), "x less than 5")

    def test_synthesize_clip_sends_normalized_math_and_preserves_original_text(self):
        import asyncio
        import tempfile
        from compiler.audio import tts_generator

        captured = {}

        class FakeCommunicate:
            def __init__(self, text, voice, rate, boundary):
                captured["text"] = text

            async def stream(self):
                yield {"type": "audio", "data": b"fake-mp3-bytes"}
                yield {"type": "WordBoundary", "offset": 0, "duration": 2_000_000, "text": "x"}
                yield {"type": "WordBoundary", "offset": 2_000_000, "duration": 2_000_000, "text": "less"}
                yield {"type": "WordBoundary", "offset": 4_000_000, "duration": 2_000_000, "text": "than"}
                yield {"type": "WordBoundary", "offset": 6_000_000, "duration": 2_000_000, "text": "10"}

        raw = "{x: x < 10}"
        with tempfile.TemporaryDirectory() as tmp:
            audio_p = Path(tmp) / "clip.mp3"
            cap_p = Path(tmp) / "clip.json"
            with mock.patch.object(tts_generator.edge_tts, "Communicate", FakeCommunicate), \
                 mock.patch.object(tts_generator, "_compress_audio_if_ffmpeg", lambda p: None):
                asyncio.run(tts_generator.synthesize_clip(raw, audio_p, cap_p))
            payload = json.loads(cap_p.read_text(encoding="utf-8"))

        self.assertEqual(captured["text"], "x such that x less than 10")
        self.assertEqual(payload["text"], raw)
        self.assertEqual(payload["spoken_text"], "x such that x less than 10")
        self.assertEqual([c["text"] for c in payload["cues"]], ["x", "less", "than", "10"])

    def test_venn_diagram_empty_intersection_and_wide_geometry(self):
        import xml.etree.ElementTree as ET
        d = render_parametric_diagram(
            "venn_diagram",
            {
                "universal_label": "All Sets",
                "left_label": "Finite Sets",
                "right_label": "Infinite Sets",
                "left_items": ["{1,2,3,4,5}", "{a,b,c,d,e,f}", "{Monday,Tuesday}"],
                "right_items": ["{1,2,3,...}", "{1,3,5,...}", "{...,-2,-1,0,...}"],
                "both_items": [],
            },
            title_hi="Finite और Infinite सेट्स का विभाजन",
        )
        root = ET.fromstring(d.svg_markup)
        self.assertEqual(root.attrib.get("viewBox"), "0 0 520 278")
        ns = {"s": "http://www.w3.org/2000/svg"}
        inter_g = root.find(".//s:g[@id='intersection']", ns)
        self.assertIsNotNone(inter_g)
        # Empty intersection should NOT render a tan box; it renders ∅ + None cleanly
        self.assertIsNone(inter_g.find("s:rect", ns))
        self.assertIn("∅", d.svg_markup)
        self.assertIn("None", d.svg_markup)

    def test_full_math_notations_for_speech(self):
        from compiler.audio.tts_generator import normalize_math_for_speech

        cases = [
            # Set-builder with pipe & blackboard bold
            ("{x | x ∈ ℝ and x ≥ 0}", "x such that x belongs to real numbers and x greater than or equal to 0"),
            # Logic & quantifiers
            ("∀x ∈ ℕ, ∃y ∈ ℤ: y ≠ x ⇒ x + y > 0", "for all x belongs to natural numbers, there exists y belongs to integers: y not equal to x implies x plus y greater than 0"),
            ("∴ A ≅ B ∵ ∠ABC = 90°", "therefore A is congruent to B because angle ABC equals 90 degrees"),
            # Arithmetic, fractions, roots & powers
            ("x² + y³ = √(a² + b²)", "x squared plus y cubed equals square root of (a squared plus b squared)"),
            ("x^2 + 2^n, ½ + ¼ = ¾", "x squared plus 2 to the power of n, one half plus one quarter equals three quarters"),
            ("10⁻¹² vs f⁻¹(x)", "10 to the power of -12 vs f inverse (x)"),
            # Calculus & linear algebra
            ("∫ f(x) dx = ∑ aᵢ + ∂z/∂x", "integral of f(x) dx equals summation of a i plus partial derivative of z/ partial derivative of x"),
            ("Aᵀ · B = |x| + ‖v‖", "A transpose dot B equals modulus of x plus norm of v"),
            # Geometry, trig & Greek letters
            ("△ABC: AB ∥ CD, EF ⊥ GH, θ = π/3", "triangle ABC: AB parallel to CD, EF perpendicular to GH, theta equals pi/3"),
            ("σ, μ, λ, Δx → 0", "sigma, mu, lambda, delta x to 0"),
            # Roster ellipsis
            ("{1,2,3,...}", "1, 2, 3, and so on"),
        ]
        for raw, expected in cases:
            with self.subTest(raw=raw):
                self.assertEqual(normalize_math_for_speech(raw), expected)


if __name__ == "__main__":
    unittest.main()
