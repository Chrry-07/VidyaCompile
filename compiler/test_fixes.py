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
EXTRAS = {"prerequisites": {"diagnostic_questions": [dict(QUESTION, explanation_hi="x")] * 3}}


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
        Path("/tmp/e2e.zip").write_bytes(res.content)


if __name__ == "__main__":
    unittest.main()
