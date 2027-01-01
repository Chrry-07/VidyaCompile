# VidyaCompile — Compile Once, Learn Offline

> **GHCI 27 Hackathon · Round 2 Prototype · Problem Statement 2: Accessible Learning**  
> *Make education personal, inclusive, and accessible — in **Hindi**, **Hinglish**, or **English**, for **any subject**, with **0 KB/s runtime bandwidth** and **₹0 per-learner AI cost**.*

---

## 1. The Learner Group & Barrier We Solve

* **Primary Learner Group:** Regional-medium and first-generation Indian students (plus blind/low-vision, deaf/hard-of-hearing, and dyslexic learners) studying on budget Android phones with intermittent or zero connectivity.
* **The Core Barrier:** Textbooks, lectures, and AI tutors assume fluent English reading, continuous internet, high-end devices, and full vision/hearing. Students end up translating line by line, waiting for audio versions that never arrive, or getting stuck with no tutor when a concept breaks.
* **Flagship Proof Material:** Tested on **NCERT Class 11 Physics — Chapter 4: *Laws of Motion*** (`samples/laws-of-motion-hi-mock.zip` with 24 real Hindi MP3 clips and 8 word-level caption tracks). **Built to work for any subject** — Physics, Mathematics, Chemistry, Biology, Computer Science, Economics, History, Geography, Political Science, Literature, or any custom subject — in **Hindi (`hi`)**, **Hinglish (`hi-en`)**, or **English (`en`)**.

---

## 2. Core Innovation: Compile Once, Tutor Offline

Instead of running expensive, fragile cloud chatbots for every student query, **VidyaCompile moves 100% of GenAI, Speech-to-Text, and Text-to-Speech work to compile time**:

```text
Any Course PDF (+ Optional Lecture Audio) + Subject + Level + Language (hi | hi-en | en)
       │
       ├──► PyMuPDF Text Extraction (refuses scanned/corrupt PDFs; repairs hyphens)
       ├──► Tier 1 Compile-Time STT (Whisper Large v3 Turbo via Groq — optional)
       ├──► Terminology-Locked GenAI Compiler (openai/gpt-oss-120b JSON mode)
       │      ├── Dual Reading Levels: Simplified vs. Exam-Ready
       │      ├── Dynamic Subject Glossary (reviewed Physics lock or auto-extracted terms)
       │      ├── Pre-Flight Diagnostic + Refresher Cards
       │      ├── Per-Option Misconception-to-Mastery Trees + Paired Verification MCQs
       │      └── Summary, Active-Recall Flashcards, Offline Doubt Bank & Transcripts
       ├──► Neuro-Symbolic Truth Layer
       │      ├── SymPy Math Verifier (sandboxed namespace; catches LLM arithmetic errors)
       │      └── Parametric Accessible SVG Engine (4 Physics FBD templates + ARIA title/desc)
       ├──► Language-Matched Neural TTS + WordBoundary Captions
       │      └── edge-tts (hi-IN-SwaraNeural / en-IN-NeerjaNeural) + optional 24 kbps FFmpeg
       └──► FastAPI Zero-Retention Packager ──► Static `bundle.zip`
                                                     │
                                                     ▼
                                     Offline PWA Player (IndexedDB v2 + Workbox SW)
                                     0 KB/s runtime · ₹0/student · Works in Airplane Mode
```

### Why Judges Should Care
1. **Not another chatbot wrapper:** Deterministic SymPy verification catches wrong math *before* a student ever sees it; parametric Python SVGs eliminate hallucinated physics diagrams; every wrong MCQ option maps to its own tailored misconception diagnosis, remediation audio, and isomorphic follow-up question.
2. **Terminology-Lock Pedagogy:** Keeps exam-critical English terms (`Inertia`, `Net Force`, `Photosynthesis`, `Recursion`) intact inside natural Hindi/Hinglish prose so students understand concepts deeply *and* still pass English-keyword board/entrance exams.
3. **True Offline Multimodal Accessibility:** Real bundled MP3s + word-level `WordBoundary` caption tracks stored in IndexedDB v2, KaTeX + MathML + spoken equation forms, `aria-labelledby` SVG step highlighting, TalkBack-Safe Mute, High-Contrast Dark Mode (WCAG AA compliant), Reading Ruler, Sentence Chunking, and Dyslexia-Friendly Latin fallback.

---

## 3. Key Features

