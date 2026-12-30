"""
VidyaCompile v2 — Automated Offline Unit & API Tests (Person A)
Run from the repository root:
    python -m unittest compiler.test_compiler -v
"""

from __future__ import annotations

import unittest
from fastapi.testclient import TestClient

from compiler.api.main import app
from compiler.build_mock_bundle import build_sample_package
from compiler.neuro_symbolic.math_verifier import verify_lessons_math, verify_math_answer
from compiler.neuro_symbolic.svg_generator import render_parametric_diagram
from compiler.validation.report_builder import build_validation_report


class TestVidyaCompileCompiler(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(app)

    def test_health_endpoint_reports_zero_retention(self) -> None:
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["schema_version"], "2.0.0")
        self.assertIn("zero-retention", data["retention_policy"])

    def test_languages_endpoint_lists_hindi(self) -> None:
        resp = self.client.get("/api/languages")
        self.assertEqual(resp.status_code, 200)
        self.assertIn("hi", resp.json()["languages"])

    def test_compile_endpoint_rejects_non_pdf(self) -> None:
        resp = self.client.post(
            "/api/compile",
            files={"pdf_file": ("notes.txt", b"not a pdf", "text/plain")},
            data={"language": "hi"},
        )
        self.assertEqual(resp.status_code, 400)

    def test_compile_endpoint_rejects_unsupported_language(self) -> None:
        resp = self.client.post(
            "/api/compile",
            files={"pdf_file": ("chapter.pdf", b"%PDF-1.4 fake", "application/pdf")},
            data={"language": "xx"},
        )
        self.assertEqual(resp.status_code, 400)

    def test_sympy_verifier_passes_valid_and_catches_wrong_math(self) -> None:
        ok = verify_math_answer("(10 - 4) / 2", "3 m/s² (दाईं ओर)")
        self.assertTrue(ok.passed)

        wrong = verify_math_answer("(10 - 4) / 2", "7 m/s²")
        self.assertFalse(wrong.passed)

        unsafe = verify_math_answer("__import__('os').system('echo hi')", "0")
        self.assertFalse(unsafe.passed)

    def test_parametric_svg_templates_have_aria_metadata(self) -> None:
        specs = [
            ("horizontal_block", {"mass_kg": 2, "force_right_n": 10, "force_left_n": 4}),
            ("inclined_plane", {"mass_kg": 5, "angle_deg": 30, "friction_n": 5}),
            ("pulley", {"mass1_kg": 3, "mass2_kg": 5}),
            ("force_vectors", {"label": "2 kg", "right_n": 10, "left_n": 4, "up_n": 20, "down_n": 20}),
        ]
        for template_type, params in specs:
            diag = render_parametric_diagram(template_type, params)
            self.assertIn("<svg", diag.svg_markup)
            self.assertIn("<title", diag.svg_markup)
            self.assertIn("<desc", diag.svg_markup)
            self.assertTrue(len(diag.element_ids) >= 3)

    def test_mock_bundle_passes_full_validation(self) -> None:
        package, _ = build_sample_package()
        sym_stats = verify_lessons_math(package.lessons)
        report = build_validation_report(
            lessons=package.lessons,
            glossary_items=package.manifest.glossary,
            sympy_stats=sym_stats,
            original_pdf_kb=1420.0,
            bundle_zip_kb=650.0,
            audio_total_kb=580.0,
            compile_time_sec=12.0,
        )
        self.assertEqual(report.sympy_pass_rate, 100.0)
        self.assertEqual(report.term_lock_pass_rate, 100.0)
        self.assertLess(
            report.avg_words_per_sentence_simplified,
            report.avg_words_per_sentence_exam_ready,
        )


if __name__ == "__main__":
    unittest.main()