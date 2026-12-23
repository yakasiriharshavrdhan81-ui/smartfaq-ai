import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Trash2,
  Download,
  Bot,
  User,
  Sparkles,
  Plus,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  FileText,
  FileDown,
  Cpu,
  History,
  X,
  Clock,
  ArrowRight,
  Zap,
  Globe,
} from 'lucide-react'
import { api, getSessionId } from '../lib/api'
import { UI_TEXT, LANGUAGES, getLangMeta } from '../lib/i18n'
import { exportChatAsTXT, exportChatAsPDF } from '../lib/exportChat'

function formatMsgTime(iso) {
  try {
    const d = iso
      ? new Date(iso.includes('T') || iso.endsWith('Z') ? iso : iso.replace(' ', 'T') + 'Z')
      : new Date()
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function ChatInterface({
  mode = 'full', // 'full' | 'widget'
  language = 'en',
  onChangeLanguage,
  initialQuestion = '',
  onConsumeInitialQuestion,
  welcomeMessageOverride = '',
  onToast,
}) {
  const isWidget = mode === 'widget'
  const t = UI_TEXT[language] || UI_TEXT.en
  const sessionId = useRef(getSessionId()).current

  const makeWelcomeMsg = () => ({
    id: 'welcome-' + language,
    role: 'assistant',
    content: welcomeMessageOverride && language === 'en' ? welcomeMessageOverride : t.welcome,
    is_answered: true,
    isWelcome: true,
    created_at: new Date().toISOString(),
  })

  const [messages, setMessages] = useState([makeWelcomeMsg()])
  const [conversationId, setConversationId] = useState(null)
  const [conversations, setConversations] = useState([])
  const [categories, setCategories] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(!isWidget)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestDropdown, setShowSuggestDropdown] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [speakingId, setSpeakingId] = useState(null)
  const [listening, setListening] = useState(false)
  const [expandedTrace, setExpandedTrace] = useState({})
  const [exportOpen, setExportOpen] = useState(false)

  const bottomRef = useRef(null)
  const inputRef = useRef(null)
  const recognitionRef = useRef(null)
  const suggestTimerRef = useRef(null)
  const exportRef = useRef(null)

  // Keep welcome message synced if language changes on a fresh conversation
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].isWelcome) {
        return [makeWelcomeMsg()]
      }
      return prev
    })
  }, [language, welcomeMessageOverride])

  // Load history & categories for full mode
  useEffect(() => {
    if (!isWidget) {
      loadHistory()
      api.categories().then((d) => setCategories(d.categories || [])).catch(() => {})
    }
  }, [isWidget])

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Handle initialQuestion passed from Landing / FAQ browser
  useEffect(() => {
    if (initialQuestion && initialQuestion.trim()) {
      sendMessage(initialQuestion.trim())
      onConsumeInitialQuestion?.()
    }
  }, [initialQuestion])

  // Close export menu on outside click
  useEffect(() => {
    function onClick(e) {
      if (exportRef.current && !exportRef.current.contains(e.target)) setExportOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  // Stop speech when unmounting
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
      recognitionRef.current?.stop()
    }
  }, [])

  async function loadHistory() {
    try {
      const data = await api.conversations(sessionId)
      setConversations(data.conversations || [])
    } catch {
      // silent
    }
  }

  async function openConversation(convId) {
    try {
      const data = await api.conversationDetail(sessionId, convId)
      setConversationId(convId)
      const loaded = (data.messages || []).map((m) => ({
        ...m,
        is_answered: Boolean(m.is_answered),
      }))
      setMessages([makeWelcomeMsg(), ...loaded])
      if (window.innerWidth < 1024) setSidebarOpen(false)
    } catch (err) {
      onToast?.(err.message || 'Could not load conversation', 'error')
    }
  }

  async function handleDeleteHistory(e, convId) {
    e.stopPropagation()
    try {
      await api.deleteConversation(sessionId, convId)
      setConversations((prev) => prev.filter((c) => c.id !== convId))
      if (conversationId === convId) {
        startNewChat()
      }
      onToast?.('Conversation deleted', 'success')
    } catch (err) {
      onToast?.(err.message || 'Delete failed', 'error')
    }
  }

  function startNewChat() {
    window.speechSynthesis?.cancel()
    setSpeakingId(null)
    setConversationId(null)
    setMessages([makeWelcomeMsg()])
    setExpandedTrace({})
    setInput('')
    setSuggestions([])
    inputRef.current?.focus()
  }

  async function handleClearChat() {
    if (conversationId) {
      try {
        await api.deleteConversation(sessionId, conversationId)
        setConversations((prev) => prev.filter((c) => c.id !== conversationId))
      } catch {
        // ignore if already removed
      }
    }
    startNewChat()
    onToast?.('Conversation cleared', 'success')
  }

  function handleInputChange(value) {
    setInput(value)
    clearTimeout(suggestTimerRef.current)
    if (value.trim().length < 2) {
      setSuggestions([])
      setShowSuggestDropdown(false)
      return
    }
    suggestTimerRef.current = setTimeout(async () => {
      try {
        const res = await api.suggest(value.trim(), language, 4)
        setSuggestions(res.suggestions || [])
        setShowSuggestDropdown((res.suggestions || []).length > 0)
      } catch {
        setSuggestions([])
      }
    }, 180)
  }

  async function sendMessage(overrideText) {
    const text = (overrideText ?? input).trim()
    if (!text || loading) return

    setInput('')
    setSuggestions([])
    setShowSuggestDropdown(false)

    const tempUserId = 'u-' + Date.now()
    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        role: 'user',
        content: text,
        created_at: new Date().toISOString(),
      },
    ])
    setLoading(true)

    try {
      const res = await api.chat({
        question: text,
        session_id: sessionId,
        conversation_id: conversationId,
        language,
      })
      setConversationId(res.conversation_id)
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          role: 'assistant',
          content: res.answer,
          is_answered: res.is_answered,
          confidence: res.confidence,
          matched_question: res.matched_faq?.question || null,
          matched_category: res.matched_faq?.category_name || null,
          suggestions: res.suggestions || [],
          response_time_ms: res.response_time_ms,
          nlp_trace: res.nlp_trace || {},
          feedback: null,
          created_at: res.created_at || new Date().toISOString(),
        },
      ])
      if (!isWidget) loadHistory()
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: 'err-' + Date.now(),
          role: 'assistant',
          content: `Unable to reach the NLP backend: ${err.message}. Please ensure the FastAPI server is running on port 8000.`,
          is_answered: false,
          isError: true,
          created_at: new Date().toISOString(),
        },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  async function handleFeedback(msgId, rating) {
    if (!msgId || typeof msgId !== 'number') return
    try {
      await api.feedback(msgId, rating)
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: rating } : m)))
      onToast?.(rating === 'helpful' ? 'Thanks for the positive feedback!' : 'Feedback recorded — we will improve!', 'success')
    } catch (err) {
      onToast?.(err.message || 'Could not save feedback', 'error')
    }
  }

  function handleCopy(msg) {
    navigator.clipboard?.writeText(msg.content).then(() => {
      setCopiedId(msg.id)
      setTimeout(() => setCopiedId(null), 1800)
    })
  }

  function handleSpeak(msg) {
    if (!('speechSynthesis' in window)) {
      onToast?.('Text-to-Speech is not supported in this browser.', 'error')
      return
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel()
      setSpeakingId(null)
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(msg.content)
    utter.lang = getLangMeta(language).speech
    utter.rate = 1.0
    utter.onend = () => setSpeakingId(null)
    utter.onerror = () => setSpeakingId(null)
    setSpeakingId(msg.id)
    window.speechSynthesis.speak(utter)
  }

  function toggleVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      onToast?.('Voice input requires Chrome, Edge, or Safari.', 'error')
      return
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop()
      setListening(false)
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = getLangMeta(language).speech
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => setListening(true)
    recognition.onresult = (event) => {
      let transcript = ''
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setInput(transcript)
      if (event.results[event.results.length - 1].isFinal) {
        setListening(false)
        if (transcript.trim()) {
          sendMessage(transcript.trim())
        }
      }
    }
    recognition.onerror = (event) => {
      setListening(false)
      if (event.error !== 'no-speech') {
        onToast?.(`Microphone error: ${event.error}`, 'error')
      }
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    recognition.start()
  }

  const realMessages = messages.filter((m) => !m.isWelcome && !m.isError)

  return (
    <div
      className={`flex overflow-hidden ${
        isWidget
          ? 'h-full w-full flex-col bg-white dark:bg-[#0F172A]'
          : 'mx-auto h-[calc(100vh-4rem)] max-w-7xl px-2 sm:px-6 lg:px-8 py-4 gap-4'
      }`}
    >
      {/* Full Mode Sidebar: History & Quick Topics */}
      {!isWidget && (
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 290 }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.22 }}
              className="hidden md:flex shrink-0 flex-col glass-card rounded-2xl overflow-hidden"
            >
              <div className="p-4 border-b border-indigo-100/80 dark:border-slate-800 space-y-3">
                <button onClick={startNewChat} className="btn-primary w-full !py-2.5 text-sm">
                  <Plus className="h-4 w-4" />
                  {t.newChat}
                </button>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" /> {t.history}
                  </span>
                  <span>{conversations.length}</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {conversations.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-indigo-200/70 dark:border-slate-700 p-4 text-center text-xs text-slate-400">
                    Your saved conversations will appear here automatically.
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => openConversation(conv.id)}
                      className={`group flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                        conversationId === conv.id
                          ? 'bg-[#4338CA]/10 dark:bg-[#4338CA]/25 border border-[#4338CA]/30 text-[#4338CA] dark:text-indigo-200'
                          : 'border border-transparent hover:bg-indigo-50/70 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          <p className="truncate text-xs font-semibold">{conv.title}</p>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />
                          {conv.message_count || 0} msgs · {(conv.language || 'en').toUpperCase()}
                        </p>
                      </div>
                      <span
                        onClick={(e) => handleDeleteHistory(e, conv.id)}
                        className="opacity-0 group-hover:opacity-100 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition"
                        title="Delete conversation"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ))
                )}

                {categories.length > 0 && (
                  <div className="pt-4 mt-4 border-t border-indigo-100/70 dark:border-slate-800">
                    <p className="px-1 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Browse Topics
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {categories.slice(0, 6).map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => sendMessage(`Tell me about ${cat.name}`)}
                          className="rounded-lg bg-indigo-50/90 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-[#4338CA] dark:text-cyan-300 hover:bg-[#4338CA] hover:text-white transition"
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      )}

      {/* Main Chat Container */}
      <div
        className={`flex flex-1 flex-col overflow-hidden ${
          isWidget ? '' : 'glass-card rounded-2xl'
        }`}
      >
        {/* Header Bar (Full mode only; Widget provides its own outer header) */}
        {!isWidget && (
          <div className="flex items-center justify-between gap-2 border-b border-indigo-100/80 dark:border-slate-800 px-4 sm:px-6 py-3 bg-white/60 dark:bg-slate-900/60">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen((s) => !s)}
                className="hidden md:flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                title="Toggle history sidebar"
              >
                <History className="h-4 w-4 text-[#4338CA] dark:text-cyan-400" />
              </button>
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] via-[#8B5CF6] to-[#06B6D4] text-white shadow-glow">
                <Bot className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 bg-emerald-400" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm sm:text-base font-bold text-[#172554] dark:text-white flex items-center gap-2">
                  SmartFAQ AI Assistant
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <Zap className="h-2.5 w-2.5" /> TF-IDF Live
                  </span>
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  NLP preprocessing · Cosine similarity matching · 24/7 Instant Help
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onChangeLanguage && (
                <div className="hidden sm:flex items-center gap-1 rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/80 dark:bg-slate-800 px-2.5 py-1.5 text-xs">
                  <Globe className="h-3.5 w-3.5 text-[#4338CA] dark:text-cyan-400" />
                  <select
                    value={language}
                    onChange={(e) => onChangeLanguage(e.target.value)}
                    className="bg-transparent font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code} className="dark:bg-slate-900">
                        {l.native}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Export Dropdown */}
              <div className="relative" ref={exportRef}>
                <button
                  onClick={() => setExportOpen((o) => !o)}
                  disabled={realMessages.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/80 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#4338CA]/50 disabled:opacity-40 transition"
                  title="Export conversation"
                >
                  <Download className="h-3.5 w-3.5 text-[#4338CA] dark:text-cyan-400" />
                  <span className="hidden sm:inline">Export</span>
                </button>
                <AnimatePresence>
                  {exportOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute right-0 mt-2 w-40 rounded-xl glass-card p-1.5 shadow-xl z-30"
                    >
                      <button
                        onClick={() => {
                          exportChatAsTXT(realMessages)
                          setExportOpen(false)
                          onToast?.('Exported chat as TXT', 'success')
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#4338CA]" /> {t.exportTxt}
                      </button>
                      <button
                        onClick={() => {
                          exportChatAsPDF(realMessages)
                          setExportOpen(false)
                          onToast?.('Exported chat as PDF', 'success')
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                      >
                        <FileDown className="h-3.5 w-3.5 text-[#8B5CF6]" /> {t.exportPdf}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={handleClearChat}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/80 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 transition"
                title="Clear conversation"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.clear}</span>
              </button>
            </div>
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user'
            const traceOpen = Boolean(expandedTrace[msg.id])
            const confidencePct =
              typeof msg.confidence === 'number' ? Math.round(msg.confidence * 100) : null

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className={`flex gap-2.5 sm:gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
                    isUser
                      ? 'bg-gradient-to-br from-[#06B6D4] to-[#4338CA]'
                      : 'bg-gradient-to-br from-[#4338CA] to-[#8B5CF6]'
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                {/* Bubble */}
                <div className={`flex flex-col max-w-[84%] sm:max-w-[76%] ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? 'rounded-tr-sm bg-gradient-to-r from-[#4338CA] to-[#6D28D9] text-white'
                        : msg.isError
                        ? 'rounded-tl-sm bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                        : 'rounded-tl-sm bg-indigo-50/65 dark:bg-slate-800/90 border border-indigo-100/90 dark:border-slate-700/80 text-[#172554] dark:text-slate-100'
                    }`}
                  >
                    {/* Metadata badges on matched AI answers */}
                    {!isUser && !msg.isWelcome && !msg.isError && confidencePct !== null && (
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            msg.is_answered
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          <Sparkles className="h-2.5 w-2.5" />
                          {confidencePct}% match
                        </span>
                        {msg.matched_category && (
                          <span className="rounded-full bg-[#4338CA]/10 dark:bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-[#4338CA] dark:text-cyan-300">
                            {msg.matched_category}
                          </span>
                        )}
                        {msg.response_time_ms > 0 && (
                          <span className="text-[10px] text-slate-400">
                            {msg.response_time_ms} ms
                          </span>
                        )}
                      </div>
                    )}

                    <p className="whitespace-pre-wrap">{msg.content}</p>

                    {/* Expandable NLP Pipeline Trace */}
                    {!isUser && !msg.isWelcome && !msg.isError && msg.nlp_trace?.tokens && (
                      <div className="mt-2.5 pt-2 border-t border-indigo-200/50 dark:border-slate-700/70">
                        <button
                          onClick={() =>
                            setExpandedTrace((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4338CA] dark:text-cyan-400 hover:underline"
                        >
                          <Cpu className="h-3 w-3" />
                          {traceOpen ? 'Hide NLP Analysis' : 'Inspect NLP Analysis'}
                          {traceOpen ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                        <AnimatePresence>
                          {traceOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-2 space-y-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 p-2.5 text-[11px] border border-indigo-100 dark:border-slate-700">
                                <div>
                                  <span className="font-semibold text-slate-500">Cleaned:</span>{' '}
                                  <code className="text-[#4338CA] dark:text-cyan-300">
                                    {msg.nlp_trace.cleaned}
                                  </code>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-500">Tokens:</span>{' '}
                                  <span>{(msg.nlp_trace.tokens || []).join(', ')}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-500">No Stopwords:</span>{' '}
                                  <span>{(msg.nlp_trace.tokens_no_stopwords || []).join(', ')}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-500">Stemmed/Lemma:</span>{' '}
                                  <code className="text-[#8B5CF6] dark:text-purple-300">
                                    {(msg.nlp_trace.stemmed_tokens || []).join(', ')}
                                  </code>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-500">Threshold:</span>{' '}
                                  <span>{Math.round((msg.nlp_trace.threshold || 0.22) * 100)}%</span>
                                  {' · '}
                                  <span className="font-semibold text-slate-500">Method:</span>{' '}
                                  <span>{msg.nlp_trace.method}</span>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Timestamp + Actions Row */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 px-1 text-[11px] text-slate-400">
                    <span>{formatMsgTime(msg.created_at)}</span>
                    {!isUser && !msg.isError && (
                      <>
                        <button
                          onClick={() => handleCopy(msg)}
                          className="inline-flex items-center gap-1 hover:text-[#4338CA] dark:hover:text-cyan-300 transition"
                          title={t.copy}
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              <span className="text-emerald-600 dark:text-emerald-400">{t.copied}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> {t.copy}
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleSpeak(msg)}
                          className={`inline-flex items-center gap-1 transition ${
                            speakingId === msg.id
                              ? 'text-[#4338CA] dark:text-cyan-400 font-semibold'
                              : 'hover:text-[#4338CA] dark:hover:text-cyan-300'
                          }`}
                          title={speakingId === msg.id ? t.stop : t.listen}
                        >
                          {speakingId === msg.id ? (
                            <>
                              <VolumeX className="h-3 w-3" /> {t.stop}
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3" /> {t.listen}
                            </>
                          )}
                        </button>
                        {!msg.isWelcome && typeof msg.id === 'number' && (
                          <span className="inline-flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-2">
                            <button
                              onClick={() => handleFeedback(msg.id, 'helpful')}
                              className={`rounded p-0.5 transition ${
                                msg.feedback === 'helpful'
                                  ? 'text-emerald-600 bg-emerald-500/15'
                                  : 'hover:text-emerald-600'
                              }`}
                              title={t.helpful}
                            >
                              <ThumbsUp className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleFeedback(msg.id, 'not_helpful')}
                              className={`rounded p-0.5 transition ${
                                msg.feedback === 'not_helpful'
                                  ? 'text-rose-600 bg-rose-500/15'
                                  : 'hover:text-rose-600'
                              }`}
                              title={t.notHelpful}
                            >
                              <ThumbsDown className="h-3 w-3" />
                            </button>
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Quick reply chips on welcome message */}
                  {msg.isWelcome && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {t.quickReplies.map((qr) => (
                        <button
                          key={qr}
                          onClick={() => sendMessage(qr)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#4338CA]/25 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-[#4338CA] dark:text-cyan-300 shadow-sm hover:bg-[#4338CA] hover:text-white transition"
                        >
                          <Sparkles className="h-3 w-3" />
                          {qr}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Smart related suggestions after answer */}
                  {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-2.5 w-full space-y-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                        {t.suggestions}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.suggestions.map((sug) => (
                          <button
                            key={sug.id}
                            onClick={() => sendMessage(sug.question)}
                            className="inline-flex items-center gap-1 rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-[#4338CA]/50 hover:text-[#4338CA] dark:hover:text-cyan-300 transition"
                          >
                            <span>{sug.question}</span>
                            <ArrowRight className="h-3 w-3 opacity-60" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}

          {/* Typing Indicator */}
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-3"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#8B5CF6] text-white shadow-sm">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-sm bg-indigo-50/75 dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 px-4 py-3">
                <span className="flex items-center gap-1">
                  <span className="typing-dot h-2 w-2 rounded-full bg-[#4338CA]" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-[#8B5CF6]" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-[#06B6D4]" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.thinking}
                </span>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer with Smart Suggestions Dropdown */}
        <div className="relative border-t border-indigo-100/80 dark:border-slate-800 bg-white/75 dark:bg-slate-900/75 p-3 sm:p-4">
          <AnimatePresence>
            {showSuggestDropdown && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-full left-3 right-3 sm:left-4 sm:right-4 mb-2 rounded-2xl glass-card p-2 shadow-xl z-20"
              >
                <div className="flex items-center justify-between px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-[#8B5CF6]" /> Smart Suggestions
                  </span>
                  <button onClick={() => setShowSuggestDropdown(false)}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => sendMessage(s.question)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#172554] dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                  >
                    <span className="truncate">{s.question}</span>
                    <span className="shrink-0 rounded-full bg-indigo-50 dark:bg-slate-700 px-2 py-0.5 text-[10px] text-[#4338CA] dark:text-cyan-300">
                      {s.category}
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? 'border-rose-400 bg-rose-500 text-white animate-pulse shadow-lg'
                  : 'border-indigo-100 dark:border-slate-700 bg-indigo-50/60 dark:bg-slate-800 text-[#4338CA] dark:text-cyan-400 hover:bg-indigo-100 dark:hover:bg-slate-700'
              }`}
              title={listening ? 'Stop listening' : 'Voice input (speak your question)'}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => suggestions.length > 0 && setShowSuggestDropdown(true)}
              placeholder={listening ? 'Listening... speak now' : t.placeholder}
              className="input-field !h-11 !rounded-xl flex-1"
              maxLength={600}
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="btn-primary !h-11 !px-4 sm:!px-5 !rounded-xl shrink-0"
              title={t.send}
            >
              <Send className="h-4 w-4" />
              {!isWidget && <span className="hidden sm:inline text-sm">{t.send}</span>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
