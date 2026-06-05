import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, ArrowRight, Shield, Sparkles, Stethoscope } from 'lucide-react'
import { useAuthStore } from '../store/authStore'

export default function Landing() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 dark:bg-[#0a0f1a] dark:text-slate-100 transition-colors duration-300">
      <header className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 font-bold text-xl">
          <Activity className="h-8 w-8 text-blue-600 dark:text-cyan-400" /> MediSense AI
        </div>
        <div className="flex gap-3">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-gradient text-sm !min-h-10">Launch Dashboard</Link>
          ) : (
            <>
              <Link to="/auth/login" className="px-4 py-2 text-sm font-medium hover:text-blue-600 dark:hover:text-cyan-400">Sign in</Link>
              <Link to="/auth/register" className="btn-gradient text-sm !min-h-10">Get Started</Link>
            </>
          )}
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl md:text-7xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500 bg-clip-text text-transparent"
        >
          Healthcare intelligence, reimagined.
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-6 text-xl text-slate-600 max-w-2xl mx-auto dark:text-slate-400">
          Simplify medical reports · Track prescriptions · Schedule reminders · AI wellness plans — one premium, secure portal.
        </motion.p>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-10 flex flex-wrap justify-center gap-4">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="btn-gradient inline-flex">
                Launch Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/reports" className="btn-secondary border-slate-300 dark:border-slate-700">Analyze Health Reports</Link>
            </>
          ) : (
            <>
              <Link to="/auth/register" className="btn-gradient inline-flex">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/auth/login" className="btn-secondary border-slate-300 dark:border-slate-700">Start AI Analysis</Link>
            </>
          )}
        </motion.div>

        <div className="mt-24 grid md:grid-cols-3 gap-6 text-left">
          {[
            { icon: Stethoscope, title: 'Report Analyzer', desc: 'Secure OCR + plain-language summaries with interactive metrics tracking' },
            { icon: Shield, title: 'Prescription Intelligence', desc: 'Drug-to-drug interactions warnings, safety scores & generic alternatives' },
            { icon: Sparkles, title: 'AI Symptom Checker & Health Coach', desc: 'Symptom probabilities, specialist recommendations, personalized diets & fitness guidelines' },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="glass-panel p-8"
            >
              <f.icon className="h-10 w-10 text-cyan-500 mb-4" />
              <h3 className="font-bold text-lg">{f.title}</h3>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}
