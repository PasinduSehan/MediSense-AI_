import { Calendar, AlertCircle, CheckCircle, TrendingUp } from 'lucide-react'

const DEFAULT_TIMELINE = {
  day_1: {
    title: 'Day 1 - Starting Treatment',
    changes: ['Medications begin absorbing into your system', 'Initial therapeutic response may begin'],
    sideEffects: ['Mild nausea or stomach upset are common when starting new medications'],
    monitoring: ['Take medications exactly as prescribed', 'Note any new symptoms in a health journal'],
  },
  day_3: {
    title: 'Day 3 - Early Adjustment',
    changes: ['Body begins adjusting to medication levels', 'Some symptoms may start improving'],
    sideEffects: ['Temporary side effects may peak before subsiding'],
    monitoring: ['Report persistent side effects to your doctor', 'Stay hydrated and maintain regular meals'],
  },
  day_7: {
    title: 'Week 1 - Body Adapting',
    changes: ['Therapeutic drug levels building in bloodstream', 'Early benefits may become noticeable'],
    sideEffects: ['Most initial side effects should be diminishing'],
    monitoring: ['Track blood pressure, blood sugar, or other relevant vitals', 'Do not skip doses'],
  },
  day_30: {
    title: 'Month 1 - Full Therapeutic Effect',
    changes: ['Medications reaching full therapeutic effect', 'Lab values may show improvement on follow-up tests'],
    sideEffects: ['Long-term side effects should be monitored'],
    monitoring: ['Schedule follow-up appointment with your doctor', 'Repeat lab work as recommended'],
  },
}

export default function HealthTimelineTab({ timeline, labValues, conditions = [] }) {
  const activeTimeline = timeline && Object.keys(timeline).length > 0 ? timeline : DEFAULT_TIMELINE

  const timelineItems = [
    { key: 'day_1', label: 'Day 1', icon: '📍' },
    { key: 'day_3', label: 'Day 3', icon: '📌' },
    { key: 'day_7', label: 'Week 1', icon: '📋' },
    { key: 'day_30', label: 'Month 1', icon: '🎯' },
  ]

  const hasAnyData = timelineItems.some((item) => activeTimeline[item.key])

  if (!hasAnyData) {
    return (
      <p className="text-slate-500">
        No health timeline data available. Upload a medical report or prescription for personalized predictions.
      </p>
    )
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-gradient-to-r from-medical-blue/10 to-medical-teal/10 p-4 border border-medical-blue/20">
        <div className="flex items-start gap-3">
          <TrendingUp className="h-5 w-5 text-medical-blue flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-white">Health Timeline & Predictions</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {timeline
                ? 'Personalized timeline based on your medications and health profile.'
                : 'General timeline based on typical medication responses. Upload detailed reports for personalized predictions.'}
            </p>
            {conditions.length > 0 && (
              <p className="text-xs text-slate-500 mt-2">
                Conditions: {conditions.join(', ')}
              </p>
            )}
          </div>
        </div>
      </div>

      {labValues && Object.keys(labValues).length > 0 && (
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(labValues).slice(0, 6).map(([key, value]) => (
            value != null && (
              <div key={key} className="rounded-lg border border-slate-200 p-3 text-center dark:border-slate-700">
                <p className="text-xs text-slate-500 uppercase">{key.replace(/_/g, ' ')}</p>
                <p className="font-mono font-bold text-medical-blue">{value}</p>
              </div>
            )
          ))}
        </div>
      )}

      <div className="space-y-4">
        {timelineItems.map((item, idx) => {
          const data = activeTimeline[item.key]
          if (!data) return null

          return (
            <div key={item.key} className="relative">
              {idx !== timelineItems.length - 1 && (
                <div className="absolute left-6 top-16 h-12 w-1 bg-gradient-to-b from-medical-blue to-medical-teal opacity-20" />
              )}

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800">
                <div className="flex items-start gap-3 mb-3">
                  <div className="text-2xl">{item.icon}</div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-800 dark:text-white">
                      {data.title || item.label}
                    </h4>
                  </div>
                </div>

                {data.changes?.length > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <h5 className="text-sm font-medium text-slate-700 dark:text-slate-200">Expected Changes</h5>
                    </div>
                    <ul className="space-y-2 ml-6">
                      {data.changes.map((change, i) => (
                        <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                          <span className="text-emerald-600 dark:text-emerald-400 mt-1">✓</span>
                          <span>{change}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {data.sideEffects?.length > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <h5 className="text-sm font-medium text-slate-700 dark:text-slate-200">Possible Side Effects</h5>
                    </div>
                    <ul className="space-y-2 ml-6">
                      {data.sideEffects.map((effect, i) => (
                        <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                          <span className="text-amber-600 dark:text-amber-400 mt-1">⚠</span>
                          <span>{effect}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {data.monitoring?.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-medical-blue dark:text-medical-teal" />
                      <h5 className="text-sm font-medium text-slate-700 dark:text-slate-200">What to Monitor</h5>
                    </div>
                    <ul className="space-y-2 ml-6">
                      {data.monitoring.map((monitor, i) => (
                        <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                          <span className="text-medical-blue dark:text-medical-teal mt-1">→</span>
                          <span>{monitor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl bg-blue-50 dark:bg-blue-950/30 p-4 border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-900 dark:text-blue-100">
          <strong>Tip:</strong> This timeline is based on typical medication responses. Your actual experience may vary.
          Always follow your doctor&apos;s instructions and report any concerning symptoms immediately.
        </p>
      </div>
    </div>
  )
}