| Capability | Details |
| :--- | :--- |
| **3 Lesson Languages** | **Hindi (`hi`, Devanagari + locked English)**, **Hinglish (`hi-en`, Roman Hindi + English)**, and **English (`en`, Plain + Exam-Ready)** — selectable at compile time *and* switchable live inside the Lesson Player (with offline Devanagari → Hinglish transliteration). |
| **All Subjects Supported** | Presets for Physics, Mathematics, Chemistry, Biology, Computer Science, Economics, History, Geography, Political Science, Literature, General, **plus custom subjects**. Non-Physics chapters auto-generate their own tappable glossary and omit forced force diagrams. |
| **Pre-Flight Diagnostic** | Routes students below threshold to **Simplified Mode + Refresher Cards** and confident learners directly to **Exam-Ready Mode**. |
| **Misconception-to-Mastery Engine** | Every wrong option (`B`, `C`, `D`) triggers its *exact* mapped `misconception_id` diagnosis, simpler explanation, bundled audio, micro worked example, and paired verification MCQ. |
| **Offline Doubt Bank** | Fuzzy Hindi + English search via `MiniSearch` + IndexedDB "Ask Later" offline queue. |
| **Leitner Spaced Repetition** | 3-box flashcard queue, chapter cheat sheet, and real date-based study streak tracking. |
| **Real Backend Integration** | `CompileView` connects live to `POST /api/compile`, shows `/health` status, response validation headers, and offers a 1-click **Load Verified Hindi Audio Sample** (`863 KB`, 24 real MP3s) when running offline. |

---

## 4. Measurable Before-and-After (Access & Readability)

*From the validated sample bundle `samples/laws-of-motion-hi-mock.zip` (NCERT Class 11 Physics Ch. 4: Laws of Motion — real measured values, zero invented student trial claims):*

| Metric | Before (Raw English PDF / Cloud Chatbot) | After (VidyaCompile Offline `bundle.zip`) |
| :--- | :--- | :--- |
| **Language Access** | Dense academic English only | Hindi (Devanagari), Hinglish, or Plain English + locked exam terms |
| **File Footprint** | `1,420.0 KB` static textbook PDF | **`863.07 KB`** (`−39.2%`) including 24 MP3s + 8 word-caption JSONs |
| **Runtime Bandwidth** | Continuous cloud streaming / API calls | **`0 KB/s`** (fully offline in IndexedDB after one-time import) |
| **Per-Student AI Cost** | Recurring per-query token cost | **`₹0`** marginal cost per learner |
| **Reading Complexity (Avg Words/Sentence)** | `21.0` words/sentence (Exam-Ready) | **`13.5` words/sentence** (Simplified Hindi, `−35.7%`) |
| **Math Accuracy Guardrail** | Unchecked LLM arithmetic | **`100.0% (5/5)`** SymPy-verified |
| **Terminology Consistency** | Ad-hoc inconsistent translation | **`100.0% (10/10)`** Term-Lock verified |
| **WCAG Contrast (Primary/Emerald/Muted/Dark)** | Several tokens failed `< 4.5:1` | **WCAG 2.2 AA (`≥ 4.5:1`)** verified across light & dark themes |

---

## 5. Technology Stack

* **Backend Compiler (`compiler/`):** Python 3.12, FastAPI, Pydantic v2, `PyMuPDF`, `SymPy`, `edge-tts` (`hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`), optional `ffmpeg` (24 kbps mono), Groq OpenAI-compatible API (`openai/gpt-oss-120b` + `whisper-large-v3-turbo`).
* **Offline PWA Player (`player/`):** React 19, TypeScript, Vite 8, `vite-plugin-pwa` (Workbox, `woff2`-only precache), `idb` (IndexedDB v2 for bundles + MP3 blobs + caption JSONs), `JSZip`, `KaTeX`, `MiniSearch`, bundled `@fontsource/geologica` & `@fontsource/noto-sans-devanagari` (zero Google Fonts CDN calls).
* **Shared Data Contract (`schema/`):** Strict JSON Schema (`schema/bundle.schema.json`, v2.0.0) exported directly from Pydantic models.

---

## 6. Security, Privacy & Responsible AI

* **Zero File Retention on Compiler Server:** `POST /api/compile` handles PDFs and audio inside `tempfile.TemporaryDirectory`, packs `bundle.zip` in memory, and wipes all uploads before returning the response (`X-VidyaCompile-Retention: zero-retention-temp-deleted`).
* **Upload & Parser Safety:** Streaming chunked upload limits (25 MB cap prevents OOM DoS), `%PDF` magic-byte check, audio extension allow-list, graceful HTTP 422 on scanned/corrupt PDFs, timing-safe `secrets.compare_digest` check for optional `X-API-Token`, and zip-bomb caps (`250` entries / `50 MB` uncompressed) in the browser unpacker.
* **Sandboxed Execution & SVG Sanitization:** SymPy runs inside a restricted math-only namespace (`__builtins__: {}`, forbidden-token & huge-exponent filter). Compiler-generated `svg_markup` is parsed and sanitized in the browser via `DOMParser` (strips `<script>`, `<foreignObject>`, `on*` handlers, and `javascript:` URLs).
* **Strict BYOC Copyright Compliance:** Zero copyrighted textbook pages or images are bundled inside `bundle.zip`; only original transformative explanations, deterministic diagrams, and practice items are emitted.
* **Human-in-the-Loop Teacher Sign-Off:** Exports `docs/teacher_review_sample.csv` (UTF-8-with-BOM for clean Hindi display in Excel) so subject educators can audit physics accuracy, misconception diagnoses, and language naturalness.
* **Honest Transparency:** Live LLM/STT calls happen strictly at compile time (and extracted text/audio are sent only to the configured OpenAI-compatible provider). No synthetic student metrics are fabricated anywhere in the app.

