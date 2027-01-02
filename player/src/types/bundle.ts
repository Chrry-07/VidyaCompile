// Types aligned with ../schema/bundle.schema.json (BundlePackageSchema v2.0.0)

export interface GlossaryItem {
  term_en: string
  meaning_hi: string
  phonetic_en: string
  phonetic_hi: string
  audio_path: string
}

export type LessonLanguage = 'hi' | 'hi-en' | 'en'

export const LANGUAGE_LABELS: Record<LessonLanguage, string> = {
  hi: 'हिन्दी (Hindi)',
  'hi-en': 'Hinglish',
  en: 'English',
}

export interface BundleManifest {
  bundle_id: string
  schema_version: string
  chapter_title: string
  subject: string
  grade_level?: string
  language: string
  created_at: string
  byoc_notice: string
  source_attribution: string
  glossary: GlossaryItem[]
}

export interface PrerequisiteQuestion {
  question_id: string
  prompt_hi: string
  options: Record<'A' | 'B' | 'C' | 'D', string>
  correct_key: 'A' | 'B' | 'C' | 'D'
  explanation_hi: string
}

export interface RefresherCard {
  card_id: string
  title_hi: string
  body_hi: string
  key_takeaway_hi: string
}

export interface PrerequisiteModule {
  routing_threshold: number
  diagnostic_questions: PrerequisiteQuestion[]
  refresher_cards: RefresherCard[]
}

export interface DualModeExplanation {
  simplified_hi: string
  exam_ready_hi: string
  simplified_audio_path: string
  simplified_caption_path: string
  exam_ready_audio_path: string
  exam_ready_caption_path: string
  locked_terms_used: string[]
}

export interface EquationStep {
  step_number: number
  expression_latex: string
  explanation_hi: string
  audio_path: string
  caption_path: string
}

export interface EquationWalkthrough {
  equation_id: string
  latex: string
  mathml: string
  verbalized_hi: string
  steps: EquationStep[]
}

export interface DiagramStep {
  step_number: number
  highlight_element_id: string
  label_hi: string
  explanation_hi: string
  audio_path: string
}

export interface DiagramWalkthrough {
  diagram_id: string
  template_type:
    | 'horizontal_block'
    | 'inclined_plane'
    | 'pulley'
    | 'force_vectors'
    | 'venn_diagram'
    | 'coordinate_graph'
    | 'bar_chart'
    | 'line_chart'
    | 'timeline'
    | 'concept_flow'
  title_hi: string
  aria_description: string
  svg_markup: string
  steps: DiagramStep[]
}

export interface WorkedExample {
  example_id: string
  problem_hi: string
  given_values: Record<string, string>
  solution_steps_hi: string[]
  final_answer: string
  sympy_expression: string
  sympy_verified: boolean
}

export interface QuizOption {
  key: 'A' | 'B' | 'C' | 'D'
  text_hi: string
  is_correct: boolean
  misconception_id?: string | null
}

export interface VerificationQuestion {
  prompt_hi: string
  options: Record<'A' | 'B' | 'C' | 'D', string>
  correct_key: 'A' | 'B' | 'C' | 'D'
  success_feedback_hi: string
  sympy_expression?: string | null
  sympy_verified: boolean
}

export interface RemediationNode {
  misconception_id: string
  diagnosis_label_en: string
  diagnosis_label_hi: string
  simpler_explanation_hi: string
  audio_path: string
  caption_path: string
  micro_worked_example_hi: string
  verification_question: VerificationQuestion
}

export interface DiagnosticQuestion {
  question_id: string
  prompt_hi: string
  options: QuizOption[]
  sympy_expression?: string | null
  sympy_verified: boolean
  remediations: Record<string, RemediationNode>
}

export interface Topic {
  topic_id: string
  title_en: string
  title_hi: string
  duration_min?: number
  concept_en?: string
  explanations: DualModeExplanation
  equations: EquationWalkthrough[]
  diagrams: DiagramWalkthrough[]
  worked_examples: WorkedExample[]
  diagnostic_quizzes: DiagnosticQuestion[]
}

