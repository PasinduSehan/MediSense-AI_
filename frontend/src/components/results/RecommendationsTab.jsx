import { AlertTriangle, Apple, Dumbbell, Heart, Stethoscope, Zap } from 'lucide-react'

const CATEGORY_ICONS = {
  immediate: Zap,
  diet: Apple,
  exercise: Dumbbell,
  lifestyle: Heart,
  emergency: AlertTriangle,
  followUp: Stethoscope,
}

export default function RecommendationsTab({ recommendations = [], advanced, detectedConditions = [], medicines = [] }) {
  const structured = advanced?.recommendations
  const hasStructured = structured && typeof structured === 'object' && !Array.isArray(structured)

  if (!recommendations.length && !hasStructured && !detectedConditions.length && !medicines.length) {
    return (
      <p className="text-slate-500">
        Upload a medical report or prescription to receive personalized health recommendations.
      </p>
    )
  }

  return (
    <div className="space-y-6">
      {detectedConditions.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-semibold text-slate-800 dark:text-white">Detected Conditions</h3>
          <div className="flex flex-wrap gap-2">
            {detectedConditions.map((condition) => (
              <span
                key={condition}
                className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800"
              >
                {condition}
              </span>
            ))}
          </div>
        </div>
      )}

      {medicines.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-semibold text-slate-800 dark:text-white">Medications Identified</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {medicines.map((med) => (
              <div
                key={typeof med === 'string' ? med : med.name}
                className="rounded-xl border border-medical-teal/20 bg-teal-50/50 px-4 py-3 dark:bg-slate-800 dark:border-slate-700"
              >
                <p className="font-semibold text-medical-teal">
                  {typeof med === 'string' ? med : med.name}
                </p>
                {typeof med !== 'string' && med.dosage && (
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {med.dosage} · {med.frequency || 'As directed'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {hasStructured ? (
        <div className="space-y-4">
          {Object.entries(structured).map(([key, items]) => {
            if (!Array.isArray(items) || items.length === 0) return null
            const Icon = CATEGORY_ICONS[key] || Heart
            const title = key
              .replace(/([A-Z])/g, ' $1')
              .replace(/^./, (s) => s.toUpperCase())
              .trim()

            return (
              <div key={key} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                <h4 className="mb-3 flex items-center gap-2 font-semibold text-slate-800 dark:text-white">
                  <Icon className="h-5 w-5 text-medical-blue" />
                  {title}
                </h4>
                <ul className="space-y-2">
                  {items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <span className="text-medical-teal mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          {structured.duration && (
            <p className="text-sm text-slate-500">
              <strong>Treatment duration:</strong> {structured.duration}
            </p>
          )}
        </div>
      ) : (
        <div>
          <h3 className="mb-3 text-lg font-semibold text-slate-800 dark:text-white">AI Recommendations</h3>
          <ul className="space-y-3">
            {recommendations.map((rec, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/50"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-medical-blue/10 text-xs font-bold text-medical-blue">
                  {i + 1}
                </span>
                <span className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
