import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { ClipboardList, FileText } from 'lucide-react'
import HeroSection from '../components/home/HeroSection'
import StatsGrid from '../components/home/StatsGrid'
import UploadZone from '../components/upload/UploadZone'
import LoadingSkeleton from '../components/home/LoadingSkeleton'
import ResultsPanel from '../components/results/ResultsPanel'
import { useAppState } from '../context/AppStateContext'
import {
  scanUpload,
  simplifyReport,
  parsePrescription,
  checkInteractions,
} from '../services/api'

export default function Home() {
  const [loadingReport, setLoadingReport] = useState(false)
  const [loadingRx, setLoadingRx] = useState(false)
  const [showSkeleton, setShowSkeleton] = useState(false)
  const resultsRef = useRef(null)
  const { lastResults, setLastResults, addReport, addPrescription } = useAppState()

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const mergeResults = (partial) => {
    setLastResults((prev) => {
      const base = prev || {
        simplified: null,
        prescription: null,
        interactions: [],
        chatContext: {},
      }
      return { ...base, ...partial }
    })
  }

  const handleReportUpload = async (file) => {
    setLoadingReport(true)
    setShowSkeleton(true)
    try {
      const scan = await scanUpload(file)
      const simplified = await simplifyReport(scan.text)
      const interactions = await checkInteractions(simplified.simplified?.medicines || [])
      mergeResults({
        simplified: simplified.simplified,
        interactions: interactions.interactions,
        chatContext: { hasReport: true, hasRx: false },
      })
      addReport({
        id: Date.now(),
        original: simplified.original,
        simplified: simplified.simplified?.summary,
        createdAt: new Date().toISOString(),
      })
      scrollToResults()
      toast.success('Report analyzed successfully')
    } catch (e) {
      toast.error(e.message || 'Failed to analyze report')
    } finally {
      setLoadingReport(false)
      setShowSkeleton(false)
    }
  }

  const handlePrescriptionUpload = async (file) => {
    setLoadingRx(true)
    setShowSkeleton(true)
    try {
      const scan = await scanUpload(file)
      const parsed = await parsePrescription(scan.text)
      if (parsed.interactions?.some((i) => i.severity === 'Severe')) {
        toast.error('Severe drug interaction detected!', { duration: 8000 })
      } else if (parsed.interactions?.length) {
        toast('Drug interaction warning', { icon: '⚠️' })
      }
      mergeResults({
        prescription: parsed,
        interactions: parsed.interactions,
        chatContext: { hasReport: !!lastResults?.simplified, hasRx: true },
      })
      addPrescription({
        id: Date.now(),
        medicines: parsed.medicines,
        safetyScore: parsed.safetyScore,
        createdAt: new Date().toISOString(),
      })
      scrollToResults()
      toast.success('Prescription parsed successfully')
    } catch (e) {
      toast.error(e.message || 'Failed to parse prescription')
    } finally {
      setLoadingRx(false)
      setShowSkeleton(false)
    }
  }

  return (
    <>
      <HeroSection />
      <StatsGrid />

      <section className="mx-4 mt-8 md:mx-6" aria-label="Upload documents">
        <h2 className="mb-4 text-xl font-bold text-slate-800 dark:text-white">Upload & Analyze</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <UploadZone
            title="Upload Medical Report"
            description="Lab results, CBC, lipid panel, imaging summaries"
            icon={FileText}
            accent="blue"
            onProcess={handleReportUpload}
            processing={loadingReport}
          />
          <UploadZone
            title="Upload Prescription"
            description="Medication list from your doctor or pharmacy"
            icon={ClipboardList}
            accent="teal"
            onProcess={handlePrescriptionUpload}
            processing={loadingRx}
          />
        </div>
      </section>

      {showSkeleton && <LoadingSkeleton />}
      <ResultsPanel results={lastResults} resultsRef={resultsRef} />
    </>
  )
}
