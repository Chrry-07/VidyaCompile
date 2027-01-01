# VidyaCompile v2 — Compiler Architecture & Responsible AI (`compiler/`)

**Owner:** Person A — AI Compiler, Neuro-Symbolic Verification & Speech Pipeline  
**Flagship Language:** Hindi (`hi` — conversational Devanagari with locked English exam terms; compiler parameterized for future Indic languages)  
**Target Domain:** NCERT Class 11 Physics (*Laws of Motion*)

---

## 1. Core Architectural Philosophy: Compile Once, Tutor Offline

Most AI education tools rely on live cloud chatbots, failing learners on budget Android phones with intermittent connectivity and incurring recurring per-student API costs. **VidyaCompile** shifts 100% of GenAI, Speech-to-Text, and Text-to-Speech computation to **compile time**:

1. A teacher or student uploads an English chapter PDF (and optional lecture audio clip) once.
2. The `compiler/` pipeline produces a static, self-contained, verified **`bundle.zip`**.
3. Students import the bundle once into the offline PWA (`player/`) or share it phone-to-phone, learning with **0 KB/s runtime bandwidth** and **₹0 marginal cloud AI cost per learner**.

```text
English PDF (+ Optional Lecture Audio .mp3/.wav) + language="hi"
       │
       ├──► PyMuPDF text extraction (no OCR yet) (compiler/ingestion/pdf_parser.py)
       ├──► Tier 1 Compile-Time STT: Whisper Large v3 Turbo (compiler/ingestion/lecture_stt.py)
       │
       ├──► Terminology-Locked Hindi GenAI Compiler (compiler/ai_generation/content_compiler.py)
       │      ├── Reviewed Glossary Lock (samples/glossary_hi.json)
       │      ├── Calibrated Simplified & Exam-Ready Hindi Explanations
       │      ├── 3-Question Pre-Flight Diagnostic + 2 Refresher Cards
       │      ├── Misconception-to-Mastery Remediation Trees + Paired Isomorphic Questions
       │      └── Summary, Active-Recall Flashcards, Offline Doubt Bank & Bilingual Transcripts
       │
       ├──► Neuro-Symbolic Truth Layer (compiler/neuro_symbolic/)
       │      ├── SymPy Math Verifier (math_verifier.py) — validates numericals & MCQs
       │      └── Parametric Accessible SVG Generator (svg_generator.py) — accurate FBDs + ARIA
       │
       ├──► Hindi TTS & Synced Timestamps (compiler/audio/tts_generator.py)
       │      └── edge-tts (hi-IN-SwaraNeural) + optional 24 kbps mono FFmpeg + JSON word cues
       │
       ├──► Automated Validation & Teacher Review Export (compiler/validation/report_builder.py)
       │      └── SymPy %, Term-Lock %, Readability Delta, Misconception Integrity, Review CSV
       │
       └──► FastAPI Zero-Retention Packager (compiler/api/main.py)
              └── Deletes all temp uploads before returning static `bundle.zip`
```

---

## 2. Technology Stack & GenAI Components

| Layer | Component / Model | Role & Why Chosen |
| :--- | :--- | :--- |
| **API & Packaging** | Python, FastAPI, Pydantic v2, `zipfile` | Strict schema enforcement (`schema/bundle.schema.json`) and in-memory zip streaming. |
| **PDF Ingestion** | `PyMuPDF` (`fitz`) | Clean text extraction, hyphen repair, section chunking. Scanned PDFs are refused. |
| **Tier 1 Lecture STT** | Whisper Large v3 Turbo (Groq OpenAI-compatible API) | Converts optional teacher lecture audio into timestamped segments at compile time—avoiding 100+ MB ASR models on budget phones. |
| **Content & Misconception LLM** | `openai/gpt-oss-120b` (via OpenAI-compatible JSON endpoint) | Generates natural Devanagari explanations with locked English keywords, plausible distractor misconceptions, paired verification questions, and offline doubt banks. |
| **Deterministic Math Verification** | `SymPy` (sandboxed math-only namespace) | Independently evaluates every numerical `sympy_expression` across worked examples, quizzes, and verification items. |
| **Deterministic Visuals** | Parametric Python SVG Engine | Generates crisp, physically accurate Free Body Diagrams (`horizontal_block`, `inclined_plane`, `pulley`, `force_vectors`) with `<title>`, `<desc>`, and fixed element IDs for step highlighting. |
| **Hindi TTS & Captions** | `edge-tts` (`hi-IN-SwaraNeural`) + optional `ffmpeg` | Produces compact offline MP3 clips and `WordBoundary` JSON timestamps for synchronized caption highlighting. |

---

## 3. Data Sources, Processing & BYOC Copyright Compliance

