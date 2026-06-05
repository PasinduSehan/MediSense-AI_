import { createContext, useContext, useEffect, useState } from 'react'
import { DEFAULT_STATS } from '../data/mockData'

const AppStateContext = createContext(null)

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function AppStateProvider({ children }) {
  const [stats, setStats] = useState(() => loadJson('medisense_stats', DEFAULT_STATS))
  const [reports, setReports] = useState(() => loadJson('medisense_reports', []))
  const [prescriptions, setPrescriptions] = useState(() => loadJson('medisense_prescriptions', []))
  const [lastResults, setLastResults] = useState(() => loadJson('medisense_last_results', null))
  const [demoMode] = useState(true)

  useEffect(() => {
    localStorage.setItem('medisense_stats', JSON.stringify(stats))
  }, [stats])

  useEffect(() => {
    localStorage.setItem('medisense_reports', JSON.stringify(reports))
  }, [reports])

  useEffect(() => {
    localStorage.setItem('medisense_prescriptions', JSON.stringify(prescriptions))
  }, [prescriptions])

  useEffect(() => {
    if (lastResults) localStorage.setItem('medisense_last_results', JSON.stringify(lastResults))
  }, [lastResults])

  const addReport = (report) => {
    setReports((prev) => [report, ...prev].slice(0, 50))
    setStats((s) => ({
      ...s,
      reportsAnalyzed: s.reportsAnalyzed + 1,
    }))
  }

  const addPrescription = (rx) => {
    setPrescriptions((prev) => [rx, ...prev].slice(0, 50))
    setStats((s) => ({
      ...s,
      medsIdentified: s.medsIdentified + (rx.medicines?.length || 0),
      interactionsDetected: s.interactionsDetected + (rx.interactions?.length || 0),
      safetyScore: rx.safetyScore ?? s.safetyScore,
    }))
  }

  return (
    <AppStateContext.Provider
      value={{
        stats,
        setStats,
        reports,
        prescriptions,
        lastResults,
        setLastResults,
        addReport,
        addPrescription,
        demoMode,
      }}
    >
      {children}
    </AppStateContext.Provider>
  )
}

export function useAppState() {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider')
  return ctx
}
