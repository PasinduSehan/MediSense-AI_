import { useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { ClipboardList, FileText, Sparkles } from 'lucide-react'
import UploadZone from '../components/upload/UploadZone'
import LoadingSkeleton from '../components/home/LoadingSkeleton'
import ResultsPanel from '../components/results/ResultsPanel'
import MetricCard from '../components/ui/MetricCard'
import { useHealthStore } from '../store/healthStore'
import {
  scanUpload, 
  simplifyReport,
  advancedAnalysis,
  parsePrescription, 
  checkInteractions,
  getReportsList, 
  getPrescriptionsList, 
  getHealthAnalytics 
} from '../services/api'
import { buildResultsPayload, collectMedicineNames, normalizeInteractions } from '../utils/normalizeResults'
import { Activity, AlertTriangle, FileCheck, Pill } from 'lucide-react'

export default function Dashboard() {
  const [loadingReport, setLoadingReport] = useState(false)
  const [loadingRx, setLoadingRx] = useState(false)
  const [showSkeleton, setShowSkeleton] = useState(false)
  const resultsRef = useRef(null)
  
  const { 
    lastResults, 
    mergeLastResults, 
    addReport, 
    addPrescription, 
    stats, 
    metrics,
    setReports,
    setPrescriptions,
    setMetrics,
    setAdherenceRate,
    adherenceRate
  } = useHealthStore()

  // Fetch real data on mount
  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [reportsData, rxData, analyticsData] = await Promise.all([
          getReportsList(),
          getPrescriptionsList(),
          getHealthAnalytics()
        ])
        
        setReports(reportsData)
        setPrescriptions(rxData)
        setMetrics(analyticsData.metrics)
        setAdherenceRate(analyticsData.medicineAdherence)
        
        // Also update healthScore
        useHealthStore.setState((s) => ({
          metrics: {
            ...s.metrics,
            healthScore: analyticsData.currentHealthScore || s.metrics.healthScore
          }
        }))
      } catch (err) {
        console.error("Dashboard loading failed:", err)
      }
    }
    loadDashboardData()
  }, [])

  const scrollToResults = () => {
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  const handleReportUpload = async (file) => {
    if (!file) {
      toast.error('No file selected')
      return
    }

    setLoadingReport(true)
    setShowSkeleton(true)
    try {
      // Step 1: Upload and scan file
      console.log('Scanning file:', file.name)
      const scan = await scanUpload(file)
      
      if (!scan.text || !scan.text.trim()) {
        toast.error('Could not extract text from file. Please try a clearer image or PDF.')
        return
      }

      console.log('File scanned successfully, text length:', scan.text.length)
      
      // Step 2: Simplify report
      console.log('Simplifying report...')
      const result = await simplifyReport(scan.text, file.name)
      
      if (!result.simplified) {
        toast.error('Failed to analyze report. Please try again.')
        return
      }

      console.log('Report simplified:', result)
      
      // Step 3: Get advanced analysis
      console.log('Getting advanced analysis...')
      let advancedData = null
      try {
        const advanced = await advancedAnalysis(scan.text, file.name)
        advancedData = advanced.analysis
        console.log('Advanced analysis completed:', advancedData)
      } catch (advErr) {
        console.warn('Advanced analysis failed:', advErr)
        toast('Basic report analysis complete. Advanced timeline may be limited.', { icon: 'ℹ️' })
      }

      // Step 4: Check interactions from all medicine sources
      const medicineNames = collectMedicineNames([
        result.simplified?.medicines,
        advancedData?.medications,
        lastResults?.prescription?.medicines,
      ])
      let interactionList = []
      if (medicineNames.length > 0) {
        const interactions = await checkInteractions(medicineNames)
        interactionList = interactions.interactions || []
      }
      if (advancedData?.interactions?.length) {
        interactionList = normalizeInteractions([...interactionList, ...advancedData.interactions])
      }

      // Step 5: Update state with comprehensive results
      const resultsData = buildResultsPayload({
        simplified: result.simplified,
        advanced: advancedData,
        interactions: interactionList,
        name: result.name,
        createdAt: result.createdAt,
        riskLevel: result.riskLevel,
        existing: lastResults,
      })

      console.log('Merging results:', resultsData)
      mergeLastResults(resultsData)
      
      addReport({
        id: result.id,
        name: result.name,
        simplified: result.simplified?.summary || 'Report analyzed',
        riskLevel: result.riskLevel,
        createdAt: result.createdAt,
      })
      
      // Step 6: Refresh analytics
      try {
        const analytics = await getHealthAnalytics()
        setMetrics(analytics.metrics)
        useHealthStore.setState((s) => ({
          metrics: { ...s.metrics, healthScore: analytics.currentHealthScore }
        }))
      } catch (analyticsErr) {
        console.warn('Failed to refresh analytics:', analyticsErr)
      }
      
      scrollToResults()
      toast.success('✅ Medical report analyzed and saved successfully')
    } catch (e) {
      console.error('Report upload error:', e)
      const errorMsg = e.response?.data?.detail || e.message || 'Analysis failed'
      toast.error(errorMsg)
    } finally {
      setLoadingReport(false)
      setShowSkeleton(false)
    }
  }

  const handlePrescriptionUpload = async (file) => {
    if (!file) {
      toast.error('No file selected')
      return
    }

    setLoadingRx(true)
    setShowSkeleton(true)
    try {
      // Step 1: Scan file
      console.log('Scanning prescription:', file.name)
      const scan = await scanUpload(file)
      
      if (!scan.text || !scan.text.trim()) {
        toast.error('Could not extract text from file. Please try a clearer image or PDF.')
        return
      }

      console.log('Prescription scanned, text length:', scan.text.length)
      
      // Step 2: Parse prescription
      console.log('Parsing prescription...')
      const parsed = await parsePrescription(scan.text, file.name)
      
      if (!parsed.medicines?.length) {
        toast.error('Failed to parse prescription. Please try again.')
        return
      }

      console.log('Prescription parsed:', parsed)

      // Step 3: Advanced analysis for timeline & recommendations
      let advancedData = null
      try {
        const advanced = await advancedAnalysis(scan.text, file.name)
        advancedData = advanced.analysis
        console.log('Prescription advanced analysis:', advancedData)
      } catch (advErr) {
        console.warn('Advanced analysis failed for prescription:', advErr)
        toast('Prescription parsed. Advanced timeline may be limited.', { icon: 'ℹ️' })
      }

      const medicineNames = collectMedicineNames([parsed.medicines, advancedData?.medications])
      let interactionList = normalizeInteractions(parsed.interactions || [])
      if (medicineNames.length > 1) {
        try {
          const extra = await checkInteractions(medicineNames)
          interactionList = normalizeInteractions([...interactionList, ...(extra.interactions || [])])
        } catch (ixErr) {
          console.warn('Interaction check failed:', ixErr)
        }
      }
      if (advancedData?.interactions?.length) {
        interactionList = normalizeInteractions([...interactionList, ...advancedData.interactions])
      }

      if (interactionList.some((i) => i.severity === 'Severe')) {
        toast.error('⚠️ Severe drug interaction detected!', { duration: 8000 })
      } else if (interactionList.length) {
        toast('⚠️ Interaction warning flagged', { icon: '⚠️' })
      }

      // Step 4: Update state with comprehensive results
      const resultsData = buildResultsPayload({
        prescription: parsed,
        advanced: advancedData,
        interactions: interactionList,
        name: parsed.name,
        createdAt: parsed.createdAt,
        existing: lastResults,
      })

      console.log('Merging prescription results:', resultsData)
      mergeLastResults(resultsData)
      
      addPrescription({
        id: parsed.id,
        name: parsed.name,
        medicines: parsed.medicines,
        safetyScore: parsed.safetyScore,
        createdAt: parsed.createdAt,
      })
      
      // Step 4: Refresh analytics
      try {
        const analytics = await getHealthAnalytics()
        setMetrics(analytics.metrics)
        setAdherenceRate(analytics.medicineAdherence)
        useHealthStore.setState((s) => ({
          metrics: { ...s.metrics, healthScore: analytics.currentHealthScore }
        }))
      } catch (analyticsErr) {
        console.warn('Failed to refresh analytics:', analyticsErr)
      }

      scrollToResults()
      toast.success('✅ Prescription parsed and saved successfully')
    } catch (e) {
      console.error('Prescription upload error:', e)
      const errorMsg = e.response?.data?.detail || e.message || 'Prescription parsing failed'
      toast.error(errorMsg)
    } finally {
      setLoadingRx(false)
      setShowSkeleton(false)
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight">Health Dashboard</h1>
        <p className="text-slate-500 mt-1">Upload reports & prescriptions · AI-powered insights</p>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Reports" value={stats.reportsAnalyzed} icon={FileCheck} delay={0} />
        <MetricCard title="Medicines" value={stats.medsIdentified} icon={Pill} color="from-cyan-500 to-emerald-500" delay={0.05} />
        <MetricCard title="Interactions" value={stats.interactionsDetected} icon={AlertTriangle} color="from-amber-500 to-orange-500" delay={0.1} />
        <MetricCard title="Health Score" value={`${useHealthStore((s) => s.metrics.healthScore)}`} subtitle="/ 100" icon={Activity} trend="Based on latest labs" delay={0.15} />
      </div>

      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="premium-gradient rounded-3xl p-8 text-white shadow-premium"
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-6 w-6" />
          <span className="text-sm font-medium uppercase tracking-wider opacity-90">AI Health Assessment</span>
        </div>
        <p className="text-xl font-medium max-w-2xl">
          Your wellness score is {useHealthStore((s) => s.metrics.healthScore)}/100. Adherence is {adherenceRate}%. Upload a lab report below to receive personalized fitness and diet guidelines.
        </p>
      </motion.section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Upload & Analyze</h2>
        <div className="grid lg:grid-cols-2 gap-6">
          <UploadZone title="Medical Report" description="CBC, lipids, imaging summaries" icon={FileText} accent="blue" onProcess={handleReportUpload} processing={loadingReport} />
          <UploadZone title="Prescription" description="Medication lists & pharmacy labels" icon={ClipboardList} accent="teal" onProcess={handlePrescriptionUpload} processing={loadingRx} />
        </div>
      </section>

      {showSkeleton && <LoadingSkeleton />}
      <ResultsPanel results={lastResults} resultsRef={resultsRef} />
    </div>
  )
}
