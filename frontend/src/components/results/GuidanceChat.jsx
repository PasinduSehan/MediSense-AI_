import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Mic, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { chatGuidance } from '../../services/api'
import { SUGGESTED_CHAT_QUESTIONS } from '../../data/mockData'

export default function GuidanceChat({ context = {}, compact = false }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I can help explain your results and medications. Try a suggested question below.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, loading])

  const send = async (text) => {
    const msg = text.trim()
    if (!msg || loading) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const res = await chatGuidance(msg, context)
      if (res.emergency) toast.error('Possible emergency — seek care if severe')
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply || 'I could not generate a response. Please try again.' }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, something went wrong. Please try again.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      toast.error('Voice input is not supported in this browser.')
      return
    }
    const rec = new SR()
    rec.lang = 'en-US'
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      setInput(transcript)
    }
    rec.start()
  }

  return (
    <div className="flex flex-col">
      <div
        className="mb-4 max-h-96 space-y-4 overflow-y-auto rounded-3xl bg-slate-50 p-4 shadow-sm dark:bg-slate-900/80"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-3xl px-4 py-3 shadow-sm transition-colors ${
                m.role === 'user'
                  ? 'bg-cyan-600 text-white rounded-br-none'
                  : 'bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100 rounded-bl-none'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-slate-400 dark:text-slate-300">
                  <MessageCircle className="h-3.5 w-3.5" /> Assistant
                </div>
              )}
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.text}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-3xl bg-slate-200 px-4 py-3 text-sm text-slate-500 dark:bg-slate-700">
              Assistant is typing...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {!compact && (
        <div className="mb-3 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_CHAT_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                className="rounded-full border border-cyan-300 px-3 py-2 text-sm text-cyan-700 transition hover:bg-cyan-50 dark:border-cyan-500/30 dark:text-cyan-200 dark:hover:bg-cyan-500/10"
              >
                {q}
              </button>
            ))}
          </div>
          {Object.keys(context).length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Context sent to MediSense Coach:</p>
              <div className="mt-2 space-y-1">
                {context.hasReport && <p>• Recent report analysis is available.</p>}
                {context.hasRx && <p>• Prescription information is available.</p>}
                {context.healthMetrics && (
                  <p>• Health metrics: systolic {context.healthMetrics.systolic}, diastolic {context.healthMetrics.diastolic}, blood sugar {context.healthMetrics.bloodSugar}, LDL {context.healthMetrics.ldl}.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
      >
        <button
          type="button"
          onClick={startVoice}
          className="flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label="Voice input for prescription or question"
        >
          <Mic className="h-5 w-5" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your health..."
          className="min-h-touch flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20"
          aria-label="Chat message"
        />
        <button type="submit" className="btn-primary !min-w-touch flex items-center justify-center px-4" disabled={loading}>
          <Send className="h-4 w-4" />
          <span className="sr-only">Send</span>
        </button>
      </form>
    </div>
  )
}
