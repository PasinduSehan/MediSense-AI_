import { AlertTriangle, FileCheck, Pill, ShieldCheck } from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'

const cards = [
  { key: 'reportsAnalyzed', label: 'Reports Analyzed', icon: FileCheck, color: 'text-medical-blue' },
  { key: 'medsIdentified', label: 'Meds Identified', icon: Pill, color: 'text-medical-teal' },
  { key: 'interactionsDetected', label: 'Interactions Detected', icon: AlertTriangle, color: 'text-medical-amber' },
  { key: 'safetyScore', label: 'Safety Score', icon: ShieldCheck, color: 'text-medical-mint', suffix: '/100' },
]

export default function StatsGrid() {
  const { stats } = useAppState()

  return (
    <section className="mx-4 mt-8 md:mx-6" aria-label="Dashboard statistics">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ key, label, icon: Icon, color, suffix }, i) => (
          <article
            key={key}
            className="glass-card-hover p-5 animate-fade-in"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <Icon className={`mb-2 h-7 w-7 ${color}`} aria-hidden />
            <p className="text-2xl font-bold text-slate-800 dark:text-white">
              {stats[key]}
              {suffix || ''}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{label}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
