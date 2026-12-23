import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import Navbar from './components/Navbar'
import LandingPage from './components/LandingPage'
import ChatInterface from './components/ChatInterface'
import FloatingWidget from './components/FloatingWidget'
import AdminDashboard from './components/AdminDashboard'
import { api } from './lib/api'

function getInitialView() {
  const path = window.location.pathname.replace(/\/+$/, '')
  if (path === '/chat') return 'chat'
  if (path === '/admin') return 'admin'
  return 'landing'
}

export default function App() {
  const [view, setView] = useState(getInitialView)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('smartfaq_theme') === 'dark')
  const [language, setLanguage] = useState(() => localStorage.getItem('smartfaq_lang') || 'en')
  const [widgetOpen, setWidgetOpen] = useState(false)
  const [pendingQuestion, setPendingQuestion] = useState('')
  const [welcomeOverride, setWelcomeOverride] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('smartfaq_theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    localStorage.setItem('smartfaq_lang', language)
  }, [language])

  useEffect(() => {
    api.config().then((cfg) => {
      if (cfg.welcome_message) setWelcomeOverride(cfg.welcome_message)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    const onPop = () => setView(getInitialView())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  function navigate(nextView) {
    setView(nextView)
    const path = nextView === 'landing' ? '/' : `/${nextView}`
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function showToast(message, type = 'success') {
    setToast({ message, type, id: Date.now() })
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev))
    }, 3200)
  }

  function handleAskQuestion(question) {
    setPendingQuestion(question)
    navigate('chat')
  }

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-[#172554] dark:bg-[#0B1120] dark:text-slate-100 transition-colors duration-300">
      <Navbar
        view={view}
        onNavigate={navigate}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        language={language}
        onChangeLanguage={setLanguage}
      />

      <main>
        {view === 'landing' && (
          <LandingPage
            language={language}
            onStartChat={() => navigate('chat')}
            onAskQuestion={handleAskQuestion}
            onOpenAdmin={() => navigate('admin')}
            onToast={showToast}
          />
        )}

        {view === 'chat' && (
          <ChatInterface
            mode="full"
            language={language}
            onChangeLanguage={setLanguage}
            initialQuestion={pendingQuestion}
            onConsumeInitialQuestion={() => setPendingQuestion('')}
            welcomeMessageOverride={welcomeOverride}
            onToast={showToast}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard
            onToast={showToast}
            onSettingsUpdated={(s) => {
              if (s.welcome_message) setWelcomeOverride(s.welcome_message)
            }}
          />
        )}
      </main>

      {/* Floating Responsive Assistant Widget (shown outside full-screen chat) */}
      {view !== 'chat' && (
        <FloatingWidget
          isOpen={widgetOpen}
          onToggle={setWidgetOpen}
          onExpandToFull={() => navigate('chat')}
          language={language}
          welcomeMessageOverride={welcomeOverride}
          onToast={showToast}
        />
      )}

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            className={`fixed bottom-5 left-5 z-[60] flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold shadow-2xl border backdrop-blur-xl ${
              toast.type === 'error'
                ? 'bg-rose-500/95 border-rose-400 text-white'
                : 'bg-[#172554]/95 border-indigo-400/30 text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
