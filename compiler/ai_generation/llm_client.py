"""
VidyaCompile v2 — OpenAI-Compatible JSON LLM Client (Person A)
Reads LLM_API_KEY, LLM_BASE_URL, and LLM_MODEL from .env (default: Groq free tier)
and guarantees parsed Python dicts with automatic retry on transient errors.
"""

from __future__ import annotations

import json
import os
import re
import time
from typing import Any, Dict, Optional

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()


def get_llm_client() -> tuple[OpenAI, str]:
    api_key = os.getenv("LLM_API_KEY")
    if not api_key or "paste_your" in api_key or api_key.startswith("your_"):
        raise RuntimeError(
            "LLM_API_KEY is missing or still a placeholder in your .env file."
        )
    base_url = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")
    model = os.getenv("LLM_MODEL", "openai/gpt-oss-120b")
    return OpenAI(api_key=api_key, base_url=base_url), model


def _extract_json_text(raw_text: str) -> str:
    """Strip accidental markdown code fences and isolate the outer JSON object."""
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        return cleaned[start : end + 1]
    return cleaned


def call_llm_json(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.2,
    max_tokens: int = 4096,
    retries: int = 2,
    model_override: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Send a prompt to the configured LLM and return a validated JSON dictionary.
    Retries automatically if the model returns malformed JSON or hits a brief rate limit.
    """
    client, default_model = get_llm_client()
    chosen_model = model_override or default_model
    last_error: Optional[Exception] = None

    for attempt in range(retries + 1):
        try:
            extra = {"reasoning_effort": "low"} if "gpt-oss" in chosen_model else {}
            response = client.chat.completions.create(
                extra_body=extra or None,
                model=chosen_model,
                temperature=temperature,
                max_tokens=max_tokens,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            if response.choices[0].finish_reason == "length":
                raise ValueError("LLM reply was cut off at max_tokens")
            content = response.choices[0].message.content or ""
            json_str = _extract_json_text(content)
            parsed = json.loads(json_str)
            if not isinstance(parsed, dict):
                raise ValueError("LLM returned valid JSON, but root element was not an object.")
            return parsed

        except Exception as exc:
            last_error = exc
            if attempt < retries:
                time.sleep(30.0 if "429" in str(exc) else 2.0 * (attempt + 1))

    raise RuntimeError(f"LLM JSON call failed after {retries + 1} attempts: {last_error}")