export interface FormulaItem {
  name_en: string
  latex: string
  meaning_hi: string
}

export interface ChapterSummary {
  one_screen_points_hi: string[]
  formula_sheet: FormulaItem[]
}

export interface Flashcard {
  card_id: string
  front_hi: string
  back_hi: string
  locked_terms: string[]
}

export interface DoubtEntry {
  doubt_id: string
  question_hi: string
  keywords: string[]
  answer_hi: string
  related_topic_id: string
  audio_path: string
}

export interface TranscriptSegment {
  segment_id: string
  start_sec: number
  end_sec: number
  text_original: string
  text_hi: string
  key_concept?: string | null
}

export interface LessonsDocument {
  prerequisites: PrerequisiteModule
  topics: Topic[]
  summary: ChapterSummary
  flashcards: Flashcard[]
  doubt_bank: DoubtEntry[]
  transcript_segments: TranscriptSegment[]
}

export interface ValidationReport {
  sympy_total_checks: number
  sympy_passed_checks: number
  sympy_pass_rate: number
  term_lock_total_checks: number
  term_lock_passed_checks: number
  term_lock_pass_rate: number
  avg_words_per_sentence_simplified: number
  avg_words_per_sentence_exam_ready: number
  compile_time_sec: number
  original_pdf_kb: number
  bundle_zip_kb: number
  audio_total_kb: number
  warnings: string[]
}

export interface BundlePackage {
  manifest: BundleManifest
  lessons: LessonsDocument
  validation_report: ValidationReport
}

export type LearningMode = 'simplified' | 'exam_ready'

export type NavRoute =
  | 'dashboard'
  | 'bundles'
  | 'compile'
  | 'progress'
  | 'doubts'
  | 'glossary'
  | 'accessibility'
  | 'settings'
  | 'lesson'
  | 'diagnostic'
  | 'mastery'

export interface QueuedDoubt {
  id: string
  text: string
  topicId: string
  createdAt: string
  status: 'queued' | 'answered_local'
}

export interface LeitnerCardState {
  cardId: string
  box: 1 | 2 | 3
  nextReviewAt: string
  reviews: number
}

export interface CaptionCue {
  start_sec: number
  end_sec: number
  text: string
}

export interface CaptionTrack {
  voice?: string
  text: string
  cues: CaptionCue[]
}

export interface UserProgress {
  completedTopics: string[]
  masteredQuizzes: string[]
  quizAttempts: number
  quizCorrect: number
  bookmarkedTerms: string[]
  diagnosticScore: number | null
  lastTopicId: string
  streakDays: number
  lastActiveDate?: string | null
}

export interface AccessibilitySettings {
  highContrastDark: boolean
  audioFirstMode: boolean
  talkBackSafeMute: boolean
  playbackRate: number
  autoShowTranscripts: boolean
  phoneticInline: boolean
  syncedHighlights: boolean
  visualCuesEnhanced: boolean
  fontSizeScale: number // 0.9 to 1.3
  lineHeight: number // 1.5 to 2.1
  letterSpacing: number // 0 to 0.08 em
  sentenceChunking: boolean
  dyslexiaLatinFont: boolean
  readingRuler: boolean
  verbalizeDiagramsDefault: boolean
}

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  highContrastDark: false,
  audioFirstMode: false,
  talkBackSafeMute: false,
  playbackRate: 1,
  autoShowTranscripts: true,
  phoneticInline: false,
  syncedHighlights: true,
  visualCuesEnhanced: true,
  fontSizeScale: 1,
  lineHeight: 1.7,
  letterSpacing: 0.01,
  sentenceChunking: false,
  dyslexiaLatinFont: false,
  readingRuler: false,
  verbalizeDiagramsDefault: true,
}

export const DEFAULT_PROGRESS: UserProgress = {
  completedTopics: [],
  masteredQuizzes: [],
  quizAttempts: 0,
  quizCorrect: 0,
  bookmarkedTerms: [],
  diagnosticScore: null,
  lastTopicId: '',
  streakDays: 0,
  lastActiveDate: null,
}
