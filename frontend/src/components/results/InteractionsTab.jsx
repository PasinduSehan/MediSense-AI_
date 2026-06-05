import { AlertOctagon, Pill } from 'lucide-react'

const severityStyles = {
  Mild: 'bg-slate-100 text-slate-700 border-slate-300',
  Moderate: 'bg-amber-50 text-amber-800 border-amber-300',
  Severe: 'bg-rose-50 text-rose-800 border-rose-400',
}

export default function InteractionsTab({ interactions = [], medicines = [] }) {
  const medList = medicines.map((m) => (typeof m === 'string' ? m : m.name)).filter(Boolean)

  if (!interactions.length) {
    return (
      <div className="space-y-4">
        {medList.length > 0 && (
          <div>
            <h4 className="mb-2 flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
              <Pill className="h-4 w-4 text-medical-teal" />
              Medications checked ({medList.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {medList.map((name) => (
                <span key={name} className="rounded-lg bg-teal-50 px-3 py-1 text-sm text-medical-teal border border-teal-200">
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}
        <p className="text-slate-500">
          {medList.length > 1
            ? 'No significant drug-to-drug interactions detected for these medications.'
            : medList.length === 1
              ? 'Only one medication detected — interaction checks require at least two drugs.'
              : 'No medications found to check for interactions. Upload a prescription or report with medication names.'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {medList.length > 0 && (
        <p className="text-sm text-slate-500">
          Checked {medList.length} medication{medList.length !== 1 ? 's' : ''}: {medList.join(', ')}
        </p>
      )}
      <ul className="space-y-4">
        {interactions.map((ix, idx) => {
          const med1 = ix.medicine1 || ix.drug1 || 'Drug A'
          const med2 = ix.medicine2 || ix.drug2 || 'Drug B'
          return (
            <li
              key={`${med1}-${med2}-${idx}`}
              className={`rounded-2xl border-2 p-5 ${severityStyles[ix.severity] || severityStyles.Mild} dark:bg-opacity-20`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold">
                  {med1} + {med2}
                </h4>
                <span className="rounded-full px-3 py-1 text-sm font-semibold uppercase">
                  {ix.severity || 'Mild'}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed">{ix.mechanism || ix.recommendation || 'Potential interaction detected.'}</p>
              {ix.alternatives?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Suggestions</p>
                  <ul className="mt-1 list-disc pl-5 text-sm">
                    {ix.alternatives.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(ix.emergency || ix.severity === 'Severe') && (
                <p className="mt-4 flex items-center gap-2 font-semibold text-rose-700">
                  <AlertOctagon className="h-5 w-5" />
                  Emergency: contact your doctor or seek urgent care if symptoms occur.
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
