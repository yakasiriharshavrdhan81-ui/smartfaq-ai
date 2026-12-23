import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Sparkles,
  ArrowRight,
  MessageSquare,
  Cpu,
  Zap,
  Mic,
  Globe,
  ShieldCheck,
  BarChart3,
  Search,
  ChevronDown,
  Copy,
  Check,
  Star,
  Send,
  Mail,
  MapPin,
  Clock,
  GraduationCap,
  Layers,
  UserCheck,
  CreditCard,
  Wrench,
  Headphones,
  HelpCircle,
  CheckCircle2,
  GitBranch,
  Bot,
  MessageCircle,
  Sliders,
} from 'lucide-react'
import { api } from '../lib/api'
import { UI_TEXT } from '../lib/i18n'

const ICON_MAP = {
  Sparkles,
  GraduationCap,
  Cpu,
  Layers,
  UserCheck,
  CreditCard,
  Wrench,
  Headphones,
  HelpCircle,
}

function AnimatedNumber({ value, suffix = '', decimals = 0 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    const target = Number(value) || 0
    const duration = 900
    const start = performance.now()
    let raf
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(target * eased)
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, value])

  return (
    <span ref={ref}>
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString()}
      {suffix}
    </span>
  )
}

const FEATURES = [
  {
    icon: Cpu,
    title: 'Real NLP Preprocessing',
    desc: 'Lowercasing, punctuation cleaning, NLTK tokenization, stop-word filtering, and stemming/lemmatization on every query.',
    accent: 'from-[#4338CA] to-[#6366F1]',
  },
  {
    icon: GitBranch,
    title: 'TF-IDF & Cosine Similarity',
    desc: 'Converts questions into weighted numerical vectors and scores similarity accurately with configurable confidence thresholds.',
    accent: 'from-[#8B5CF6] to-[#A855F7]',
  },
  {
    icon: Mic,
    title: 'Voice Input & Speech',
    desc: 'Ask questions hands-free via your microphone and listen to natural Text-to-Speech responses right inside the chat.',
    accent: 'from-[#06B6D4] to-[#0EA5E9]',
  },
  {
    icon: Globe,
    title: 'Multilingual Intelligence',
    desc: 'Seamlessly switch between English, Spanish, French, German, and Hindi with localized answers and suggestions.',
    accent: 'from-[#4338CA] to-[#06B6D4]',
  },
  {
    icon: Sparkles,
    title: 'Smart Suggestions & History',
    desc: 'Live autocomplete suggestions as you type, related follow-up chips, persistent SQLite chat history, and TXT/PDF exports.',
    accent: 'from-[#7C3AED] to-[#EC4899]',
  },
  {
    icon: BarChart3,
    title: 'Analytics Admin Dashboard',
    desc: 'Secure dashboard to manage FAQs, categories, unanswered queries, user feedback, NLP thresholds, and real-time charts.',
    accent: 'from-[#0D9488] to-[#06B6D4]',
  },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: MessageCircle,
    title: 'User Asks a Question',
    desc: 'Type naturally, tap a quick suggestion, or speak using voice input in any supported language.',
    color: '#4338CA',
  },
  {
    step: '02',
    icon: Sliders,
    title: 'NLP Preprocesses Text',
    desc: 'Engine lowercases, cleans symbols, tokenizes, removes stop words, and applies lemmatization/stemming.',
    color: '#7C3AED',
  },
  {
    step: '03',
    icon: Cpu,
    title: 'TF-IDF Cosine Matching',
    desc: 'Numerical vector similarity finds the highest-scoring FAQ and checks against your confidence threshold.',
    color: '#8B5CF6',
  },
  {
    step: '04',
    icon: Bot,
    title: 'Instant Verified Answer',
    desc: 'Displays the best answer in milliseconds with confidence score, related questions, and helpful feedback.',
    color: '#06B6D4',
  },
]

