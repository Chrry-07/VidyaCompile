import { useEffect, useMemo, useRef, useState } from 'react'
import MiniSearch from 'minisearch'
import { ChevronDown, ChevronUp, Clock, Mic, MicOff, PlusCircle, Search, Trash2, Volume2 } from 'lucide-react'
import { playBundledOrFallback } from '../offline/audioSynth'
import { isVoiceRecognitionSupported, startVoiceListen, type VoiceListenHandle } from '../offline/voiceInput'
import type { BundlePackage, QueuedDoubt } from '../types/bundle'

interface DoubtBankViewProps {
  bundle: BundlePackage
  queuedDoubts: QueuedDoubt[]
  initialQuery?: string
  talkBackSafeMute: boolean
  playbackRate: number
  onSaveDoubt: (text: string, topicId: string) => void
  onDeleteQueuedDoubt: (id: string) => void
  onOpenTopic: (topicId: string) => void
}

export function DoubtBankView({
  bundle,
  queuedDoubts,
  initialQuery = '',
  talkBackSafeMute,
  playbackRate,
  onSaveDoubt,
  onDeleteQueuedDoubt,
  onOpenTopic,
}: DoubtBankViewProps) {
  const [query, setQuery] = useState(initialQuery)
  const [topicFilter, setTopicFilter] = useState('ALL')
  const [expandedId, setExpandedId] = useState<string | null>(
    bundle.lessons.doubt_bank[0]?.doubt_id ?? null,
  )
  const [newDoubtText, setNewDoubtText] = useState('')
  const [newDoubtTopic, setNewDoubtTopic] = useState(bundle.lessons.topics[0]?.topic_id ?? '')
  const [savedToast, setSavedToast] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState<string | null>(null)
  const voiceRef = useRef<VoiceListenHandle | null>(null)
  const voiceSupported = isVoiceRecognitionSupported()

  useEffect(() => {
    return () => voiceRef.current?.stop()
  }, [])

  const handleToggleVoiceSearch = () => {
    if (listening) {
      voiceRef.current?.stop()
      setListening(false)
      return
    }
    setVoiceNote(null)
    setListening(true)
    voiceRef.current = startVoiceListen({
      lang: bundle.manifest.language === 'hi' ? 'hi-IN' : 'en-IN',
      onResult: (transcript) => {
        setQuery(transcript)
        setVoiceNote(`Heard: "${transcript}"`)
      },
      onError: (msg) => setVoiceNote(msg),
      onEnd: () => {
        setListening(false)
        voiceRef.current = null
      },
    })
  }

  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    setNewDoubtTopic(bundle.lessons.topics[0]?.topic_id ?? '')
    setExpandedId(bundle.lessons.doubt_bank[0]?.doubt_id ?? null)
  }, [bundle.manifest.bundle_id, bundle.lessons.topics, bundle.lessons.doubt_bank])

  // Offline fuzzy search index powered by MiniSearch
  const miniSearch = useMemo(() => {
    const ms = new MiniSearch({
      fields: ['question_hi', 'answer_hi', 'keywordsText'],
      storeFields: ['doubt_id'],
      searchOptions: {
        fuzzy: 0.22,
        prefix: true,
        boost: { question_hi: 2, keywordsText: 2 },
      },
    })
    ms.addAll(
      bundle.lessons.doubt_bank.map((d) => ({
        id: d.doubt_id,
        doubt_id: d.doubt_id,
        question_hi: d.question_hi,
        answer_hi: d.answer_hi,
        keywordsText: d.keywords.join(' '),
      })),
    )
    return ms
  }, [bundle.lessons.doubt_bank])

  const results = useMemo(() => {
    let base = bundle.lessons.doubt_bank
    if (topicFilter !== 'ALL') {
      base = base.filter((d) => d.related_topic_id === topicFilter)
    }
    const q = query.trim()
    if (!q) return base
    const hits = miniSearch.search(q)
    const hitIds = new Set(hits.map((h) => String(h.id)))
    return base.filter((d) => hitIds.has(d.doubt_id))
  }, [bundle.lessons.doubt_bank, miniSearch, query, topicFilter])

  const handleSubmitDoubt = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDoubtText.trim()) return
    onSaveDoubt(newDoubtText.trim(), newDoubtTopic)
    setNewDoubtText('')
    setSavedToast(true)
    window.setTimeout(() => setSavedToast(false), 3000)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="vc-page-head">
        <div>
          <h1 className="vc-page-title">Doubt Bank</h1>
          <p className="vc-page-sub">
            Search common chapter questions in Hindi, Hinglish, or English, or save a question to review later.
          </p>
        </div>
        <span className="vc-pill vc-pill-muted">Offline</span>
      </div>

      {/* Offline Search + Filter Pills */}
      <div className="vc-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="vc-search-wrap" style={{ maxWidth: '100%', gap: 6 }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any concept in Hindi, Hinglish, or English..."
            aria-label="Fuzzy search offline doubts"
          />
          <button
            type="button"
            className="vc-icon-btn"
            style={{
              width: 32,
              height: 32,
              borderColor: listening ? 'var(--vc-orange)' : 'var(--vc-border)',
              background: listening ? 'var(--vc-orange-tint)' : 'var(--vc-surface)',
              color: listening ? 'var(--vc-orange-dark)' : 'var(--vc-text)',
            }}
            onClick={handleToggleVoiceSearch}
            aria-pressed={listening}
            aria-label={listening ? 'Stop voice search' : 'Search doubts by voice'}
            title={
              voiceSupported
                ? 'Search doubts by voice (uses browser SpeechRecognition)'
                : 'Voice API unavailable in this browser — tap for tip or use keyboard dictation'
            }
          >
            {listening ? <MicOff size={15} /> : <Mic size={15} />}
          </button>
          <span className="vc-search-btn" aria-hidden="true">
            <Search size={15} />
          </span>
        </div>
        {voiceNote && (
          <div role="status" style={{ fontSize: '0.78rem', color: 'var(--vc-text-secondary)', fontWeight: 500 }}>
            {voiceNote}
          </div>
        )}

        <div className="vc-tabs">
          <button
            type="button"
            className="vc-tab"
            data-active={topicFilter === 'ALL'}
            onClick={() => setTopicFilter('ALL')}
          >
            All Topics
          </button>
          {bundle.lessons.topics.map((t) => (
            <button
              key={t.topic_id}
              type="button"
              className="vc-tab"
              data-active={topicFilter === t.topic_id}
              onClick={() => setTopicFilter(t.topic_id)}
            >
              {t.title_en.replace("Newton's ", '').replace(' of Motion', '')}
            </button>
          ))}
        </div>
      </div>

      <div className="vc-dashboard-split">
        {/* Left: Expandable Bilingual Answers */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {results.length === 0 ? (
            <div className="vc-panel" style={{ textAlign: 'center', padding: 26 }}>
              <p style={{ fontSize: '0.92rem', color: 'var(--vc-text-secondary)' }}>
                No matching questions found. Save it using the form on the right to revisit later.
              </p>
            </div>
          ) : (
            results.map((entry) => {
              const open = expandedId === entry.doubt_id
              const relatedTopic = bundle.lessons.topics.find((t) => t.topic_id === entry.related_topic_id)
              return (
                <article
                  key={entry.doubt_id}
                  className="vc-panel"
                  style={{
                    padding: 0,
                    overflow: 'hidden',
                    borderColor: open ? 'var(--vc-blue)' : 'var(--vc-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : entry.doubt_id)}
                    style={{
                      width: '100%',
                      padding: '15px 18px',
                      border: 'none',
                      background: open ? 'var(--vc-blue-tint)' : 'transparent',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      textAlign: 'left',
                    }}
                  >
                    <span className="hi-text" style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                      {entry.question_hi}
                    </span>
                    {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>

                  {open && (
                    <div style={{ padding: '14px 18px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <p className="hi-text" style={{ fontSize: '0.96rem', color: 'var(--vc-text-secondary)' }}>
                        {entry.answer_hi}
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <button
                          type="button"
                          className="vc-btn vc-btn-outline vc-btn-sm"
                          onClick={() =>
                            void playBundledOrFallback(
                              bundle.manifest.bundle_id,
                              entry.audio_path,
                              entry.answer_hi,
                              {
                                lang: bundle.manifest.language === 'hi' ? 'hi-IN' : 'en-IN',
                                rate: playbackRate,
                                muted: talkBackSafeMute,
                              },
                            )
                          }
                        >
                          <Volume2 size={14} /> Read Aloud
                        </button>
                        {relatedTopic && (
                          <button
                            type="button"
                            className="vc-btn vc-btn-navy vc-btn-sm"
                            onClick={() => onOpenTopic(relatedTopic.topic_id)}
                          >
                            Jump to {relatedTopic.title_en} →
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              )
            })
          )}
        </section>

        {/* Right: Prominent Save My Doubt -> IndexedDB Ask-Later Queue */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <form
            onSubmit={handleSubmitDoubt}
            className="vc-panel"
            style={{
              background: 'var(--vc-card-gold)',
              borderColor: 'var(--vc-gold)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <PlusCircle size={20} color="#F36E2B" />
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Save My Doubt</h2>
            </div>
            <p className="vc-page-sub" style={{ fontSize: '0.84rem', marginTop: 0 }}>
              Save your question on this device to ask your teacher or review when you are back online.
            </p>
            <textarea
              className="vc-textarea"
              value={newDoubtText}
              onChange={(e) => setNewDoubtText(e.target.value)}
              placeholder="Write your doubt in Hindi, Hinglish, or English..."
              aria-label="Write your doubt"
              required
            />
            <select
              className="vc-select"
              value={newDoubtTopic}
              onChange={(e) => setNewDoubtTopic(e.target.value)}
              aria-label="Select related topic"
            >
              {bundle.lessons.topics.map((t) => (
                <option key={t.topic_id} value={t.topic_id}>
                  {t.title_en}
                </option>
              ))}
            </select>
            <button type="submit" className="vc-btn vc-btn-primary" style={{ width: '100%' }}>
              Save Question
            </button>
            {savedToast && (
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--vc-emerald)' }}>
                Saved to your queue.
              </div>
            )}
          </form>

          <div className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 700 }}>Saved Questions</h3>
              <span className={`vc-pill tabular-nums ${queuedDoubts.length > 0 ? 'vc-pill-orange' : 'vc-pill-muted'}`}>
                {queuedDoubts.length}
              </span>
            </div>
            {queuedDoubts.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--vc-text-muted)' }}>
                No saved questions yet.
              </p>
            ) : (
              queuedDoubts.map((qd) => (
                <div
                  key={qd.id}
                  style={{
                    padding: 10,
                    borderRadius: 12,
                    background: 'var(--vc-surface-soft)',
                    border: '1px solid var(--vc-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <p className="hi-text" style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                    {qd.text}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="vc-pill vc-pill-gold" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                      <Clock size={11} /> Queued Offline
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteQueuedDoubt(qd.id)}
                      style={{ border: 'none', background: 'transparent', color: 'var(--vc-rose)', padding: 4 }}
                      aria-label="Delete queued doubt"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
