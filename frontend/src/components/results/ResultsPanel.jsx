import { useEffect, useState } from 'react'
import SimplifiedReportTab from './SimplifiedReportTab'
import PrescriptionTab from './PrescriptionTab'
import InteractionsTab from './InteractionsTab'
import HealthTimelineTab from './HealthTimelineTab'
import RecommendationsTab from './RecommendationsTab'
import GuidanceChat from './GuidanceChat'
import SharePrintBar from './SharePrintBar'

const RISK_STYLES = {
  low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  moderate: 'bg-amber-100 text-amber-800 border-amber-200',
  high: 'bg-rose-100 text-rose-800 border-rose-200',
}

export default function ResultsPanel({ results, resultsRef }) {
  const [activeTab, setActiveTab] = useState('report')

  useEffect(() => {
    if (!results) return
    if (results.prescription && !results.simplified) {
      setActiveTab('prescription')
    } else if (results.simplified && !results.prescription) {
      setActiveTab('report')
    }
  }, [results])

  if (!results) return null

  const tabs = [
    { id: 'report', label: 'Simplified Report', show: !!results.simplified },
    { id: 'prescription', label: 'Prescription Details', show: !!results.prescription },
    {
      id: 'recommendations',
      label: 'Recommendations',
      show: !!(results.recommendations?.length || results.advanced?.recommendations || results.detectedConditions?.length),
      badge: results.recommendations?.length || 0,
    },
    {
      id: 'interactions',
      label: 'Drug Interactions',
      show: true,
      badge: results.interactions?.length || 0,
    },
    { id: 'timeline', label: 'Health Timeline', show: true },
    { id: 'guidance', label: 'AI Guidance', show: true },
  ].filter((t) => t.show)

  const riskLevel = (results.riskLevel || results.simplified?.risk_level || 'low').toLowerCase()

  return (
    <section
      ref={resultsRef}
      className="mx-4 mt-10 scroll-mt-24 md:mx-6 animate-fade-in"
      aria-label="Analysis results"
    >
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Your Results</h2>
          {results.name && (
            <p className="text-sm text-slate-500 mt-1">{results.name}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {results.simplified && (
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${RISK_STYLES[riskLevel] || RISK_STYLES.low}`}>
              Risk: {riskLevel}
            </span>
          )}
          {results.prescription?.safetyScore != null && (
            <span className="rounded-full border border-medical-teal/30 bg-teal-50 px-3 py-1 text-xs font-semibold text-medical-teal">
              Safety: {results.prescription.safetyScore}/100
            </span>
          )}
          <SharePrintBar results={results} />
        </div>
      </div>

      <div className="glass-panel overflow-hidden">
        <div
          className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-700"
          role="tablist"
          aria-label="Result categories"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-touch whitespace-nowrap px-4 py-3 text-sm transition md:px-6 md:text-base flex items-center gap-2 ${
                activeTab === tab.id ? 'tab-active' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
              {tab.badge > 0 && (
                <span className="rounded-full bg-medical-blue/10 px-2 py-0.5 text-xs font-bold text-medical-blue">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-4 md:p-6">
          {activeTab === 'report' && (
            <div id="panel-report" role="tabpanel" aria-labelledby="tab-report">
              <SimplifiedReportTab
                data={results.simplified}
                medicines={results.medicines}
                detectedConditions={results.detectedConditions}
                recommendations={results.recommendations}
                advanced={results.advanced}
              />
            </div>
          )}
          {activeTab === 'prescription' && (
            <div id="panel-prescription" role="tabpanel" aria-labelledby="tab-prescription">
              <PrescriptionTab data={results.prescription} />
            </div>
          )}
          {activeTab === 'recommendations' && (
            <div id="panel-recommendations" role="tabpanel" aria-labelledby="tab-recommendations">
              <RecommendationsTab
                recommendations={results.recommendations}
                advanced={results.advanced}
                detectedConditions={results.detectedConditions}
                medicines={results.medicines || results.simplified?.medicines}
              />
            </div>
          )}
          {activeTab === 'interactions' && (
            <div id="panel-interactions" role="tabpanel" aria-labelledby="tab-interactions">
              <InteractionsTab
                interactions={results.interactions}
                medicines={results.medicines || results.simplified?.medicines || results.prescription?.medicines}
              />
            </div>
          )}
          {activeTab === 'timeline' && (
            <div id="panel-timeline" role="tabpanel" aria-labelledby="tab-timeline">
              <HealthTimelineTab
                timeline={results.advanced?.timeline}
                labValues={results.advanced?.labValues}
                conditions={results.detectedConditions}
              />
            </div>
          )}
          {activeTab === 'guidance' && (
            <div id="panel-guidance" role="tabpanel" aria-labelledby="tab-guidance">
              <GuidanceChat context={results.chatContext} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