* **Test Material:** NCERT Class 11 Physics (*Laws of Motion*) plus a short original teacher lecture clip.
* **Strict BYOC (Bring Your Own Content) Architecture:** NCERT terms prohibit redistributing copyrighted textbook pages or bundling textbooks inside software products. VidyaCompile does not copy PDF pages or figures into `bundle.zip`. Text originality is requested in the prompt but not automatically checked.
* **Transformative Output Only:** The compiled bundle contains exclusively original Hindi-English explanations, deterministic parametric diagrams, original verified practice items, and locked technical glossary terms. In production, pre-built shareable libraries target openly licensed OER (CC BY) and teacher-authored notes.

---

## 4. Security, Privacy & Responsible AI

1. **Zero File Retention on our server** (extracted text and lecture audio are sent to the LLM and STT provider): `POST /api/compile` processes uploaded PDFs and audio strictly inside Python's `tempfile.TemporaryDirectory`, packs `bundle.zip` in memory, and wipes all uploaded and intermediate files before sending the HTTP response (confirmed via header `X-VidyaCompile-Retention: zero-retention-temp-deleted`).
2. **Input & Execution Guardrails:** Enforces `.pdf` magic-byte (`%PDF`) verification, 25 MB upload caps, strict audio extension allow-lists, and a restricted SymPy namespace (`__builtins__: {}` + forbidden-token filter) preventing arbitrary code execution.
3. **Multi-Layer Content Validation (`validation_report.json`):**
   * **SymPy Pass Rate:** Deterministic numerical verification across all math items.
   * **Terminology-Lock Pass Rate:** Verifies exam-critical English terms remain untranslated inside Hindi explanations.
   * **Calibrated Readability Delta:** Measures average words per sentence in `simplified_hi` vs. `exam_ready_hi` (handling Devanagari `।` punctuation).
   * **Misconception Integrity:** Ensures every wrong MCQ option resolves to a complete remediation node and paired verification question.
4. **Human-in-the-Loop Teacher Sign-Off:** Exports `docs/teacher_review_sample.csv` (UTF-8-with-BOM for clean Hindi rendering in Excel) so subject teachers can audit sampled misconceptions and Hindi naturalness.

---

## 5. Compiler Benchmark Metrics (Measured from Validated Bundles)

| Metric | Validated Sample Bundle (`samples/laws-of-motion-hi-mock.zip`) | Live NCERT Run (`laws-of-motion-hi-compiled.zip`) |
| :--- | :--- | :--- |
| Original PDF Size (reference) | 1,420.0 KB | Run `python -m compiler.compile_cli --pdf <chapter.pdf> --subject Physics --language hi` |
| Compiled `bundle.zip` Size | **863.07 KB** (−39.2% vs. raw PDF) | Generated at compile time |
| Audio Footprint (24 MP3 clips) | **951.17 KB** (raw) / compressed inside zip + 8 `WordBoundary` JSONs | Uses `24 kbps` mono FFmpeg when installed |
| End-to-End Compile Time | **26.64 sec** (TTS + packaging) | Depends on LLM + TTS latency |
| Runtime Bandwidth / API Cost | **0 KB/s** & **₹0 per student** | **0 KB/s** & **₹0 per student** |
| SymPy Verification Pass Rate | **100.0% (5/5)** | Measured per run in `validation_report.json` |
| Terminology-Lock Pass Rate | **100.0% (10/10)** | Measured per run in `validation_report.json` |
| Avg Words/Sentence (Simplified vs. Exam-Ready) | **13.5 vs. 21.0** | Measured per run (Devanagari `।` safe) |

---

## 6. Integration Contract for `player/`

* **Start Compiler Locally:** `uvicorn compiler.api.main:app --reload --port 8000`
* **Readiness Check:** `GET http://127.0.0.1:8000/health`
* **Languages:** `GET /api/languages` (`hi` Hindi, `hi-en` Hinglish, `en` English)
* **Subjects:** `GET /api/subjects` (Physics, Math, Chemistry, Biology, CS, Economics, History, Geography, Political Science, Literature, General, or any custom subject)
* **Compile Endpoint:** `POST http://127.0.0.1:8000/api/compile` (`multipart/form-data`: `pdf_file` required, `audio_file` optional, `language="hi"|"hi-en"|"en"`, `subject="Physics"`, `grade_level="Class 11"`, `max_topics=3`, `sections=""`, `include_audio=true`)
* **Response:** `application/zip` containing `manifest.json`, `lessons.json`, `validation_report.json`, `audio/*.mp3`, and `captions/*.json` conforming strictly to `schema/bundle.schema.json`.
* **Exposed Response Headers:** `X-Bundle-Id`, `X-Bundle-Size-KB`, `X-SymPy-Pass-Rate`, `X-Term-Lock-Pass-Rate`, `X-VidyaCompile-Retention`, `X-VidyaCompile-Language`, `X-VidyaCompile-Subject`.