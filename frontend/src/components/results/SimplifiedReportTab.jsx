import { AlertCircle, Pill, TrendingUp } from 'lucide-react'

const RISK_COLORS = {
  low: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  moderate: 'text-amber-600 bg-amber-50 border-amber-200',
  high: 'text-rose-600 bg-rose-50 border-rose-200',
}

export default function SimplifiedReportTab({
  data,
  medicines = [],
  detectedConditions = [],
  recommendations = [],
  advanced,
}) {
  if (!data) {
    return (
      <p className="text-slate-500">
        Upload a medical report to see a simplified explanation here.
      </p>
    )
  }

  const riskLevel = (data.risk_level || data.riskLevel || 'low').toLowerCase()
  const allMedicines = medicines.length ? medicines : (data.medicines || [])
  const allConditions = detectedConditions.length
    ? detectedConditions
    : (data.detected_conditions || data.detectedConditions || [])
  const allRecs = recommendations.length ? recommendations : (data.recommendations || [])
  const labValues = advanced?.labValues || data.metrics || {}

  const sectionsWithContent = data.sections?.map((section) => {
    const foundItems = section.items?.filter(
      (item) => item.value && item.value !== 'Not found'
    ) || []
    const notFoundItems = section.items?.filter(
      (item) => !item.value || item.value === 'Not found'
    ) || []
    return { ...section, foundItems, notFoundItems }
  }) || []

  const hasSections = sectionsWithContent.some((s) => s.foundItems.length > 0 || s.notFoundItems.length > 0)

  return (
    <div className="print-only:block space-y-6" id="printable-report">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="flex-1 rounded-xl bg-medical-blue/5 p-4 text-slate-700 dark:text-slate-200 leading-relaxed">
          {data.summary || 'Report analyzed successfully. Review the sections below for details.'}
        </p>
        <span className={`rounded-xl border px-4 py-2 text-sm font-semibold uppercase ${RISK_COLORS[riskLevel] || RISK_COLORS.low}`}>
          {riskLevel} risk
        </span>
      </div>

      {allConditions.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            Key Findings
          </h3>
          <div className="flex flex-wrap gap-2">
            {allConditions.map((c) => (
              <span key={c} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-800 border border-amber-200">
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {allMedicines.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
            <Pill className="h-5 w-5 text-medical-teal" />
            Medications Mentioned
          </h3>
          <div className="flex flex-wrap gap-2">
            {allMedicines.map((m) => (
              <span key={typeof m === 'string' ? m : m.name} className="rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-medium text-medical-teal border border-teal-200">
                {typeof m === 'string' ? m : m.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {Object.keys(labValues).length > 0 && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <TrendingUp className="h-5 w-5 text-medical-blue" />
            Lab Values Extracted
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(labValues).map(([key, value]) => (
              value != null && (
                <div key={key} className="rounded-xl border border-slate-100 p-3 dark:border-slate-700">
                  <p className="text-xs uppercase tracking-wide text-slate-500">{key.replace(/_/g, ' ')}</p>
                  <p className="font-mono font-semibold text-slate-800 dark:text-white">{value}</p>
                </div>
              )
            ))}
          </div>
        </div>
      )}

      {hasSections ? (
        sectionsWithContent.map((section) => {
          const items = section.foundItems.length > 0 ? section.foundItems : section.notFoundItems
          if (!items.length) return null

          return (
            <div key={section.title}>
              <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <span aria-hidden>{section.emoji}</span>
                {section.title}
              </h3>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.term}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-100 p-4 dark:border-slate-700"
                  >
                    <div>
                      <span
                        className="font-semibold text-medical-blue underline decoration-dotted decoration-medical-teal/50 cursor-help"
                        title={item.plain}
                      >
                        {item.term}
                      </span>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.plain}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm">{item.value}</p>
                      {item.value !== 'Not found' && (
                        <span className={item.status === 'normal' ? 'badge-normal' : 'badge-abnormal'}>
                          {item.status === 'normal' ? 'Normal' : 'Needs attention'}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      ) : (
        <p className="text-slate-500 text-sm">
          Detailed lab sections were not extracted from this document. Check the Recommendations and Health Timeline tabs for AI-generated insights.
        </p>
      )}

      {allRecs.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-semibold">Quick Recommendations</h3>
          <ul className="space-y-2">
            {allRecs.slice(0, 5).map((rec, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                <span className="text-medical-teal font-bold">{i + 1}.</span>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
