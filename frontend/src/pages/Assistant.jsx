import { useState } from 'react'
import { motion } from 'framer-motion'
import { Mic, Stethoscope, AlertTriangle, ShieldCheck, UserCheck, ArrowRight, Activity } from 'lucide-react'
import toast from 'react-hot-toast'
import GuidanceChat from '../components/results/GuidanceChat'
import { symptomCheck } from '../services/api'
import { useHealthStore } from '../store/healthStore'

export default function Assistant() {
  const lastResults = useHealthStore((s) => s.lastResults)
  const healthMetrics = useHealthStore((s) => s.metrics)
  const [symptoms, setSymptoms] = useState('')
  const [assessment, setAssessment] = useState(null)
  const [loading, setLoading] = useState(false)

  const runSymptomCheck = async () => {
    if (!symptoms.trim()) return
    setLoading(true)
    try {
      const res = await symptomCheck(symptoms)
      setAssessment(res)
      if (res.urgency === 'high') {
        toast.error('High Urgency Warning — Seek immediate clinical care!', { duration: 6000 })
      } else {
        toast.success('AI Symptom Assessment ready')
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || e.message || 'Symptom check failed')
    } finally {
      setLoading(false)
    }
  }

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return toast.error('Web Speech API is not supported in this browser')
    const rec = new SR()
    rec.onresult = (e) => setSymptoms(e.results[0][0].transcript)
    rec.start()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Smart Health Assistant</h1>
        <p className="text-slate-500 mt-1">Check symptoms, ask health questions, and read AI explanations.</p>
      </div>

      <div className="space-y-6">
        <motion.div className="glass-panel p-6" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-cyan-500" /> AI Symptom Checker
              </h2>
              <p className="text-xs text-slate-500 mt-1">Describe how you feel conversationally to estimate severity and recommended specialists.</p>
            </div>
            <button
              type="button"
              onClick={startVoice}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Mic className="h-4.5 w-4.5" /> Voice Input
            </button>
          </div>

          <textarea
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Describe symptoms (e.g. headache behind eyes, mild sore throat, or tightness in chest)..."
            className="input-field mt-4 min-h-[120px] w-full resize-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 border-slate-200 dark:border-slate-700"
          />

          <button
            type="button"
            onClick={runSymptomCheck}
            disabled={loading}
            className="btn-gradient mt-4 w-full md:w-auto"
          >
            {loading ? 'Analyzing Symptoms...' : 'Analyze Symptoms'}
          </button>

          {assessment && (
            <div className="mt-6 space-y-4">
              <div className={`rounded-xl border p-5 ${
                assessment.urgency === 'high'
                  ? 'bg-rose-500/10 border-rose-500/25 text-rose-900 dark:text-rose-200'
                  : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-950 dark:text-emerald-200'
              }`}>
                <div className="flex items-center gap-2 mb-2 font-bold text-sm uppercase tracking-wider">
                  {assessment.urgency === 'high' ? <AlertTriangle className="h-5 w-5 text-rose-500" /> : <ShieldCheck className="h-5 w-5 text-emerald-500" />}
                  <span>Urgency Level: {assessment.urgency}</span>
                </div>
                <p className="font-medium text-sm leading-relaxed">{assessment.assessment}</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="border dark:border-slate-800 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Activity className="h-4 w-4 text-cyan-500" /> Estimated Probabilities
                  </span>
                  <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{assessment.probability || 'N/A'}</p>
                </div>
                <div className="border dark:border-slate-800 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <UserCheck className="h-4 w-4 text-cyan-500" /> Recommended Specialist
                  </span>
                  <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{assessment.specialist || 'N/A'}</p>
                </div>
                <div className="border dark:border-slate-800 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <AlertTriangle className="h-4 w-4 text-cyan-500" /> Clinical Severity
                  </span>
                  <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{assessment.severity || 'N/A'}</p>
                </div>
                <div className="border dark:border-slate-800 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <ArrowRight className="h-4 w-4 text-cyan-500" /> Recommended Next Step
                  </span>
                  <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{assessment.nextSteps || 'N/A'}</p>
                </div>
              </div>

              {assessment.recommendations?.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-xs bg-slate-50/80 dark:bg-slate-950/40">
                  <h4 className="font-bold mb-2">Self-Care Instructions:</h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
                    {assessment.recommendations.map((r, idx) => <li key={idx}>{r}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </motion.div>

        <motion.div className="glass-panel p-6" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="font-semibold text-lg">AI Wellness Coach Q&A</h2>
          <p className="text-xs text-slate-500 mt-1">Ask about laboratory parameters, medications, nutrition guidelines, or physical fitness logs.</p>
          <GuidanceChat
            context={{
              ...lastResults?.chatContext,
              healthMetrics,
              hasReport: lastResults?.chatContext?.hasReport,
              hasRx: lastResults?.chatContext?.hasRx,
            }}
          />
        </motion.div>
      </div>
    </div>
  )
}