---

## 7. Quick Start (Run Locally)

### A. Run the Offline PWA Player (works immediately without API keys!)
```bash
cd player
npm ci
npm run dev
```
1. Open the shown local URL in your browser.
2. Go to **My Study Bundles** → click **Load Verified Hindi Audio Sample** to load `laws-of-motion-hi-mock.zip` with **24 real Hindi MP3 clips**, **word-level `WordBoundary` synced captions**, **parametric FBD SVG**, and **per-option misconception remediation**.
3. Open **Lesson Player** to switch between **हिन्दी / Hinglish / English** and **Simplified / Exam-Ready**.

### B. Run the Live Compiler API (compile any subject PDF in `hi`, `hi-en`, or `en`)
```bash
cp .env.example .env   # Add your Groq (or OpenAI-compatible) API key
pip install -r compiler/requirements.txt
uvicorn compiler.api.main:app --reload --port 8000
```
* Swagger UI: `http://127.0.0.1:8000/docs`
* Languages: `GET http://127.0.0.1:8000/api/languages`
* Subjects: `GET http://127.0.0.1:8000/api/subjects`
* CLI example (any subject & language):
  ```bash
  python -m compiler.compile_cli --pdf path/to/chapter.pdf --subject Biology --grade-level "Class 10" --language hi-en --max-topics 3
  ```

### C. Run Automated Tests & Build Checks
```bash
# Backend (23 offline unit, security, SVG, SymPy, multi-subject & tri-language tests)
python3 -m unittest compiler.test_compiler compiler.test_fixes -v

# Frontend (lint, TypeScript, Vite production + PWA build)
cd player && npm run lint && npm run build
```

---

## 8. Scalability & Real-World Roadmap

* **Zero Marginal Cloud Cost at Scale:** Once a district education board, NGO, or teacher compiles an OER chapter into a `<1 MB` `bundle.zip`, it can be distributed via WhatsApp, Bluetooth, Nearby Share, SD cards, or low-bandwidth school portals to **thousands of learners at ₹0 extra API cost**.
* **Multi-Language Expansion:** The parameterized `LANGUAGE_PROFILES` and `edge-tts` voice routing make adding Tamil (`ta`), Telugu (`te`), Marathi (`mr`), Bengali (`bn`), and Kannada (`kn`) a small config addition — no architecture rewrite.
* **Future Enhancements:** On-device/compile-time OCR for scanned state-board textbooks, teacher sign-off dashboard consuming `teacher_review_sample.csv`, and offline peer-to-peer WebRTC/QR bundle sharing.

---

## 9. Repository Structure

```text
VidyaCompile/
├── compiler/                 # Python FastAPI compiler, SymPy verifier, SVG engine, TTS & CLI
│   ├── ai_generation/        # OpenAI-compatible client & tri-language/all-subject compiler
│   ├── api/                  # Zero-retention FastAPI server (/health, /api/languages, /api/subjects, /api/compile)
│   ├── audio/                # edge-tts neural narration + WordBoundary caption JSONs
│   ├── ingestion/            # PyMuPDF PDF parser & Whisper lecture STT
│   ├── neuro_symbolic/       # Sandboxed SymPy math verifier & parametric accessible SVG generator
│   ├── validation/           # Automated report builder & teacher review CSV exporter
│   ├── compile_cli.py        # One-command CLI for any subject & language
│   ├── schemas.py            # Pydantic v2 master contract -> schema/bundle.schema.json
│   ├── test_compiler.py      # Core unit & API tests
│   └── test_fixes.py         # Regression, security, SVG, SymPy, Biology/Hinglish tests
├── player/                   # Offline-first React + TypeScript + Vite PWA
│   ├── public/samples/       # On-demand verified Hindi MP3 sample bundle (not SW-precached)
│   └── src/                  # Components, offline DB v2/unpacker/audio/transliterator, views
├── samples/                  # Reviewed Hindi glossary & validated laws-of-motion-hi-mock.zip
├── schema/                   # Frozen JSON Schema v2.0.0 contract
└── docs/                     # Architecture details & teacher_review_sample.csv
```

---

## 10. Team

Built for **GHCI 27 Hackathon (Grace Hopper Celebration India 2027, KTPO Bengaluru)** by a team of two:
* **Compiler, Neuro-Symbolic Verification, Speech Pipeline & API** (`compiler/`)
* **Offline-First Accessible PWA Player & UX** (`player/`)
