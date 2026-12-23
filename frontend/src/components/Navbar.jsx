import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  Sun,
  Moon,
  Globe,
  ShieldCheck,
  MessageSquare,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react'
import { LANGUAGES, getLangMeta } from '../lib/i18n'

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
]

export default function Navbar({
  view,
  onNavigate,
  darkMode,
  onToggleDark,
  language,
  onChangeLanguage,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const langRef = useRef(null)
  const currentLang = getLangMeta(language)

  useEffect(() => {
    function handleClick(e) {
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleNavClick(href) {
    setMobileOpen(false)
    if (view !== 'landing') {
      onNavigate('landing')
      setTimeout(() => {
        const el = document.querySelector(href)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 120)
    } else {
      const el = document.querySelector(href)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <header className="sticky top-0 z-40 glass-nav transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <button
          onClick={() => {
            onNavigate('landing')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className="flex items-center gap-2.5 group"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] via-[#8B5CF6] to-[#06B6D4] text-white shadow-glow transition-transform duration-200 group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-[#172554] dark:text-white">
            SmartFAQ <span className="gradient-text">AI</span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <button
              key={item.href}
              onClick={() => handleNavClick(item.href)}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-indigo-50/80 dark:hover:bg-slate-800/80 hover:text-[#4338CA] dark:hover:text-cyan-300 transition"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Language Dropdown */}
          <div className="relative" ref={langRef}>
            <button
              onClick={() => setLangOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#4338CA]/40 transition"
              title="Change language"
            >
              <Globe className="h-3.5 w-3.5 text-[#4338CA] dark:text-cyan-400" />
              <span className="hidden sm:inline">{currentLang.short}</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>
            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-44 rounded-xl glass-card p-1.5 shadow-xl z-50"
                >
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        onChangeLanguage(l.code)
                        setLangOpen(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                        language === l.code
                          ? 'bg-[#4338CA] text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{l.native}</span>
                      <span className="opacity-75">{l.short}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dark Mode Toggle */}
          <button
            onClick={onToggleDark}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-amber-300 hover:border-[#4338CA]/40 transition"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-[#4338CA]" />}
          </button>

          {/* Admin Button */}
          <button
            onClick={() => {
              onNavigate('admin')
              setMobileOpen(false)
            }}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${
              view === 'admin'
                ? 'border-[#4338CA] bg-[#4338CA] text-white shadow-glow'
                : 'border-indigo-100 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:border-[#4338CA]/50'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </button>

          {/* Chat Button */}
          <button
            onClick={() => {
              onNavigate('chat')
              setMobileOpen(false)
            }}
            className="hidden sm:inline-flex btn-primary !px-4 !py-2 !text-xs !rounded-xl"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Start Chatting
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 lg:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden border-t border-indigo-100/70 dark:border-slate-800 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-xl"
          >
            <div className="space-y-1 px-4 py-4">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.href}
                  onClick={() => handleNavClick(item.href)}
                  className="block w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800"
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-3 flex flex-col gap-2 border-t border-indigo-100/70 dark:border-slate-800">
                <button
                  onClick={() => {
                    onNavigate('chat')
                    setMobileOpen(false)
                  }}
                  className="btn-primary w-full !py-2.5 text-sm"
                >
                  <MessageSquare className="h-4 w-4" /> Start Chatting
                </button>
                <button
                  onClick={() => {
                    onNavigate('admin')
                    setMobileOpen(false)
                  }}
                  className="btn-secondary w-full !py-2.5 text-sm"
                >
                  <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
