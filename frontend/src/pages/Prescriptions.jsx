import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Pill, Plus, Calendar, AlertTriangle, ShieldCheck, 
  ChevronDown, ChevronUp, Clock, AlertOctagon, HelpCircle, 
  DollarSign, MapPin, Trash2 
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getPrescriptionsList, deletePrescription, getNearbyPharmacies } from '../services/api'
import { useHealthStore } from '../store/healthStore'

export default function Prescriptions() {
  const { prescriptions, setPrescriptions } = useHealthStore()
  
  const [expandedRxId, setExpandedRxId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pharmaciesData, setPharmaciesData] = useState({})

  // Fetch prescriptions on mount
  useEffect(() => {
    async function loadPrescriptions() {
      try {
        const data = await getPrescriptionsList()
        setPrescriptions(data)
      } catch (err) {
        toast.error("Failed to load prescription plans")
      } finally {
        setLoading(false)
      }
    }
    loadPrescriptions()
  }, [])

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this prescription plan?")) return
    try {
      await deletePrescription(id)
      setPrescriptions(prescriptions.filter(rx => rx.id !== id))
      toast.success('Prescription deleted')
    } catch (err) {
      toast.error('Failed to delete prescription')
    }
  }

  // Load pharmacy availability details for a specific medicine
  const loadPharmacyData = async (medName) => {
    if (pharmaciesData[medName]) return
    try {
      const res = await getNearbyPharmacies(medName)
      setPharmaciesData(prev => ({
        ...prev,
        [medName]: res.pharmacies || []
      }))
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Prescriptions Plan</h1>
          <p className="text-slate-500 mt-1">AI-analyzed prescription safety lists, warnings and schedules</p>
        </div>
        <Link to="/dashboard" className="btn-gradient text-sm !min-h-10">
          <Plus className="h-4 w-4" /> Parse Prescription
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(n => (
            <div key={n} className="glass-panel p-6 animate-pulse h-24 bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : prescriptions.length === 0 ? (
        <div className="glass-panel p-12 text-center">
          <Pill className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-650" />
          <p className="mt-4 text-slate-500">No prescriptions parsed yet. Upload one on the dashboard.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {prescriptions.map((rx) => {
            const isExpanded = expandedRxId === rx.id
            
            return (
              <li key={rx.id} className="glass-panel p-5 space-y-4">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg">{rx.name}</h3>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(rx.createdAt).toLocaleString()}</span>
                      <span>{rx.medicines?.length || 0} Medications</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-full ${
                      rx.safetyScore >= 80 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-450' : 'bg-amber-500/10 text-amber-600 dark:text-amber-450'
                    }`}>
                      <ShieldCheck className="h-4.5 w-4.5" /> Safety Score {rx.safetyScore}/100
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDelete(rx.id)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-500 transition"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedRxId(isExpanded ? null : rx.id)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg transition"
                      aria-label="Expand"
                    >
                      {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {rx.medicines?.map((m) => (
                    <span key={m.name} className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1">
                      <Pill className="h-3.5 w-3.5" /> {m.name} {m.dosage}
                    </span>
                  ))}
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800 mt-4 pt-4 space-y-6">
                    {/* Drug-to-Drug Interactions */}
                    {rx.interactions?.length > 0 && (
                      <div className="rounded-xl border border-rose-200/60 dark:border-rose-900/30 bg-rose-500/5 p-4 space-y-3">
                        <h4 className="text-rose-600 dark:text-rose-450 font-bold flex items-center gap-2 text-sm">
                          <AlertTriangle className="h-4.5 w-4.5" /> Drug Interaction Warnings
                        </h4>
                        <ul className="space-y-3.5 text-xs leading-relaxed text-slate-650 dark:text-slate-400">
                          {rx.interactions.map((inter, idx) => (
                            <li key={idx} className="border-l-2 border-rose-500 pl-3">
                              <span className="font-bold text-rose-700 dark:text-rose-350">{inter.medicine1} + {inter.medicine2}</span> ({inter.severity} Severity):
                              <p className="mt-0.5">{inter.mechanism}</p>
                              <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">Alternatives: {inter.alternatives?.join(', ')}</p>
                              {inter.emergency && <span className="mt-1 inline-block bg-rose-600 text-white font-semibold text-[10px] px-2 py-0.5 rounded uppercase">Call Doctor Immediately</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Detailed Medicine breakdowns */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Medication Details</h4>
                      
                      <div className="grid gap-4">
                        {rx.medicines?.map((m) => (
                          <div key={m.name} className="border dark:border-slate-800 rounded-xl p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                            <div className="flex items-start justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 rounded-xl">
                                  <Pill className="h-6 w-6" />
                                </div>
                                <div>
                                  <span className="font-bold text-base">{m.name}</span>
                                  <span className="text-xs text-slate-500 ml-2">({m.dosage})</span>
                                  <p className="text-xs text-slate-400">Brand Name: <span className="font-semibold">{m.brandName || m.name}</span> · Generic Alternatives: {m.genericAlternatives?.join(', ') || 'None'}</p>
                                </div>
                              </div>
                              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-200/50 dark:bg-slate-850">{m.frequency}</span>
                            </div>

                            {/* Usage explanations, side effects, warnings */}
                            <div className="grid md:grid-cols-2 gap-4 text-xs">
                              <div className="space-y-1">
                                <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1"><HelpCircle className="h-3.5 w-3.5 text-cyan-500" /> Indication & Usage</span>
                                <p className="text-slate-650 dark:text-slate-350">{m.usageExplanation}</p>
                              </div>
                              <div className="space-y-1">
                                <span className="font-semibold text-slate-500 dark:text-slate-450 flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-cyan-500" /> In Case of Missed Dose</span>
                                <p className="text-slate-650 dark:text-slate-350">{m.missedDose}</p>
                              </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4 text-xs pt-2 border-t dark:border-slate-800">
                              <div className="space-y-1">
                                <span className="font-semibold text-rose-500 flex items-center gap-1"><AlertOctagon className="h-3.5 w-3.5" /> Side Effects</span>
                                <p className="text-slate-600 dark:text-slate-450">{m.sideEffects?.join(', ') || 'Nausea, fatigue'}</p>
                              </div>
                              <div className="space-y-1">
                                <span className="font-semibold text-amber-500 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Special Warnings</span>
                                <p className="text-slate-600 dark:text-slate-450">{m.warnings?.join(', ')}</p>
                              </div>
                            </div>

                            {/* Local pharmacy price comparison & stock */}
                            <div className="pt-2 border-t dark:border-slate-800 space-y-2">
                              <button 
                                type="button" 
                                onClick={() => loadPharmacyData(m.name)}
                                className="text-xs text-blue-600 dark:text-cyan-400 font-semibold hover:underline"
                              >
                                Find Pharmacy Price & Availability
                              </button>
                              
                              {pharmaciesData[m.name] && (
                                <div className="mt-2 text-[11px] grid sm:grid-cols-2 gap-2">
                                  {pharmaciesData[m.name].slice(0, 3).map((pharm) => (
                                    <div key={pharm.id} className="border dark:border-slate-800 rounded p-2 flex justify-between bg-white dark:bg-slate-900">
                                      <div>
                                        <p className="font-semibold flex items-center gap-0.5"><MapPin className="h-3 w-3 text-red-500" /> {pharm.name}</p>
                                        <p className="text-slate-400">{pharm.address} ({pharm.distance})</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="font-bold text-emerald-600 flex items-center justify-end"><DollarSign className="h-3.5 w-3.5" />{pharm.price}</p>
                                        <span className={`px-1 py-0.2 rounded font-medium text-[9px] uppercase ${
                                          pharm.availability === 'Out of Stock' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                                        }`}>{pharm.availability}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
