import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  FileText, Plus, Search, Star, Calendar, AlertTriangle, 
  ChevronDown, ChevronUp, Share2, Download, Trash2, Heart, ShieldAlert, Volume2 
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getReportsList, toggleReportFavorite, deleteReport, voiceExplain } from '../services/api'

export default function Reports() {
  const [reports, setReports] = useState([])
  const [favorites, setFavorites] = useState([])
  
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [riskFilter, setRiskFilter] = useState('all')
  const [expandedReportId, setExpandedReportId] = useState(null)
  const [loading, setLoading] = useState(true)

  const [playingReportId, setPlayingReportId] = useState(null)

  // Fetch reports on mount
  useEffect(() => {
    async function loadReports() {
      try {
        const data = await getReportsList()
        setReports(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error("Reports load error:", err)
        setReports([])
        toast.error("Failed to load report history")
      } finally {
        setLoading(false)
      }
    }
    loadReports()

    return () => {
      window.speechSynthesis.cancel()
    }
  }, [])

  const handleListenVoice = async (reportId, text) => {
    if (playingReportId === reportId) {
      window.speechSynthesis.cancel()
      setPlayingReportId(null)
      return
    }

    setPlayingReportId(reportId)
    try {
      const res = await voiceExplain(text)
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(res.script)
      utterance.onend = () => setPlayingReportId(null)
      utterance.onerror = () => setPlayingReportId(null)
      window.speechSynthesis.speak(utterance)
    } catch (err) {
      toast.error("Failed to generate voice summary")
      setPlayingReportId(null)
    }
  }

  const handleToggleFavorite = async (id) => {
    try {
      await toggleReportFavorite(id)
      setFavorites(prev => 
        prev.includes(id) 
          ? prev.filter(f => f !== id)
          : [...prev, id]
      )
      
      // Update reports list state
      setReports(reports.map(r => r.id === id ? { ...r, favorite: !r.favorite } : r))
      toast.success('Updated favorites')
    } catch (err) {
      toast.error('Failed to update favorite')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this health report?")) return
    try {
      await deleteReport(id)
      setReports(reports.filter(r => r.id !== id))
      toast.success('Report deleted')
    } catch (err) {
      toast.error('Failed to delete report')
    }
  }

  // PDF / Print Report function
  const handleExport = (report) => {
    const printWindow = window.open('', '_blank')
    const html = `
      <html>
        <head>
          <title>${report.name} - MediSense AI Analysis</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
            .header { border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 20px; }
            .title { font-size: 28px; font-weight: bold; color: #1e3a8a; }
            .meta { font-size: 14px; color: #64748b; margin-top: 5px; }
            .badge { display: inline-block; padding: 6px 12px; font-size: 14px; font-weight: bold; border-radius: 20px; text-transform: uppercase; }
            .risk-low { background-color: #dcfce7; color: #15803d; }
            .risk-moderate { background-color: #fef3c7; color: #b45309; }
            .risk-high { background-color: #fee2e2; color: #b91c1c; }
            .section-title { font-size: 20px; font-weight: bold; margin-top: 30px; margin-bottom: 10px; color: #1e3a8a; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
            .metric-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .metric-table th, .metric-table td { padding: 12px; border: 1px solid #e2e8f0; text-align: left; }
            .metric-table th { background-color: #f8fafc; }
            .abnormal { color: #b91c1c; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">${report.name}</div>
            <div class="meta">Analyzed on ${new Date(report.createdAt).toLocaleString()} · Risk Category: 
              <span class="badge risk-${report.riskLevel}">${report.riskLevel}</span>
            </div>
          </div>
          
          <div class="section-title">AI Summary & Explanation</div>
          <p>${report.summary}</p>
          
          <div class="section-title">Key Conditions & Findings</div>
          <ul>
            ${report.detectedConditions?.map(c => `<li><strong>${c}</strong></li>`).join('') || '<li>None</li>'}
          </ul>

          <div class="section-title">Metrics Details</div>
          <table class="metric-table">
            <thead>
              <tr>
                <th>Measurement</th>
                <th>Observed Value</th>
                <th>Status</th>
                <th>Plain Language Explanation</th>
              </tr>
            </thead>
            <tbody>
              ${report.simplified?.sections?.flatMap(s => s.items).map(item => `
                <tr>
                  <td>${item.term}</td>
                  <td>${item.value}</td>
                  <td class="${item.status === 'abnormal' ? 'abnormal' : ''}">${item.status.toUpperCase()}</td>
                  <td>${item.plain}</td>
                </tr>
              `).join('') || '<tr><td colspan="4">No metrics available</td></tr>'}
            </tbody>
          </table>

          <div class="section-title">AI Health Recommendations</div>
          <ul>
            ${report.recommendations?.map(r => `<li>${r}</li>`).join('') || '<li>No specific dietary recommendations at this time</li>'}
          </ul>
          
          <p style="margin-top: 50px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 10px;">
            Educational report generated by MediSense AI. Not a replacement for professional clinical counsel.
          </p>
        </body>
      </html>
    `
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.print()
  }

  // Formatted WhatsApp Share
  const handleWhatsAppShare = (report) => {
    const message = `*MediSense AI Health Analysis Summary*\n` +
      `*Report:* ${report.name}\n` +
      `*Date:* ${new Date(report.createdAt).toLocaleDateString()}\n` +
      `*Risk Profile:* ${report.riskLevel.toUpperCase()}\n` +
      `*Summary:* ${report.summary}\n` +
      `*Conditions:* ${report.detectedConditions?.join(', ') || 'None'}\n` +
      `*Recommendations:* ${report.recommendations?.slice(0, 2).join('; ') || 'Follow routine fitness'}`
    
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`
    window.open(url, '_blank')
  }

  // Filter reports
  const filtered = (reports || []).filter((r) => {
    if (!r) return false
    const matchesSearch = (r?.name || '').toLowerCase().includes(query.toLowerCase()) || 
                          (r?.summary || '').toLowerCase().includes(query.toLowerCase()) ||
                          (r?.detectedConditions || []).some(c => c.toLowerCase().includes(query.toLowerCase()))
                          
    const matchesType = typeFilter === 'all' || (r?.reportType || '') === typeFilter
    const matchesRisk = riskFilter === 'all' || (r?.riskLevel || '') === riskFilter
    return matchesSearch && matchesType && matchesRisk
  })

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Medical History</h1>
          <p className="text-slate-500 mt-1">Timeline of uploaded health reports and diagnostics</p>
        </div>
        <Link to="/dashboard" className="btn-gradient text-sm !min-h-10">
          <Plus className="h-4 w-4" /> Upload New
        </Link>
      </div>

      {/* Advanced Filtering & Search */}
      <div className="grid md:grid-cols-3 gap-3">
        <div className="relative md:col-span-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conditions or labs..."
            className="input-field pl-10"
          />
        </div>
        <select 
          value={typeFilter} 
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input-field cursor-pointer"
        >
          <option value="all">All Report Types</option>
          <option value="cbc">Complete Blood Count (CBC)</option>
          <option value="lipid">Lipid Panel (Cholesterol)</option>
          <option value="prescription">Prescription Sheets</option>
          <option value="other">Other Reports</option>
        </select>
        <select 
          value={riskFilter} 
          onChange={(e) => setRiskFilter(e.target.value)}
          className="input-field cursor-pointer"
        >
          <option value="all">All Risk Levels</option>
          <option value="low">Low Risk</option>
          <option value="moderate">Moderate Risk</option>
          <option value="high">High Risk</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(n => (
            <div key={n} className="glass-panel p-6 animate-pulse h-28 bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <FileText className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
          <p className="mt-4 text-slate-500">No matching reports found in history</p>
        </div>
      ) : (
        /* Timeline design */
        <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-4 pl-6 space-y-6">
          {filtered.map((r) => {
            if (!r) return null
            const isExpanded = expandedReportId === r?.id
            const riskColors = 
              r?.riskLevel === 'high' ? 'border-rose-500 text-rose-500 bg-rose-500/10' :
              r?.riskLevel === 'moderate' ? 'border-amber-500 text-amber-500 bg-amber-500/10' :
              'border-emerald-500 text-emerald-500 bg-emerald-500/10'
            
            return (
              <div key={r?.id || Math.random()} className="relative group">
                {/* Timeline node */}
                <div className={`absolute -left-[35px] top-1.5 h-4.5 w-4.5 rounded-full border-4 border-[#f8fafc] dark:border-[#0a0f1a] bg-slate-400 group-hover:scale-110 transition-transform ${
                  r?.riskLevel === 'high' ? 'bg-rose-500' : r?.riskLevel === 'moderate' ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />

                <div className="glass-panel p-5 transition-shadow hover:shadow-lg">
                  {/* Timeline header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg">{r?.name || 'Unknown Report'}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${riskColors} font-semibold uppercase`}>
                          {r?.riskLevel || 'unknown'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {r?.createdAt ? new Date(r.createdAt).toLocaleString() : 'Unknown date'}</span>
                        <span className="uppercase font-medium">Type: {r?.reportType || 'Other'}</span>
                      </div>
                    </div>
                                        <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleListenVoice(r.id, r.originalText || r.summary)}
                        className={`p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-cyan-500 transition ${
                          playingReportId === r.id ? 'animate-bounce text-cyan-500' : ''
                        }`}
                        aria-label="Listen to voice explanation"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(r.id)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-amber-400 transition"
                        aria-label="Favorite"
                      >
                        <Star className={`h-5 w-5 ${favorites.includes(r.id) || r.favorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handleWhatsAppShare(r)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-emerald-500 transition"
                        aria-label="Share WhatsApp"
                      >
                        <Share2 className="h-5 w-5" />
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handleExport(r)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-blue-500 transition"
                        aria-label="Export PDF"
                      >
                        <Download className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-500 transition"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedReportId(isExpanded ? null : r.id)}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                        aria-label="Expand"
                      >
                        {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-slate-600 dark:text-slate-300 text-sm line-clamp-2">{r.summary}</p>

                  {/* Expandable detailed panel */}
                  {isExpanded && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-6"
                    >
                      {/* Detected conditions */}
                      {r.detectedConditions?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                            <ShieldAlert className="h-4 w-4 text-cyan-500" /> Detected Conditions
                          </h4>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {r.detectedConditions.map(c => (
                              <span key={c} className="bg-red-500/10 text-red-600 dark:text-red-400 text-xs px-2.5 py-1 rounded-full font-medium">
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Interactive lab metrics checklist */}
                      {r.simplified?.sections?.map((section) => (
                        <div key={section.title} className="space-y-2">
                          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <span>{section.emoji}</span> {section.title}
                          </h4>
                          <div className="overflow-hidden rounded-xl border dark:border-slate-800">
                            <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                              <thead className="bg-slate-50 dark:bg-slate-800">
                                <tr>
                                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Marker</th>
                                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Value</th>
                                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Explanation</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs bg-white dark:bg-slate-900">
                                {section.items.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="px-4 py-2 font-medium">{item.term}</td>
                                    <td className="px-4 py-2 font-mono">{item.value}</td>
                                    <td className="px-4 py-2">
                                      <span className={`px-2 py-0.5 rounded font-semibold text-[10px] uppercase ${
                                        item.status === 'abnormal' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                      }`}>
                                        {item.status}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{item.plain}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}

                      {/* AI Recommendations */}
                      {r.recommendations?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                            <Heart className="h-4 w-4 text-emerald-500" /> AI Recommendations & Next Steps
                          </h4>
                          <ul className="mt-2 space-y-1.5 text-xs text-slate-650 dark:text-slate-350 list-disc pl-5">
                            {r.recommendations.map((rec, idx) => (
                              <li key={idx}>{rec}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
