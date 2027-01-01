"""
VidyaCompile v2 — Deterministic SymPy Physics Math Verifier (Person A)
Independently evaluates `sympy_expression` strings from worked examples,
diagnostic MCQs, and paired verification questions to prevent LLM arithmetic errors.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from typing import List, Optional, Tuple

from sympy import Abs, Float, Integer, Rational, Symbol, cos, pi, sin, sqrt, tan
from sympy.parsing.sympy_parser import (
    convert_xor,
    parse_expr,
    standard_transformations,
)

from compiler.schemas import LessonsDocument

# Restricted math-only namespace (prevents arbitrary code execution)
SAFE_GLOBALS = {
    "__builtins__": {},
    "Integer": Integer,
    "Float": Float,
    "Rational": Rational,
    "Symbol": Symbol,
    "sin": sin,
    "cos": cos,
    "tan": tan,
    "sqrt": sqrt,
    "pi": pi,
    "Abs": Abs,
    "abs": Abs,
}

FORBIDDEN_TOKENS = ("__", "import", "lambda", "open", "exec", "eval", ";")
TRANSFORMATIONS = standard_transformations + (convert_xor,)


@dataclass
class MathCheckResult:
    expression: str
    expected_text: str
    computed_value: Optional[float]
    extracted_numbers: List[float]
    passed: bool
    reason: str


def safe_evaluate_expression(expression: str) -> float:
    """Safely evaluate a physics math expression string using SymPy."""
    cleaned = expression.strip()
    if not cleaned:
        raise ValueError("Empty expression")

    lowered = cleaned.lower()
    # Block huge powers and attribute access, which could hang or escape the parser
    if len(cleaned) > 200 or lowered.count("**") + lowered.count("^") > 3 or re.search(r"\.\s*[a-z_]", lowered) or re.search(r"(\*\*|\^)\s*\(?\s*\d{3,}", lowered):
        raise ValueError(f"Expression is too complex or unsafe: {expression!r}")
    if any(token in lowered for token in FORBIDDEN_TOKENS):
        raise ValueError(f"Unsafe token found in expression: {expression!r}")

    # Allow standard degree helper like sin(30*pi/180) and standard arithmetic
    sym_expr = parse_expr(
        cleaned,
        local_dict={},
        global_dict=SAFE_GLOBALS,
        transformations=TRANSFORMATIONS,
        evaluate=True,
    )
    numeric = float(sym_expr.evalf())
    if math.isnan(numeric) or math.isinf(numeric):
        raise ValueError(f"Expression evaluated to non-finite value: {numeric}")
    return numeric


def extract_numbers_from_answer(answer_text: str) -> List[float]:
    """
    Extract numeric values from an answer string while ignoring unit exponents
    like `m/s^2`, `m/s²`, or `s^-2`, and supporting scientific notation (`2e3`, `2 × 10^3`).
    """
    # Convert "2.5 × 10^3" / "2.5 * 10**3" into "2.5e3" before stripping unit exponents
    cleaned = re.sub(
        r"([-+]?\d+(?:\.\d+)?)\s*[×x*]\s*10\s*(?:\^|\*\*)\s*\(?\s*([-+]?\d+)\s*\)?",
        r"\1e\2",
        answer_text,
        flags=re.IGNORECASE,
    )
    # Strip unit exponents so "3 m/s^2" does not falsely extract "2"
    cleaned = re.sub(r"(?:m/s|s|m)\s*\^?\s*-?[²³23]", " ", cleaned, flags=re.IGNORECASE)
    cleaned = cleaned.replace("²", " ").replace("³", " ")
    cleaned = re.sub(r"(?<=\d),(?=\d{3})", "", cleaned)  # 1,000 -> 1000
    matches = re.findall(r"[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?", cleaned)
    return [float(m) for m in matches]


def verify_math_answer(
    sympy_expression: Optional[str],
    expected_answer_text: str,
    rel_tol: float = 0.02,
    abs_tol: float = 0.05,
) -> MathCheckResult:
    """
    Evaluate `sympy_expression` and check if it matches a number in `expected_answer_text`.
    Small tolerance handles rounding (e.g., 3.33 vs 3.333 or g=9.8 vs 9.81).
    """
    if not sympy_expression or not sympy_expression.strip():
        return MathCheckResult(
            expression="",
            expected_text=expected_answer_text,
            computed_value=None,
            extracted_numbers=[],
            passed=False,
            reason="No sympy_expression provided",
        )

    try:
        computed = safe_evaluate_expression(sympy_expression)
    except Exception as exc:
        return MathCheckResult(
            expression=sympy_expression,
            expected_text=expected_answer_text,
            computed_value=None,
            extracted_numbers=[],
            passed=False,
            reason=f"SymPy parse/eval failed: {exc}",
        )

    numbers = extract_numbers_from_answer(expected_answer_text)
    if not numbers:
        return MathCheckResult(
            expression=sympy_expression,
            expected_text=expected_answer_text,
            computed_value=round(computed, 4),
            extracted_numbers=[],
            passed=False,
            reason="No numeric value found in expected answer text",
        )

    # Compare only the final value: the first number after the last "=", else the first number
    final = extract_numbers_from_answer(expected_answer_text.rsplit("=", 1)[-1]) or numbers
    matched = math.isclose(computed, final[0], rel_tol=rel_tol, abs_tol=abs_tol)
    if matched:
        return MathCheckResult(
            expression=sympy_expression,
            expected_text=expected_answer_text,
            computed_value=round(computed, 4),
            extracted_numbers=numbers,
            passed=True,
            reason="Matched SymPy calculation",
        )

    return MathCheckResult(
        expression=sympy_expression,
        expected_text=expected_answer_text,
        computed_value=round(computed, 4),
        extracted_numbers=numbers,
        passed=False,
        reason=f"Mismatch: SymPy={round(computed, 4)}, answer numbers={numbers}",
    )


def verify_lessons_math(lessons: LessonsDocument) -> Tuple[int, int, List[str]]:
    """
    Run SymPy verification across every worked example, diagnostic quiz,
    and paired verification question inside a LessonsDocument.
    Mutates `sympy_verified` flags in place and returns (total, passed, warnings).
    """
    total = 0
    passed = 0
    warnings: List[str] = []

    for topic in lessons.topics:
        # 1. Worked examples
        for ex in topic.worked_examples:
            if not ex.sympy_expression:
                continue
            total += 1
            res = verify_math_answer(ex.sympy_expression, ex.final_answer)
            ex.sympy_verified = res.passed
            if res.passed:
                passed += 1
            else:
                warnings.append(f"WorkedExample {ex.example_id}: {res.reason}")

        # 2. Diagnostic quizzes & paired verification questions
        for quiz in topic.diagnostic_quizzes:
            if quiz.sympy_expression:
                correct_opt = next((o for o in quiz.options if o.is_correct), None)
                if correct_opt:
                    total += 1
                    res = verify_math_answer(quiz.sympy_expression, correct_opt.text_hi)
                    quiz.sympy_verified = res.passed
                    if res.passed:
                        passed += 1
                    else:
                        warnings.append(f"DiagnosticQuiz {quiz.question_id}: {res.reason}")

            for rem_key, rem in quiz.remediations.items():
                vq = rem.verification_question
                if vq.sympy_expression:
                    correct_text = vq.options.get(vq.correct_key, "")
                    total += 1
                    res = verify_math_answer(vq.sympy_expression, correct_text)
                    vq.sympy_verified = res.passed
                    if res.passed:
                        passed += 1
                    else:
                        warnings.append(
                            f"VerificationQuestion {quiz.question_id}/{rem_key}: {res.reason}"
                        )

    return total, passed, warnings


if __name__ == "__main__":
    # Built-in self-test: 3 valid physics expressions + 1 intentional LLM mistake
    tests = [
        ("(10 - 4) / 2", "3 m/s² (दाईं ओर)"),
        ("(20 - 5) / 5", "3 m/s^2"),
        ("10 * 9.8 * sin(30 * pi / 180)", "49 N"),
        ("(10 - 4) / 2", "7 m/s² (wrong LLM answer)"),
    ]
    print("Running SymPy Math Verifier self-test:")
    for expr, ans in tests:
        result = verify_math_answer(expr, ans)
        status = "PASS" if result.passed else "FAIL"
        print(f"  [{status}] expr={expr!r} | ans={ans!r} -> {result.reason}")