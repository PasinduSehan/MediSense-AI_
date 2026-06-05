import { Sparkles } from 'lucide-react'
import { WEEKLY_EMAIL_PREVIEW } from '../data/mockData'

const tips = [
  {
    title: 'Understanding LDL',
    body: 'LDL is often called "bad" cholesterol. Below 100 mg/dL is optimal for many adults; your doctor sets personal targets.',
  },
  {
    title: 'Taking Metformin',
    body: 'Take with meals to reduce stomach upset. Stay hydrated and attend regular kidney function checks as advised.',
  },
  {
    title: 'When to call your doctor',
    body: 'Chest pain, trouble breathing, severe allergic reaction, or unusual bleeding need urgent medical attention.',
  },
]

export default function HealthTips() {
  return (
    <div className="mx-4 mt-6 max-w-4xl md:mx-auto md:px-6 animate-fade-in">
      <h1 className="mb-2 flex items-center gap-2 text-2xl font-bold text-slate-800 dark:text-white">
        <Sparkles className="h-7 w-7 text-medical-teal" />
        AI Wellness Tips
      </h1>
      <p className="mb-8 text-slate-500">Educational content based on common demo scenarios.</p>

      <div className="grid gap-4 md:grid-cols-3 mb-10">
        {tips.map((t) => (
          <article key={t.title} className="glass-card-hover p-5">
            <h2 className="font-semibold text-medical-blue">{t.title}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{t.body}</p>
          </article>
        ))}
      </div>

      <section className="glass-card p-6" aria-label="Weekly email preview">
        <h2 className="text-lg font-bold mb-4">Weekly Health Summary (Email Preview)</h2>
        <div className="rounded-xl border border-slate-200 bg-white p-4 font-mono text-sm dark:border-slate-600 dark:bg-slate-900">
          <p className="text-medical-teal font-sans font-semibold mb-2">{WEEKLY_EMAIL_PREVIEW.subject}</p>
          <pre className="whitespace-pre-wrap text-slate-600 dark:text-slate-300 font-sans">
            {WEEKLY_EMAIL_PREVIEW.body}
          </pre>
        </div>
      </section>
    </div>
  )
}
