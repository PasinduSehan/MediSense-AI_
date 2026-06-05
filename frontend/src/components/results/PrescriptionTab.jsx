import { AlertCircle, Clock, Shield } from 'lucide-react'

export default function PrescriptionTab({ data }) {
  if (!data?.medicines?.length) {
    return <p className="text-slate-500">Upload a prescription to see medicine cards and schedule.</p>
  }

  return (
    <div className="space-y-8">
      {data.safetyScore != null && (
        <div className="flex items-center gap-3 rounded-xl border border-medical-teal/20 bg-teal-50/50 p-4 dark:bg-slate-800">
          <Shield className="h-6 w-6 text-medical-teal" />
          <div>
            <p className="font-semibold text-slate-800 dark:text-white">Safety Score: {data.safetyScore}/100</p>
            <p className="text-sm text-slate-500">
              {data.interactions?.length
                ? `${data.interactions.length} interaction(s) detected — review the Drug Interactions tab`
                : 'No significant interactions detected'}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {data.medicines.map((med) => (
          <article
            key={med.name}
            className="rounded-2xl border border-medical-teal/20 bg-gradient-to-br from-white to-teal-50/50 p-5 dark:from-slate-800 dark:to-slate-800"
          >
            <h4 className="text-lg font-bold text-medical-teal">{med.name}</h4>
            {med.brandName && (
              <p className="text-xs text-slate-500">Brand: {med.brandName}</p>
            )}
            {med.usageExplanation && (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{med.usageExplanation}</p>
            )}
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Dosage</dt>
                <dd className="font-medium">{med.dosage}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Frequency</dt>
                <dd className="font-medium">{med.frequency}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Duration</dt>
                <dd className="font-medium">{med.duration}</dd>
              </div>
            </dl>
            {med.sideEffects?.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Side Effects</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{med.sideEffects.join(', ')}</p>
              </div>
            )}
            {med.warnings?.length > 0 && (
              <ul className="mt-3 space-y-1">
                {med.warnings.map((w) => (
                  <li
                    key={w}
                    className="flex items-start gap-2 text-sm text-medical-amber"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    {w}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-xs dark:bg-slate-700">
              <strong>Missed dose:</strong> {med.missedDose}
            </p>
          </article>
        ))}
      </div>

      {data.schedule?.length > 0 && (
        <div>
          <h4 className="mb-4 flex items-center gap-2 font-semibold">
            <Clock className="h-5 w-5 text-medical-blue" />
            Medication timeline (today)
          </h4>
          <div className="relative border-l-2 border-medical-teal/40 pl-6 space-y-6">
            {data.schedule.map((slot) =>
              slot.slots.map((time) => (
                <div key={`${slot.name}-${time}`} className="relative">
                  <span className="absolute -left-[29px] top-1 h-3 w-3 rounded-full bg-medical-teal" />
                  <time className="text-sm font-mono text-medical-blue">{time}</time>
                  <p className="font-medium">{slot.name}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
