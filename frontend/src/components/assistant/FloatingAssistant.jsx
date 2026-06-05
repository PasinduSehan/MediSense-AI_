import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X } from 'lucide-react'
import { useUiStore } from '../../store/uiStore'
import GuidanceChat from '../results/GuidanceChat'
import { useHealthStore } from '../../store/healthStore'

export default function FloatingAssistant() {
  const open = useUiStore((s) => s.assistantOpen)
  const setOpen = useUiStore((s) => s.setAssistantOpen)
  const lastResults = useHealthStore((s) => s.lastResults)
  const healthMetrics = useHealthStore((s) => s.metrics)

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full premium-gradient text-white shadow-glow lg:bottom-8"
        aria-label="Open AI assistant"
      >
        <Bot className="h-7 w-7" />
      </motion.button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              className="fixed bottom-24 right-4 z-50 w-[min(100vw-2rem,420px)] glass-panel shadow-premium lg:bottom-8"
            >
              <div className="flex items-center justify-between border-b border-slate-200/50 px-4 py-3 dark:border-slate-700">
                <span className="font-semibold flex items-center gap-2">
                  <Bot className="h-5 w-5 text-brand-cyan" /> MediSense Coach
                </span>
                <button type="button" onClick={() => setOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4 max-h-[60vh] overflow-y-auto">
                <GuidanceChat
                  context={{
                    ...lastResults?.chatContext,
                    healthMetrics,
                    hasReport: lastResults?.chatContext?.hasReport,
                    hasRx: lastResults?.chatContext?.hasRx,
                  }}
                  compact
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
