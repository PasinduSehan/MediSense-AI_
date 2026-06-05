import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const defaultMetrics = {
  healthScore: 80,
  bmi: 24.2,
  systolic: 118,
  diastolic: 76,
  bloodSugar: 95,
  heartRate: 72,
  cholesterol: 190,
  ldl: 98,
}

export const useHealthStore = create(
  persist(
    (set, get) => ({
      stats: {
        reportsAnalyzed: 0,
        medsIdentified: 0,
        interactionsDetected: 0,
        uploadsThisWeek: 0,
      },
      metrics: defaultMetrics,
      reports: [],
      prescriptions: [],
      favorites: [],
      lastResults: null,
      medicalHistory: [],
      adherenceRate: 100,

      setReports: (reports) =>
        set((s) => ({
          reports: reports,
          stats: {
            ...s.stats,
            reportsAnalyzed: reports.length,
          },
        })),

      setPrescriptions: (prescriptions) =>
        set((s) => {
          let medsCount = 0
          let interactionsCount = 0
          prescriptions.forEach((rx) => {
            medsCount += rx.medicines?.length || 0
            interactionsCount += rx.interactions?.length || 0
          })
          return {
            prescriptions: prescriptions,
            stats: {
              ...s.stats,
              medsIdentified: medsCount,
              interactionsDetected: interactionsCount,
            },
          }
        }),

      setAdherenceRate: (rate) => set({ adherenceRate: rate }),

      setLastResults: (lastResults) => set({ lastResults }),
      mergeLastResults: (partial) =>
        set((s) => {
          const prev = s.lastResults || {
            simplified: null,
            prescription: null,
            interactions: [],
            advanced: null,
            recommendations: [],
            detectedConditions: [],
            medicines: [],
            chatContext: {},
          }
          const merged = { ...prev, ...partial }
          if (partial.interactions && prev.interactions?.length) {
            const seen = new Set()
            merged.interactions = [...prev.interactions, ...partial.interactions].filter((ix) => {
              const key = [
                (ix.medicine1 || ix.drug1 || '').toLowerCase(),
                (ix.medicine2 || ix.drug2 || '').toLowerCase(),
              ].sort().join('|')
              if (!key || key === '|' || seen.has(key)) return false
              seen.add(key)
              return true
            })
          }
          if (partial.detectedConditions && prev.detectedConditions?.length) {
            merged.detectedConditions = [...new Set([...prev.detectedConditions, ...partial.detectedConditions])]
          }
          if (partial.recommendations && prev.recommendations?.length) {
            merged.recommendations = [...new Set([...prev.recommendations, ...partial.recommendations])]
          }
          if (partial.medicines && prev.medicines?.length) {
            merged.medicines = [...new Set([...prev.medicines, ...partial.medicines])]
          }
          return { lastResults: merged }
        }),

      addReport: (report) =>
        set((s) => ({
          reports: [report, ...s.reports].slice(0, 100),
          stats: { ...s.stats, reportsAnalyzed: s.stats.reportsAnalyzed + 1 },
        })),

      addPrescription: (rx) =>
        set((s) => ({
          prescriptions: [rx, ...s.prescriptions].slice(0, 100),
          stats: {
            ...s.stats,
            medsIdentified: s.stats.medsIdentified + (rx.medicines?.length || 0),
            interactionsDetected: s.stats.interactionsDetected + (rx.interactions?.length || 0),
          },
        })),

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter((f) => f !== id)
            : [...s.favorites, id],
        })),

      updateMetrics: (partial) => set((s) => ({ metrics: { ...s.metrics, ...partial } })),
      setMetrics: (metrics) => set({ metrics }),
    }),
    { name: 'medisense-health' }
  )
)
