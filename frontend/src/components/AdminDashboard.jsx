import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheck,
  LogOut,
  BarChart3,
  BookOpen,
  FolderKanban,
  AlertCircle,
  MessageSquare,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  Zap,
  Sparkles,
  X,
  Eye,
  Mail,
  Lock,
  User,
  Cpu,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { api, getAdminToken, setAdminToken } from '../lib/api'

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'faqs', label: 'Manage FAQs', icon: BookOpen },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'unanswered', label: 'Unanswered & Feedback', icon: AlertCircle },
  { id: 'conversations', label: 'Conversations', icon: MessageSquare },
  { id: 'settings', label: 'NLP Settings', icon: Settings },
]

const COLOR_OPTIONS = ['#4338CA', '#7C3AED', '#8B5CF6', '#06B6D4', '#2563EB', '#0D9488', '#D97706', '#EC4899']
const ICON_OPTIONS = ['Sparkles', 'GraduationCap', 'Cpu', 'Layers', 'UserCheck', 'CreditCard', 'Wrench', 'Headphones', 'HelpCircle']

export default function AdminDashboard({ onToast, onSettingsUpdated }) {
  const [admin, setAdmin] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [loginForm, setLoginForm] = useState({ username: '', password: '' })
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')

  const [activeTab, setActiveTab] = useState('overview')
  const [analytics, setAnalytics] = useState(null)
  const [faqs, setFaqs] = useState([])
  const [categories, setCategories] = useState([])
  const [settingsForm, setSettingsForm] = useState({
    similarity_threshold: 0.22,
    fallback_message: '',
    welcome_message: '',
  })
  const [engineInfo, setEngineInfo] = useState(null)
  const [loadingData, setLoadingData] = useState(false)

  // Filters
  const [faqSearch, setFaqSearch] = useState('')
  const [faqCatFilter, setFaqCatFilter] = useState('all')

  // FAQ Modal
  const [faqModalOpen, setFaqModalOpen] = useState(false)
  const [editingFaq, setEditingFaq] = useState(null)
  const [faqForm, setFaqForm] = useState({
    category_id: '',
    question: '',
    answer: '',
    keywords: '',
    is_active: true,
    es_q: '',
    es_a: '',
  })
  const [faqError, setFaqError] = useState('')

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [editingCat, setEditingCat] = useState(null)
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    icon: 'HelpCircle',
    color: '#4338CA',
  })
  const [catError, setCatError] = useState('')

  // Conversation Viewer Modal
  const [viewingConv, setViewingConv] = useState(null)

  // NLP Playground
  const [testQuery, setTestQuery] = useState('')
  const [testResult, setTestResult] = useState(null)

  useEffect(() => {
    const token = getAdminToken()
    if (!token) {
      setCheckingAuth(false)
      return
    }
    api
      .adminMe()
      .then((res) => {
        setAdmin(res.admin)
      })
      .catch(() => {
        setAdminToken('')
      })
      .finally(() => setCheckingAuth(false))
  }, [])

  useEffect(() => {
    if (admin) {
      loadAllData()
    }
  }, [admin])

  async function loadAllData() {
    setLoadingData(true)
    try {
      const [an, fq, ct, st] = await Promise.all([
        api.adminAnalytics(),
        api.adminFaqs(),
        api.categories(),
        api.adminSettings(),
      ])
      setAnalytics(an)
      setFaqs(fq.faqs || [])
      setCategories(ct.categories || [])
      setSettingsForm({
        similarity_threshold: st.similarity_threshold,
        fallback_message: st.fallback_message,
        welcome_message: st.welcome_message,
      })
      setEngineInfo(st.engine)
    } catch (err) {
      if (err.status === 401) {
        setAdminToken('')
        setAdmin(null)
      } else {
        onToast?.(err.message || 'Failed to load dashboard data', 'error')
      }
    } finally {
      setLoadingData(false)
    }
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoginLoading(true)
    setLoginError('')
    try {
      const res = await api.adminLogin(loginForm.username, loginForm.password)
      setAdminToken(res.token)
      setAdmin(res.admin)
      onToast?.(`Welcome back, ${res.admin.username}!`, 'success')
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials')
    } finally {
      setLoginLoading(false)
    }
  }

  function handleLogout() {
    setAdminToken('')
    setAdmin(null)
    setAnalytics(null)
    onToast?.('Logged out securely', 'success')
  }

  function openAddFaq(prefillQuestion = '') {
    setEditingFaq(null)
    setFaqError('')
    setFaqForm({
      category_id: categories[0]?.id || '',
      question: prefillQuestion,
      answer: '',
      keywords: '',
      is_active: true,
      es_q: '',
      es_a: '',
    })
    setFaqModalOpen(true)
  }

  function openEditFaq(faq) {
    setEditingFaq(faq)
    setFaqError('')
    setFaqForm({
      category_id: faq.category_id,
      question: faq.question,
      answer: faq.answer,
      keywords: faq.keywords || '',
      is_active: Boolean(faq.is_active),
      es_q: faq.translations?.es?.question || '',
      es_a: faq.translations?.es?.answer || '',
    })
    setFaqModalOpen(true)
  }

  async function handleSaveFaq(e) {
    e.preventDefault()
    setFaqError('')
    const translations = { ...(editingFaq?.translations || {}) }
    if (faqForm.es_q.trim() && faqForm.es_a.trim()) {
      translations.es = { question: faqForm.es_q.trim(), answer: faqForm.es_a.trim() }
    }
    const payload = {
      category_id: Number(faqForm.category_id),
      question: faqForm.question.trim(),
      answer: faqForm.answer.trim(),
      keywords: faqForm.keywords.trim(),
      is_active: faqForm.is_active,
      translations,
    }
    try {
      if (editingFaq) {
        await api.adminUpdateFaq(editingFaq.id, payload)
        onToast?.('FAQ updated & NLP index rebuilt', 'success')
      } else {
        await api.adminCreateFaq(payload)
        onToast?.('FAQ added & NLP index rebuilt', 'success')
      }
      setFaqModalOpen(false)
      loadAllData()
    } catch (err) {
      setFaqError(err.message || 'Could not save FAQ')
    }
  }

  async function handleDeleteFaq(faq) {
    if (!window.confirm(`Delete FAQ: "${faq.question}"?`)) return
    try {
      await api.adminDeleteFaq(faq.id)
      onToast?.('FAQ deleted & NLP index rebuilt', 'success')
      loadAllData()
    } catch (err) {
      onToast?.(err.message || 'Delete failed', 'error')
    }
  }

  function openAddCat() {
    setEditingCat(null)
    setCatError('')
    setCatForm({ name: '', description: '', icon: 'HelpCircle', color: '#4338CA' })
    setCatModalOpen(true)
  }

  function openEditCat(cat) {
    setEditingCat(cat)
    setCatError('')
    setCatForm({ name: cat.name, description: cat.description || '', icon: cat.icon || 'HelpCircle', color: cat.color || '#4338CA' })
    setCatModalOpen(true)
  }

  async function handleSaveCat(e) {
    e.preventDefault()
    setCatError('')
    try {
      if (editingCat) {
        await api.adminUpdateCategory(editingCat.id, catForm)
        onToast?.('Category updated', 'success')
      } else {
        await api.adminCreateCategory(catForm)
        onToast?.('Category created', 'success')
      }
      setCatModalOpen(false)
      loadAllData()
    } catch (err) {
      setCatError(err.message || 'Failed to save category')
    }
  }

  async function handleDeleteCat(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return
    try {
      await api.adminDeleteCategory(cat.id)
      onToast?.('Category deleted', 'success')
      loadAllData()
    } catch (err) {
      onToast?.(err.message || 'Cannot delete category', 'error')
    }
  }

  async function handleInspectConv(convId) {
    try {
      const data = await api.adminGetConversation(convId)
      setViewingConv(data)
    } catch (err) {
      onToast?.(err.message || 'Failed to load conversation', 'error')
    }
  }

  async function handleDeleteConv(convId) {
    if (!window.confirm('Delete this conversation permanently?')) return
    try {
      await api.adminDeleteConversation(convId)
      onToast?.('Conversation deleted', 'success')
      if (viewingConv?.conversation?.id === convId) setViewingConv(null)
      loadAllData()
    } catch (err) {
      onToast?.(err.message || 'Delete failed', 'error')
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    try {
      const res = await api.adminUpdateSettings({
        similarity_threshold: Number(settingsForm.similarity_threshold),
        fallback_message: settingsForm.fallback_message,
        welcome_message: settingsForm.welcome_message,
      })
      setEngineInfo(res.engine)
      onSettingsUpdated?.(settingsForm)
      onToast?.('NLP Settings saved & engine updated!', 'success')
    } catch (err) {
      onToast?.(err.message || 'Failed to save settings', 'error')
    }
  }

  async function handleReindex() {
    try {
      const res = await api.adminReindex()
      setEngineInfo(res.engine)
      onToast?.('TF-IDF vector index rebuilt successfully!', 'success')
    } catch (err) {
      onToast?.(err.message || 'Reindex failed', 'error')
    }
  }

  async function handleNlpTest(e) {
    e.preventDefault()
    if (!testQuery.trim()) return
    try {
      const res = await api.adminNlpTest(testQuery.trim())
      setTestResult(res)
    } catch (err) {
      onToast?.(err.message || 'NLP test failed', 'error')
    }
  }

  // ---------- LOADING ----------
  if (checkingAuth) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-[#4338CA]" />
      </div>
    )
  }

  // ---------- LOGIN GATE ----------
  if (!admin) {
    return (
      <div className="hero-mesh flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md glass-card rounded-3xl p-8"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4338CA] via-[#8B5CF6] to-[#06B6D4] text-white shadow-glow">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-center text-2xl font-extrabold text-[#172554] dark:text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1.5 text-center text-sm text-slate-500 dark:text-slate-400">
            Sign in to manage FAQs, analytics, and NLP settings.
          </p>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Username or Email
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  placeholder="admin"
                  className="input-field !pl-10"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="input-field !pl-10"
                />
              </div>
            </div>

            {loginError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                {loginError}
              </div>
            )}

            <button type="submit" disabled={loginLoading} className="btn-primary w-full">
              {loginLoading ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="mt-6 rounded-2xl bg-indigo-50/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-slate-700 p-3.5 text-center text-xs text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-[#4338CA] dark:text-cyan-400 mb-1">
              Default Demo Credentials
            </p>
            <p>
              Username: <code className="font-bold">admin</code> · Password:{' '}
              <code className="font-bold">SmartFAQ@2026</code>
            </p>
            <button
              type="button"
              onClick={() => setLoginForm({ username: 'admin', password: 'SmartFAQ@2026' })}
              className="mt-2 text-[11px] font-bold text-[#8B5CF6] hover:underline"
            >
              Auto-fill demo credentials
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  const kpis = analytics?.kpis || {}
  const filteredFaqs = faqs.filter((f) => {
    const matchCat = faqCatFilter === 'all' || String(f.category_id) === String(faqCatFilter)
    const q = faqSearch.trim().toLowerCase()
    const matchQ =
      !q ||
      f.question.toLowerCase().includes(q) ||
      f.answer.toLowerCase().includes(q) ||
      (f.keywords || '').toLowerCase().includes(q)
    return matchCat && matchQ
  })

  const pieData = [
    { name: 'Answered', value: kpis.answered_questions || 0, color: '#10B981' },
    { name: 'Unanswered', value: kpis.unanswered_questions || 0, color: '#F59E0B' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172554] dark:text-white flex items-center gap-2.5">
            <ShieldCheck className="h-7 w-7 text-[#4338CA] dark:text-cyan-400" />
            Admin Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Signed in as <span className="font-semibold text-[#4338CA] dark:text-cyan-300">{admin.username}</span> ·{' '}
            {engineInfo?.method || 'TF-IDF + Cosine Similarity'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAllData}
            className="btn-secondary !py-2 !px-3.5 !text-xs"
            disabled={loadingData}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-100 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-[#4338CA] to-[#8B5CF6] text-white shadow-glow'
                  : 'glass-card text-slate-600 dark:text-slate-300 hover:border-[#4338CA]/40'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              {tab.id === 'unanswered' && (kpis.unanswered_questions || 0) > 0 && (
                <span className="rounded-full bg-amber-400 text-[#172554] px-1.5 py-0.5 text-[10px] font-extrabold">
                  {analytics?.unanswered_questions?.length || 0}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total FAQs', val: kpis.total_faqs ?? 0, sub: `${kpis.total_categories ?? 0} categories`, icon: BookOpen, color: 'from-[#4338CA] to-[#6366F1]' },
              { label: 'Questions Asked', val: kpis.total_questions ?? 0, sub: `${kpis.total_conversations ?? 0} chats`, icon: MessageSquare, color: 'from-[#8B5CF6] to-[#A855F7]' },
              { label: 'Success Answer Rate', val: `${kpis.success_rate ?? 0}%`, sub: `${kpis.answered_questions ?? 0} matched`, icon: CheckCircle2, color: 'from-emerald-500 to-teal-500' },
              { label: 'Unanswered Queries', val: kpis.unanswered_questions ?? 0, sub: `${kpis.avg_response_ms ?? 0} ms avg`, icon: AlertCircle, color: 'from-amber-500 to-orange-500' },
            ].map((card) => {
              const Icon = card.icon
              return (
                <div key={card.label} className="glass-card rounded-2xl p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.label}</p>
                      <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#172554] dark:text-white">
                        {card.val}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">{card.sub}</p>
                    </div>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} text-white shadow-sm`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Trend Area Chart */}
            <div className="lg:col-span-7 glass-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4 flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#4338CA]" /> Questions Activity (Last 14 Days)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.daily_trend || []}>
                    <defs>
                      <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4338CA" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4338CA" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="gradAns" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                      labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
                      itemStyle={{ color: '#E2E8F0' }}
                    />
                    <Area type="monotone" dataKey="total" name="Total" stroke="#4338CA" strokeWidth={2.5} fill="url(#gradTotal)" />
                    <Area type="monotone" dataKey="answered" name="Answered" stroke="#06B6D4" strokeWidth={2.5} fill="url(#gradAns)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Answered vs Unanswered Pie */}
            <div className="lg:col-span-5 glass-card rounded-2xl p-5 flex flex-col">
              <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4">
                Answer Resolution & Satisfaction
              </h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} innerRadius={52} outerRadius={78} paddingAngle={4} dataKey="value">
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-6 text-xs font-semibold">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Answered ({kpis.answered_questions || 0})</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Unanswered ({kpis.unanswered_questions || 0})</span>
              </div>
              <div className="mt-auto pt-4 border-t border-indigo-100/70 dark:border-slate-800 grid grid-cols-2 gap-3 text-center text-xs">
                <div>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400 text-base">{kpis.satisfaction_rate ?? 100}%</p>
                  <p className="text-slate-400">Positive Feedback</p>
                </div>
                <div>
                  <p className="font-bold text-[#4338CA] dark:text-cyan-400 text-base">{kpis.avg_confidence ?? 0}%</p>
                  <p className="text-slate-400">Avg Cosine Score</p>
                </div>
              </div>
            </div>
          </div>

          {/* Category Breakdown Bar + Top FAQs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 glass-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4">
                FAQ Hits by Category
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.category_breakdown || []} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b822" />
                    <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis dataKey="name" type="category" width={138} interval={0} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                      labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
                      itemStyle={{ color: '#E2E8F0' }}
                    />
                    <Bar dataKey="hits" name="Total Hits" radius={[0, 8, 8, 0]}>
                      {(analytics?.category_breakdown || []).map((c) => (
                        <Cell key={c.name} fill={c.color || '#4338CA'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 glass-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4">
                Most Frequently Asked FAQs
              </h3>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {(analytics?.top_faqs || []).map((faq, i) => (
                  <div
                    key={faq.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-indigo-50/50 dark:bg-slate-800/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#4338CA]/15 text-[11px] font-extrabold text-[#4338CA] dark:text-cyan-300">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#172554] dark:text-white">{faq.question}</p>
                        <p className="text-[10px] text-slate-400">{faq.category_name}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-[#4338CA] dark:text-cyan-300">
                      {faq.hit_count} hits
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: MANAGE FAQs ==================== */}
      {activeTab === 'faqs' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between glass-card rounded-2xl p-4">
            <div className="flex flex-1 flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder="Search FAQs by question, answer, or keywords..."
                  className="input-field !pl-10"
                />
              </div>
              <select
                value={faqCatFilter}
                onChange={(e) => setFaqCatFilter(e.target.value)}
                className="input-field sm:w-52"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button onClick={() => openAddFaq()} className="btn-primary !py-2.5 text-sm shrink-0">
              <Plus className="h-4 w-4" /> Add New FAQ
            </button>
          </div>

          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-indigo-50/70 dark:bg-slate-800/80 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Question & Answer</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5 text-center">Hits</th>
                    <th className="px-4 py-3.5 text-center">Ratings</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-100/70 dark:divide-slate-800">
                  {filteredFaqs.map((faq) => (
                    <tr key={faq.id} className="hover:bg-indigo-50/35 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3.5 max-w-md">
                        <p className="font-bold text-[#172554] dark:text-white line-clamp-1">{faq.question}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{faq.answer}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className="rounded-full px-2.5 py-1 text-[10px] font-bold text-white"
                          style={{ backgroundColor: faq.category_color || '#4338CA' }}
                        >
                          {faq.category_name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-[#4338CA] dark:text-cyan-300">
                        {faq.hit_count}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-emerald-600 text-xs mr-2">
                          <ThumbsUp className="h-3 w-3" /> {faq.helpful_count}
                        </span>
                        <span className="inline-flex items-center gap-1 text-rose-500 text-xs">
                          <ThumbsDown className="h-3 w-3" /> {faq.not_helpful_count}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEditFaq(faq)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-indigo-100 hover:text-[#4338CA] dark:hover:bg-slate-700 transition mr-1"
                          title="Edit FAQ"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteFaq(faq)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 transition"
                          title="Delete FAQ"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredFaqs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-slate-400">
                        No FAQs match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CATEGORIES ==================== */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Manage {categories.length} FAQ categories
            </p>
            <button onClick={openAddCat} className="btn-primary !py-2.5 text-sm">
              <Plus className="h-4 w-4" /> Add Category
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <div key={cat.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: cat.color || '#4338CA' }}
                    />
                    <span className="rounded-full bg-indigo-50 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-[#4338CA] dark:text-cyan-300">
                      {cat.faq_count || 0} FAQs
                    </span>
                  </div>
                  <h3 className="mt-3 font-bold text-base text-[#172554] dark:text-white">{cat.name}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {cat.description || 'No description provided.'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-indigo-100/70 dark:border-slate-800 flex items-center justify-end gap-1">
                  <button
                    onClick={() => openEditCat(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-100 hover:text-[#4338CA] dark:hover:bg-slate-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteCat(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: UNANSWERED & FEEDBACK ==================== */}
      {activeTab === 'unanswered' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Unanswered Questions */}
          <div className="glass-card rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" /> Unanswered User Questions
            </h3>
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {(analytics?.unanswered_questions || []).length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">No unanswered questions! Great job.</p>
              ) : (
                analytics.unanswered_questions.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-amber-200/70 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#172554] dark:text-white">
                        "{item.question}"
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Best Score: <span className="font-semibold text-amber-600">{Math.round((item.confidence || 0) * 100)}%</span> ·{' '}
                        {(item.language || 'en').toUpperCase()}
                      </p>
                    </div>
                    <button
                      onClick={() => openAddFaq(item.question)}
                      className="shrink-0 rounded-xl bg-[#4338CA] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#3730A3] transition"
                    >
                      + Add FAQ
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Feedback & Contact Messages */}
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4 flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-emerald-500" /> Recent User Feedback
              </h3>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {(analytics?.recent_feedback || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No feedback ratings submitted yet.</p>
                ) : (
                  analytics.recent_feedback.map((fb) => (
                    <div
                      key={fb.id}
                      className="rounded-xl bg-indigo-50/50 dark:bg-slate-800/60 p-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#172554] dark:text-white truncate">
                          {fb.user_question || fb.matched_question || 'Conversation Answer'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{fb.answer}</p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          fb.feedback === 'helpful'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {fb.feedback === 'helpful' ? <ThumbsUp className="h-3 w-3" /> : <ThumbsDown className="h-3 w-3" />}
                        {fb.feedback === 'helpful' ? 'Helpful' : 'Needs work'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#172554] dark:text-white mb-4 flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#06B6D4]" /> Contact Form Submissions
              </h3>
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {(analytics?.contact_messages || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No contact messages yet.</p>
                ) : (
                  analytics.contact_messages.map((cm) => (
                    <div key={cm.id} className="rounded-xl bg-cyan-50/40 dark:bg-slate-800/60 p-3 text-xs">
                      <div className="flex justify-between font-bold text-[#172554] dark:text-white">
                        <span>{cm.subject}</span>
                        <span className="text-[10px] text-slate-400 font-normal">{cm.email}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 mt-1">{cm.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: CONVERSATIONS ==================== */}
      {activeTab === 'conversations' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-indigo-50/70 dark:bg-slate-800/80 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Conversation Title</th>
                  <th className="px-4 py-3.5">Language</th>
                  <th className="px-4 py-3.5 text-center">Messages</th>
                  <th className="px-4 py-3.5 text-center">Avg Confidence</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-100/70 dark:divide-slate-800">
                {(analytics?.recent_conversations || []).map((c) => (
                  <tr key={c.id} className="hover:bg-indigo-50/35 dark:hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#172554] dark:text-white">{c.title}</p>
                      <p className="text-[10px] text-slate-400">{c.session_id}</p>
                    </td>
                    <td className="px-4 py-3.5 uppercase font-semibold text-xs">{c.language || 'en'}</td>
                    <td className="px-4 py-3.5 text-center font-bold">{c.message_count}</td>
                    <td className="px-4 py-3.5 text-center">
                      {c.avg_confidence != null ? (
                        <span className="rounded-full bg-[#4338CA]/10 px-2.5 py-0.5 text-xs font-bold text-[#4338CA] dark:text-cyan-300">
                          {Math.round(c.avg_confidence * 100)}%
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleInspectConv(c.id)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-indigo-100 hover:text-[#4338CA] mr-1"
                        title="View thread"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteConv(c.id)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-100 hover:text-rose-600"
                        title="Delete thread"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: NLP SETTINGS & PLAYGROUND ==================== */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveSettings} className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#172554] dark:text-white flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#4338CA]" /> Engine Configuration
              </h3>
              <button type="button" onClick={handleReindex} className="btn-secondary !py-1.5 !px-3 !text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Rebuild Index
              </button>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Cosine Similarity Threshold
                </label>
                <span className="rounded-full bg-[#4338CA]/15 px-3 py-0.5 text-xs font-extrabold text-[#4338CA] dark:text-cyan-300">
                  {Math.round(Number(settingsForm.similarity_threshold) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.90"
                step="0.01"
                value={settingsForm.similarity_threshold}
                onChange={(e) => setSettingsForm({ ...settingsForm, similarity_threshold: parseFloat(e.target.value) })}
                className="w-full accent-[#4338CA] cursor-pointer"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Lower values match more loosely; higher values require stricter phrasing to prevent irrelevant answers. Recommended: 20%–35%.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Welcome Message
              </label>
              <textarea
                rows={2}
                required
                value={settingsForm.welcome_message}
                onChange={(e) => setSettingsForm({ ...settingsForm, welcome_message: e.target.value })}
                className="input-field resize-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Fallback Message (Low Confidence)
              </label>
              <textarea
                rows={2}
                required
                value={settingsForm.fallback_message}
                onChange={(e) => setSettingsForm({ ...settingsForm, fallback_message: e.target.value })}
                className="input-field resize-none"
              />
            </div>

            <button type="submit" className="btn-primary">
              Save NLP Settings
            </button>
          </form>

          {/* Live NLP Test Playground */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#172554] dark:text-white flex items-center gap-2">
              <Cpu className="h-5 w-5 text-[#8B5CF6]" /> Live NLP Test Playground
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Test any question against the current TF-IDF matrix without saving to chat history.
            </p>
            <form onSubmit={handleNlpTest} className="flex gap-2">
              <input
                type="text"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                placeholder="e.g. explain ml simply"
                className="input-field flex-1"
              />
              <button type="submit" className="btn-primary !px-4 !py-2 text-xs">
                <Sparkles className="h-4 w-4" /> Test
              </button>
            </form>

            {testResult && (
              <div className="rounded-xl bg-indigo-50/60 dark:bg-slate-900/70 border border-indigo-100 dark:border-slate-700 p-4 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                      testResult.is_answered
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {testResult.is_answered ? 'Matched' : 'Fallback Triggered'}
                  </span>
                  <span className="font-bold text-[#4338CA] dark:text-cyan-300">
                    {Math.round(testResult.confidence * 100)}% ({testResult.response_time_ms} ms)
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-200">{testResult.answer}</p>
                <div className="pt-2 border-t border-indigo-200/50 dark:border-slate-700 space-y-1 text-[11px]">
                  <p><strong>Tokens:</strong> {(testResult.nlp_trace?.tokens || []).join(', ')}</p>
                  <p><strong>Stemmed:</strong> {(testResult.nlp_trace?.stemmed_tokens || []).join(', ')}</p>
                  <p className="font-semibold pt-1">Top Candidates:</p>
                  {(testResult.nlp_trace?.top_candidates || []).map((c) => (
                    <div key={c.id} className="flex justify-between gap-2 text-slate-500">
                      <span className="truncate">{c.question}</span>
                      <span className="font-bold shrink-0">{Math.round(c.score * 100)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== FAQ CREATE/EDIT MODAL ==================== */}
      <AnimatePresence>
        {faqModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto glass-card rounded-3xl p-6 bg-white dark:bg-slate-900"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-[#172554] dark:text-white">
                  {editingFaq ? 'Edit FAQ' : 'Add New FAQ'}
                </h3>
                <button onClick={() => setFaqModalOpen(false)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSaveFaq} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Category</label>
                  <select
                    required
                    value={faqForm.category_id}
                    onChange={(e) => setFaqForm({ ...faqForm, category_id: e.target.value })}
                    className="input-field"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Question</label>
                  <input
                    required
                    value={faqForm.question}
                    onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                    placeholder="What is ...?"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Answer</label>
                  <textarea
                    required
                    rows={3}
                    value={faqForm.answer}
                    onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                    placeholder="Provide a clear, helpful answer..."
                    className="input-field resize-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Keywords / Synonyms (boosts NLP matching)
                  </label>
                  <input
                    value={faqForm.keywords}
                    onChange={(e) => setFaqForm({ ...faqForm, keywords: e.target.value })}
                    placeholder="e.g. pricing cost plans billing"
                    className="input-field"
                  />
                </div>
                <div className="rounded-xl border border-indigo-100 dark:border-slate-700 p-3 space-y-2.5">
                  <p className="text-[11px] font-bold text-[#4338CA] dark:text-cyan-300 uppercase tracking-wider">
                    Optional Spanish Translation
                  </p>
                  <input
                    value={faqForm.es_q}
                    onChange={(e) => setFaqForm({ ...faqForm, es_q: e.target.value })}
                    placeholder="Pregunta en español"
                    className="input-field !text-xs"
                  />
                  <input
                    value={faqForm.es_a}
                    onChange={(e) => setFaqForm({ ...faqForm, es_a: e.target.value })}
                    placeholder="Respuesta en español"
                    className="input-field !text-xs"
                  />
                </div>
                {faqError && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-600">
                    {faqError}
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setFaqModalOpen(false)} className="btn-secondary !py-2 text-sm">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary !py-2 text-sm">
                    {editingFaq ? 'Save Changes' : 'Create FAQ'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== CATEGORY MODAL ==================== */}
      <AnimatePresence>
        {catModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-md glass-card rounded-3xl p-6 bg-white dark:bg-slate-900"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-[#172554] dark:text-white">
                  {editingCat ? 'Edit Category' : 'Add Category'}
                </h3>
                <button onClick={() => setCatModalOpen(false)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSaveCat} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Category Name</label>
                  <input
                    required
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Description</label>
                  <textarea
                    rows={2}
                    value={catForm.description}
                    onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                    className="input-field resize-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Icon</label>
                  <select
                    value={catForm.icon}
                    onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                    className="input-field"
                  >
                    {ICON_OPTIONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Accent Color</label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_OPTIONS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setCatForm({ ...catForm, color: col })}
                        className={`h-7 w-7 rounded-full transition ${catForm.color === col ? 'ring-2 ring-offset-2 ring-[#4338CA] scale-110' : ''}`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
                {catError && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-600">
                    {catError}
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setCatModalOpen(false)} className="btn-secondary !py-2 text-sm">Cancel</button>
                  <button type="submit" className="btn-primary !py-2 text-sm">Save Category</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== CONVERSATION VIEWER MODAL ==================== */}
      <AnimatePresence>
        {viewingConv && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-2xl max-h-[85vh] flex flex-col glass-card rounded-3xl p-6 bg-white dark:bg-slate-900"
            >
              <div className="flex items-center justify-between pb-3 border-b border-indigo-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-[#172554] dark:text-white">{viewingConv.conversation.title}</h3>
                  <p className="text-xs text-slate-400">Session: {viewingConv.conversation.session_id}</p>
                </div>
                <button onClick={() => setViewingConv(null)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {viewingConv.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-4 py-3 text-sm ${
                      m.role === 'user'
                        ? 'bg-[#4338CA] text-white ml-10'
                        : 'bg-indigo-50/70 dark:bg-slate-800 mr-10'
                    }`}
                  >
                    <p className="text-[10px] opacity-75 font-bold uppercase mb-1">
                      {m.role}
                      {m.role === 'assistant' && m.confidence != null && ` · ${Math.round(m.confidence * 100)}% match`}
                    </p>
                    <p>{m.content}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
