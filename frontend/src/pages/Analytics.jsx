import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { getHealthAnalytics } from '../services/api'
import { UploadTrendChart, HealthScoreChart } from '../components/charts/HealthCharts'
import { useHealthStore } from '../store/healthStore'
import MetricCard from '../components/ui/MetricCard'
import { Heart, Droplets, Scale, Activity } from 'lucide-react'

export default function Analytics() {
  const defaultMetrics = useHealthStore((s) => s.metrics)
  const { data, isLoading } = useQuery({ queryKey: ['health-analytics'], queryFn: getHealthAnalytics })
  const metrics = data?.metrics ?? defaultMetrics
  const uploads = data?.weeklyUploads ?? []
  const totalUploads = uploads.reduce((sum, value) => sum + (value || 0), 0)
  const bpValue = metrics?.systolic && metrics?.diastolic ? `${metrics.systolic}/${metrics.diastolic}` : 'N/A'
  const sugarValue = metrics?.bloodSugar ? `${metrics.bloodSugar} mg/dL` : 'N/A'
  const heartRateValue = metrics?.heartRate ? `${metrics.heartRate} bpm` : 'N/A'
  const bmiValue = metrics?.bmi ? metrics.bmi : 'N/A'

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold">Health Analytics</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="BMI" value={bmiValue} subtitle={metrics?.bmi ? 'From the latest report' : 'No BMI data available'} icon={Scale} />
        <MetricCard title="Blood Pressure" value={bpValue} subtitle="Latest reported reading" icon={Activity} color="from-rose-500 to-pink-500" />
        <MetricCard title="Blood Sugar" value={sugarValue} subtitle="Fasting estimate" icon={Droplets} color="from-purple-500 to-indigo-500" />
        <MetricCard title="Heart Rate" value={heartRateValue} subtitle="Resting rate if available" icon={Heart} color="from-red-500 to-rose-500" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel p-6">
          <h2 className="font-semibold mb-4">Weekly uploads</h2>
          {isLoading ? (
            <div className="skeleton-shimmer h-[220px]" />
          ) : (
            <>
              <UploadTrendChart data={uploads} labels={data?.weeklyUploadLabels || []} />
              <p className="mt-4 text-sm text-slate-500">Total uploads this week: {totalUploads}</p>
            </>
          )}
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="glass-panel p-6">
          <h2 className="font-semibold mb-4">Health score trend</h2>
          {isLoading ? (
            <div className="skeleton-shimmer h-[220px]" />
          ) : (
            <>
              <HealthScoreChart data={data?.healthScoreTrend || []} />
              <p className="mt-4 text-sm text-slate-500">Current score: {data?.currentHealthScore ?? '—'}</p>
            </>
          )}
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-panel p-6">
          <h2 className="font-semibold mb-4">Risk summary</h2>
          <p className="text-sm text-slate-700">{data?.riskPrediction?.risk ?? 'No risk summary available yet.'}</p>
          {data?.riskPrediction?.trends && <p className="mt-3 text-sm text-slate-500">{data.riskPrediction.trends}</p>}
        </div>
        <div className="glass-panel p-6">
          <h2 className="font-semibold mb-4">AI insights</h2>
          <ul className="space-y-3">
            {(data?.insights || []).map((insight) => (
              <li key={insight} className="flex items-start gap-3 rounded-xl bg-cyan-500/5 px-4 py-3 text-sm">
                <span className="text-brand-cyan">✦</span> {insight}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-500">Medicine adherence: {data?.medicineAdherence ?? '—'}%</p>
        </div>
        <div className="glass-panel p-6">
          <h2 className="font-semibold mb-4">Report details</h2>
          <p className="text-sm text-slate-700">Reports analyzed: {data?.stats?.reportsAnalyzed ?? '0'}</p>
          <p className="mt-2 text-sm text-slate-700">Uploads this week: {data?.stats?.uploadsThisWeek ?? totalUploads}</p>
          <p className="mt-2 text-sm text-slate-700">Tracked adherence: {data?.medicineAdherence ?? '—'}%</p>
        </div>
      </div>
    </div>
  )
}