const TESTIMONIALS = [
  {
    name: 'Priya Sharma',
    role: 'Head of Support, CloudNova',
    quote:
      'SmartFAQ AI cut our repetitive ticket volume by over 60% in the first week. The confidence threshold ensures it never hallucinates random answers.',
    initials: 'PS',
    gradient: 'from-[#4338CA] to-[#8B5CF6]',
  },
  {
    name: 'Daniel Brooks',
    role: 'AI Curriculum Lead, EduSpark',
    quote:
      'Students love inspecting the step-by-step NLP pipeline trace right inside the chat bubbles. It makes TF-IDF and cosine similarity genuinely click.',
    initials: 'DB',
    gradient: 'from-[#06B6D4] to-[#4338CA]',
  },
  {
    name: 'Elena Morales',
    role: 'Product Manager, FinFlow',
    quote:
      'Turning unanswered questions directly into new FAQs from the Admin Dashboard is effortless. Plus the multilingual voice experience feels commercial-grade.',
    initials: 'EM',
    gradient: 'from-[#8B5CF6] to-[#EC4899]',
  },
]

export default function LandingPage({
  language = 'en',
  onStartChat,
  onAskQuestion,
  onOpenAdmin,
  onToast,
}) {
  const t = UI_TEXT[language] || UI_TEXT.en

  const [stats, setStats] = useState({
    total_faqs: 34,
    total_questions: 11,
    answered_questions: 9,
    success_rate: 81.8,
    avg_response_ms: 3.2,
  })
  const [categories, setCategories] = useState([])
  const [faqs, setFaqs] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [faqSearch, setFaqSearch] = useState('')
  const [openFaqId, setOpenFaqId] = useState(null)
  const [copiedFaqId, setCopiedFaqId] = useState(null)

  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' })
  const [contactSubmitting, setContactSubmitting] = useState(false)
  const [contactSuccess, setContactSuccess] = useState('')

  useEffect(() => {
    api.stats().then(setStats).catch(() => {})
    api.categories().then((d) => setCategories(d.categories || [])).catch(() => {})
  }, [])

  useEffect(() => {
    api
      .faqs({ category: activeCategory, search: faqSearch, lang: language })
      .then((d) => {
        setFaqs(d.faqs || [])
        if (d.faqs?.length && openFaqId === null) setOpenFaqId(d.faqs[0].id)
      })
      .catch(() => {})
  }, [activeCategory, faqSearch, language])

  async function handleContactSubmit(e) {
    e.preventDefault()
    setContactSubmitting(true)
    setContactSuccess('')
    try {
      const res = await api.contact(contact)
      setContactSuccess(res.message)
      setContact({ name: '', email: '', subject: '', message: '' })
      onToast?.('Message sent successfully!', 'success')
    } catch (err) {
      onToast?.(err.message || 'Could not send message', 'error')
    } finally {
      setContactSubmitting(false)
    }
  }

  function handleCopyFaq(faq) {
    navigator.clipboard?.writeText(`Q: ${faq.question}\nA: ${faq.answer}`).then(() => {
      setCopiedFaqId(faq.id)
      setTimeout(() => setCopiedFaqId(null), 1600)
    })
  }

  return (
    <div className="w-full overflow-hidden">
      {/* ==================== HERO SECTION ==================== */}
      <section id="home" className="hero-mesh relative pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
        {/* Decorative Blur Orbs */}
        <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#8B5CF6]/20 blur-3xl" />
        <div className="pointer-events-none absolute top-20 right-1/4 h-72 w-72 rounded-full bg-[#06B6D4]/15 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#4338CA]/20 bg-white/80 dark:bg-slate-800/80 px-4 py-1.5 text-xs font-semibold text-[#4338CA] dark:text-cyan-300 shadow-sm backdrop-blur mb-6">
                <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
                Powered by NLTK · TF-IDF · Cosine Similarity
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.1] text-[#172554] dark:text-white">
                {language === 'en' ? (
                  <>
                    Ask Anything.{' '}
                    <span className="gradient-text block sm:inline">Get Instant Answers.</span>
                  </>
                ) : (
                  <span className="gradient-text">{t.heroTitle}</span>
                )}
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                <button onClick={onStartChat} className="btn-primary w-full sm:w-auto text-sm sm:text-base !px-7 !py-3.5">
                  <MessageSquare className="h-4.5 w-4.5" />
                  {t.startChatting}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a href="#faq" className="btn-secondary w-full sm:w-auto text-sm sm:text-base !px-7 !py-3.5">
                  <Search className="h-4 w-4 text-[#4338CA] dark:text-cyan-400" />
                  {t.exploreFaqs}
                </a>
              </div>

              {/* Try Instant Prompt Pills */}
              <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span className="text-xs font-medium text-slate-400 mr-1">Try asking:</span>
                {t.quickReplies.slice(0, 3).map((q) => (
                  <button
                    key={q}
                    onClick={() => onAskQuestion(q)}
                    className="rounded-full border border-indigo-100 dark:border-slate-700 bg-white/75 dark:bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#4338CA] hover:text-[#4338CA] dark:hover:text-cyan-300 transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Hero 3D AI Illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="lg:col-span-6 relative"
            >
              <div className="relative mx-auto max-w-lg animate-float">
                <div className="absolute -inset-3 rounded-[2.2rem] bg-gradient-to-tr from-[#4338CA]/30 via-[#8B5CF6]/25 to-[#06B6D4]/30 blur-2xl" />
                <div className="relative overflow-hidden rounded-[2rem] border border-white/70 dark:border-slate-700/70 bg-white/40 dark:bg-slate-900/40 shadow-2xl backdrop-blur">
                  <img
                    src="/images/hero-ai.jpg"
                    alt="SmartFAQ AI 3D Assistant"
                    className="w-full h-auto object-cover"
                  />
                </div>

                {/* Floating Stat Pill Top-Left */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.45 }}
                  className="hidden sm:flex absolute -left-6 top-8 items-center gap-2.5 rounded-2xl glass-card px-4 py-2.5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Zap className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#172554] dark:text-white">
                      {stats.avg_response_ms} ms
                    </p>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Avg Response Speed
                    </p>
                  </div>
                </motion.div>

                {/* Floating Match Pill Bottom-Right */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 }}
                  className="hidden sm:flex absolute -right-5 bottom-8 items-center gap-2.5 rounded-2xl glass-card px-4 py-2.5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4338CA]/15 text-[#4338CA] dark:text-cyan-400">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#172554] dark:text-white">
                      98% Cosine Match
                    </p>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Verified FAQ Answer
                    </p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ==================== ANIMATED STATS BAR ==================== */}
      <section className="relative z-10 -mt-8 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 glass-card rounded-3xl p-6 sm:p-8">
          <div className="text-center">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">
              <AnimatedNumber value={stats.total_questions} suffix="+" />
            </p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Total Questions Asked
            </p>
          </div>
          <div className="text-center">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">
              <AnimatedNumber value={stats.answered_questions} />
            </p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Answered Instantly
            </p>
          </div>
          <div className="text-center">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">
              <AnimatedNumber value={stats.total_faqs} />
            </p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Curated Knowledge FAQs
            </p>
          </div>
          <div className="text-center">
            <p className="text-3xl sm:text-4xl font-extrabold gradient-text">
              <AnimatedNumber value={stats.avg_response_ms} decimals={1} suffix=" ms" />
            </p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Avg Response Speed
            </p>
          </div>
        </div>
      </section>

      {/* ==================== FEATURES SECTION ==================== */}
      <section id="features" className="py-20 sm:py-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4338CA]/10 dark:bg-cyan-500/10 px-3.5 py-1 text-xs font-bold text-[#4338CA] dark:text-cyan-300 uppercase tracking-wider">
            Powerful Capabilities
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#172554] dark:text-white">
            Engineered for <span className="gradient-text">Intelligent Support</span>
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Every feature runs on a real Python NLP backend with live SQLite persistence — built for accuracy, speed, and delightful UX.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.06 }}
                className="group glass-card rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4338CA]/40 hover:shadow-glow"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${feat.accent} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#172554] dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {feat.desc}
                </p>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* ==================== HOW IT WORKS SECTION ==================== */}
      <section
        id="how-it-works"
        className="py-20 sm:py-24 bg-gradient-to-b from-indigo-50/60 via-purple-50/30 to-transparent dark:from-slate-900/50 dark:via-slate-900/20 dark:to-transparent"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/15 px-3.5 py-1 text-xs font-bold text-[#7C3AED] dark:text-purple-300 uppercase tracking-wider">
              4-Step NLP Pipeline
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#172554] dark:text-white">
              How <span className="gradient-text">SmartFAQ AI</span> Works
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              From natural language input to verified answer in milliseconds using classical, transparent NLP.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Desktop connecting line */}
            <div className="hidden lg:block absolute top-14 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-[#4338CA] via-[#8B5CF6] to-[#06B6D4] opacity-40" />

            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="relative glass-card rounded-3xl p-6 text-center hover:-translate-y-1 transition-transform"
                >
                  <div
                    className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg relative z-10"
                    style={{ backgroundColor: item.color }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="mt-4 inline-block text-xs font-extrabold tracking-widest uppercase text-[#4338CA] dark:text-cyan-400">
                    Step {item.step}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-[#172554] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.desc}
                  </p>
                </motion.div>
              )
            })}
          </div>

          {/* Mini visual NLP transformation strip */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-12 glass-card rounded-2xl p-5 sm:p-6 overflow-x-auto"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" /> Live Pipeline Example
            </p>
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 text-xs">
              <div className="rounded-xl bg-indigo-50 dark:bg-slate-800 px-3.5 py-2.5 font-medium">
                <span className="text-slate-400 block text-[10px]">1. Input</span>
                "What is Machine Learning?"
              </div>
              <ArrowRight className="hidden lg:block h-4 w-4 text-[#4338CA] shrink-0" />
              <div className="rounded-xl bg-purple-50 dark:bg-slate-800 px-3.5 py-2.5 font-medium">
                <span className="text-slate-400 block text-[10px]">2. Clean & Stopwords</span>
                ["machine", "learning"]
              </div>
              <ArrowRight className="hidden lg:block h-4 w-4 text-[#8B5CF6] shrink-0" />
              <div className="rounded-xl bg-cyan-50 dark:bg-slate-800 px-3.5 py-2.5 font-medium">
                <span className="text-slate-400 block text-[10px]">3. TF-IDF Cosine Score</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">0.99 Match ✓</span>
              </div>
              <ArrowRight className="hidden lg:block h-4 w-4 text-[#06B6D4] shrink-0" />
              <div className="flex-1 rounded-xl bg-gradient-to-r from-[#4338CA] to-[#8B5CF6] text-white px-3.5 py-2.5 font-medium">
                <span className="text-indigo-200 block text-[10px]">4. Best Answer Returned</span>
                "Machine Learning is a branch of AI that enables computers to learn from data..."
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== FAQ BROWSER SECTION ==================== */}
      <section id="faq" className="py-20 sm:py-24 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06B6D4]/15 px-3.5 py-1 text-xs font-bold text-[#0891B2] dark:text-cyan-300 uppercase tracking-wider">
            Knowledge Base
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#172554] dark:text-white">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            Browse curated answers across 8 categories or search instantly by keyword.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative max-w-xl mx-auto mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            placeholder="Search questions, keywords, or topics..."
            className="input-field !pl-11 !py-3.5 !rounded-2xl shadow-sm"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          <button
            onClick={() => setActiveCategory('all')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeCategory === 'all'
                ? 'bg-gradient-to-r from-[#4338CA] to-[#8B5CF6] text-white shadow-glow'
                : 'glass-card text-slate-600 dark:text-slate-300 hover:border-[#4338CA]/50'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || HelpCircle
            const active = activeCategory === cat.slug
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.slug)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#4338CA] to-[#8B5CF6] text-white shadow-glow'
                    : 'glass-card text-slate-600 dark:text-slate-300 hover:border-[#4338CA]/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.name}
                <span className={`text-[10px] ${active ? 'text-indigo-200' : 'text-slate-400'}`}>
                  ({cat.faq_count || 0})
                </span>
              </button>
            )
          })}
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {faqs.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                No FAQs matched your search. Try asking our AI chatbot directly!
              </p>
              <button
                onClick={() => onAskQuestion(faqSearch || 'What is SmartFAQ AI?')}
                className="btn-primary mt-4 !py-2.5 !text-sm"
              >
                <Sparkles className="h-4 w-4" /> Ask SmartFAQ AI
              </button>
            </div>
          ) : (
            faqs.slice(0, 12).map((faq) => {
              const isOpen = openFaqId === faq.id
              return (
                <div key={faq.id} className="glass-card rounded-2xl overflow-hidden transition">
                  <button
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0">
                      <span
                        className="w-fit shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: faq.category_color || '#4338CA' }}
                      >
                        {faq.category_name}
                      </span>
                      <span className="font-bold text-sm sm:text-base text-[#172554] dark:text-white">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#4338CA] dark:text-cyan-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-indigo-100/60 dark:border-slate-800">
                          <p>{faq.answer}</p>
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <button
                              onClick={() => handleCopyFaq(faq)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#4338CA] dark:hover:text-cyan-300 transition"
                            >
                              {copiedFaqId === faq.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" /> Copy answer
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => onAskQuestion(faq.question)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] dark:text-cyan-400 hover:underline"
                            >
                              <MessageSquare className="h-3.5 w-3.5" /> Ask AI about this
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* ==================== ABOUT / NLP VISUAL SECTION ==================== */}
      <section id="about" className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#172554] text-white shadow-2xl">
          <img
            src="/images/nlp-banner.jpg"
            alt="Abstract 3D NLP Semantic Matching"
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#172554]/95 via-[#172554]/80 to-[#4338CA]/50" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 p-8 sm:p-12 lg:p-16 items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur px-3.5 py-1 text-xs font-semibold text-cyan-300">
                <ShieldCheck className="h-3.5 w-3.5" /> About SmartFAQ AI
              </span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold leading-tight">
                Transparent, Accurate NLP You Can Trust
              </h2>
              <p className="mt-4 text-indigo-100/90 text-sm sm:text-base leading-relaxed max-w-2xl">
                Unlike black-box chatbots that invent answers, SmartFAQ AI combines proven Natural Language Processing with strict cosine similarity thresholds. Every match is fast, deterministic, auditable, and controlled by your admins through SQLite-backed analytics.
              </p>
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-4">
                  <p className="text-xl font-extrabold text-cyan-300">100%</p>
                  <p className="text-xs text-indigo-100 mt-0.5">Grounded FAQ answers</p>
                </div>
                <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-4">
                  <p className="text-xl font-extrabold text-purple-300">5 Langs</p>
                  <p className="text-xs text-indigo-100 mt-0.5">Multilingual chat & voice</p>
                </div>
                <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-4">
                  <p className="text-xl font-extrabold text-emerald-300">24/7</p>
                  <p className="text-xs text-indigo-100 mt-0.5">Automated assistance</p>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  onClick={onStartChat}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#172554] shadow-xl transition-all duration-200 hover:scale-[1.02] hover:bg-indigo-50 active:scale-[0.98]"
                >
                  Launch Live Assistant <ArrowRight className="h-4 w-4 text-[#4338CA]" />
                </button>
                <button
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 backdrop-blur px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
                >
                  <BarChart3 className="h-4 w-4" /> Open Admin Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== TESTIMONIALS ==================== */}
      <section className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172554] dark:text-white">
            Loved by <span className="gradient-text">Teams & Learners</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <div key={item.name} className="glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed italic">
                  "{item.quote}"
                </p>
              </div>
              <div className="mt-6 flex items-center gap-3 pt-4 border-t border-indigo-100/70 dark:border-slate-800">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${item.gradient} text-xs font-bold text-white`}
                >
                  {item.initials}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#172554] dark:text-white">{item.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CONTACT SECTION ==================== */}
      <section id="contact" className="py-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4338CA]/10 px-3.5 py-1 text-xs font-bold text-[#4338CA] dark:text-cyan-300 uppercase tracking-wider">
              Contact Us
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#172554] dark:text-white">
              Need Human Help? <span className="gradient-text">We're Here.</span>
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Submit a question or feedback directly to our team. Every submission is saved in the database and reviewed in the Admin Dashboard.
            </p>
            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-slate-800 text-[#4338CA] dark:text-cyan-400">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-[#172554] dark:text-white">Email Support</p>
                  <p className="text-slate-500 dark:text-slate-400">support@smartfaq.ai</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 dark:bg-slate-800 text-[#8B5CF6]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-[#172554] dark:text-white">Response Time</p>
                  <p className="text-slate-500 dark:text-slate-400">AI: Instant · Human Team: &lt; 4 hrs</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 dark:bg-slate-800 text-[#06B6D4]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-[#172554] dark:text-white">Global Cloud Platform</p>
                  <p className="text-slate-500 dark:text-slate-400">24/7 Distributed Support</p>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={contact.name}
                  onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  placeholder="Alex Johnson"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  placeholder="alex@example.com"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Subject
              </label>
              <input
                type="text"
                required
                value={contact.subject}
                onChange={(e) => setContact({ ...contact, subject: e.target.value })}
                placeholder="Question about SmartFAQ AI"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={contact.message}
                onChange={(e) => setContact({ ...contact, message: e.target.value })}
                placeholder="How can we help you?"
                className="input-field resize-none"
              />
            </div>
            {contactSuccess && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {contactSuccess}
              </div>
            )}
            <button type="submit" disabled={contactSubmitting} className="btn-primary w-full sm:w-auto">
              <Send className="h-4 w-4" />
              {contactSubmitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="border-t border-indigo-100/80 dark:border-slate-800 bg-white/70 dark:bg-[#080D1A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] via-[#8B5CF6] to-[#06B6D4] text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <span className="text-lg font-extrabold text-[#172554] dark:text-white">
                  SmartFAQ <span className="gradient-text">AI</span>
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                Intelligent Question & Answer Assistant powered by NLTK, TF-IDF vectorization, cosine similarity, FastAPI, and SQLite.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#172554] dark:text-white mb-3">
                Navigation
              </h4>
              <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><a href="#home" className="hover:text-[#4338CA]">Home</a></li>
                <li><a href="#features" className="hover:text-[#4338CA]">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-[#4338CA]">How It Works</a></li>
                <li><a href="#faq" className="hover:text-[#4338CA]">FAQ Browser</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#172554] dark:text-white mb-3">
                Platform
              </h4>
              <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li>
                  <button onClick={onStartChat} className="hover:text-[#4338CA]">AI Chatbot</button>
                </li>
                <li>
                  <button onClick={onOpenAdmin} className="hover:text-[#4338CA]">Admin Dashboard</button>
                </li>
                <li><a href="#about" className="hover:text-[#4338CA]">About NLP Engine</a></li>
                <li><a href="#contact" className="hover:text-[#4338CA]">Contact Support</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-indigo-100/70 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 sm:pr-20">
            <p>© {new Date().getFullYear()} SmartFAQ AI. All rights reserved.</p>
            <p>Built with React · Tailwind CSS · Framer Motion · FastAPI · Scikit-learn · NLTK</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
