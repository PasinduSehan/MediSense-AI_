import { useQuery } from '@tanstack/react-query'
import { getAdminStats } from '../../services/api'
import MetricCard from '../../components/ui/MetricCard'
import { Users, FileText, Cpu, AlertCircle } from 'lucide-react'

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: getAdminStats })

  if (isLoading) return <div className="skeleton-shimmer h-64 rounded-2xl" />

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold">Admin Console</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Total users" value={data?.totalUsers?.toLocaleString()} icon={Users} />
        <MetricCard title="Active today" value={data?.activeToday} icon={Users} color="from-cyan-500 to-blue-500" />
        <MetricCard title="Reports processed" value={data?.reportsProcessed?.toLocaleString()} icon={FileText} color="from-emerald-500 to-teal-500" />
        <MetricCard title="AI API calls" value={data?.aiCalls?.toLocaleString()} icon={Cpu} color="from-violet-500 to-purple-500" />
      </div>
      <div className="glass-panel p-6">
        <h2 className="font-semibold flex items-center gap-2"><AlertCircle className="h-5 w-5" /> System health</h2>
        <p className="mt-2 text-slate-500">Error rate: {data?.errorRate}% · All services operational (demo)</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b dark:border-slate-700">
                <th className="py-2">Module</th>
                <th>Status</th>
                <th>Usage</th>
              </tr>
            </thead>
            <tbody>
              {['OCR Pipeline', 'Report NLP', 'Drug Engine', 'Chat AI'].map((m) => (
                <tr key={m} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-3">{m}</td>
                  <td className="text-emerald-600">Healthy</td>
                  <td>Active</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
