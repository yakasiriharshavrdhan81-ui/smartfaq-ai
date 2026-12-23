import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X, Maximize2, MessageSquareText } from 'lucide-react'
import ChatInterface from './ChatInterface'

export default function FloatingWidget({
  isOpen,
  onToggle,
  onExpandToFull,
  language,
  welcomeMessageOverride,
  onToast,
}) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="flex h-[540px] max-h-[80vh] w-[calc(100vw-2.5rem)] sm:w-[390px] flex-col overflow-hidden rounded-3xl border border-indigo-200/80 dark:border-slate-700 bg-white dark:bg-[#0F172A] shadow-2xl"
          >
            {/* Widget Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-[#4338CA] via-[#6D28D9] to-[#8B5CF6] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                  <Bot className="h-5 w-5" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#4338CA] bg-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">SmartFAQ AI</p>
                  <p className="text-[11px] text-indigo-100">Instant NLP Assistant · Online</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    onToggle(false)
                    onExpandToFull()
                  }}
                  className="rounded-lg p-1.5 text-white/85 hover:bg-white/20 hover:text-white transition"
                  title="Open full chat window"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onToggle(false)}
                  className="rounded-lg p-1.5 text-white/85 hover:bg-white/20 hover:text-white transition"
                  title="Minimize assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <ChatInterface
                mode="widget"
                language={language}
                welcomeMessageOverride={welcomeMessageOverride}
                onToast={onToast}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => onToggle(!isOpen)}
        className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4338CA] via-[#8B5CF6] to-[#06B6D4] text-white shadow-glow transition"
        aria-label="Toggle SmartFAQ AI Assistant"
      >
        {!isOpen && (
          <span className="absolute inset-0 rounded-2xl bg-[#8B5CF6] opacity-40 animate-ping" />
        )}
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
              <X className="h-6 w-6 relative z-10" />
            </motion.span>
          ) : (
            <motion.span key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
              <MessageSquareText className="h-6 w-6 relative z-10" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  )
}
