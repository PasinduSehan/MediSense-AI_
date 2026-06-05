import { useState, useEffect } from 'react'
import { MapPin, Phone, Star, ExternalLink, Search, Hospital, Ambulance, Pill, DollarSign } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { getNearbyPharmacies, getNearbyMedicalFacilities } from '../services/api'

export default function Pharmacy() {
  const [pharmacies, setPharmacies] = useState([])
  const [facilities, setFacilities] = useState([])
  const [medQuery, setMedQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // Fetch facilities and pharmacies on mount
  useEffect(() => {
    async function loadData() {
      try {
        const [pharmRes, facRes] = await Promise.all([
          getNearbyPharmacies(''),
          getNearbyMedicalFacilities()
        ])
        setPharmacies(pharmRes.pharmacies || [])
        setFacilities(facRes.facilities || [])
      } catch (err) {
        toast.error("Failed to load pharmacy or medical locations")
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const handleSearchStock = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await getNearbyPharmacies(medQuery)
      setPharmacies(res.pharmacies || [])
      if (medQuery) {
        toast.success(`Inventory stock checked for '${medQuery}'`)
      }
    } catch (err) {
      toast.error("Failed to search inventory stock")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pharmacy & Care Locations</h1>
        <p className="text-slate-500 mt-1">Search nearby pharmacies, compare medicine prices and find emergency services</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Pharmacy & Stock Search Panel */}
        <div className="md:col-span-2 space-y-4">
          <div className="glass-panel p-6 space-y-4">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5 text-cyan-500" /> Nearest Pharmacies & Drugstores
            </h2>
            
            <form onSubmit={handleSearchStock} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={medQuery}
                  onChange={(e) => setMedQuery(e.target.value)}
                  placeholder="Check stock and price for (e.g. Metformin)..."
                  className="input-field pl-10"
                />
              </div>
              <button type="submit" className="btn-gradient !min-h-10 text-sm">Check Stock</button>
            </form>

            {loading ? (
              <div className="space-y-2 py-4">
                {[1, 2].map(n => (
                  <div key={n} className="h-16 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />
                ))}
              </div>
            ) : pharmacies.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No pharmacies found nearby.</p>
            ) : (
              <ul className="space-y-3">
                {pharmacies.map((p, i) => (
                  <motion.li 
                    key={p.id} 
                    initial={{ opacity: 0, x: -8 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ delay: i * 0.05 }} 
                    className="flex flex-wrap justify-between items-start gap-4 rounded-xl border p-4 dark:border-slate-855 bg-slate-50/20 dark:bg-slate-900/10 hover:border-cyan-500/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-sm md:text-base">{p.name}</p>
                      <p className="text-xs text-slate-550 dark:text-slate-400">{p.address}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-semibold text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.rating}
                        </span>
                        <span>· {p.distance}</span>
                        <span>· {p.phone}</span>
                      </div>
                    </div>
                    
                    <div className="text-right space-y-1.5 min-w-[100px]">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        p.open ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-slate-200 text-slate-650'
                      }`}>
                        {p.open ? 'Open' : 'Closed'}
                      </span>
                      
                      {p.price && (
                        <div className="mt-1 text-xs">
                          <p className="font-bold text-emerald-600 dark:text-emerald-450 flex items-center justify-end">
                            <DollarSign className="h-3.5 w-3.5" />{p.price}
                          </p>
                          <span className={`text-[9px] font-semibold uppercase ${
                            p.availability === 'Out of Stock' ? 'text-red-500' : 'text-emerald-500'
                          }`}>
                            {p.availability}
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.li>
                ))}
              </ul>
            )}

            <a
              href="https://www.google.com/maps/search/pharmacies+near+me"
              target="_blank"
              rel="noreferrer"
              className="btn-secondary mt-2 inline-flex w-full text-center items-center justify-center gap-2 border-slate-350 dark:border-slate-800"
            >
              <ExternalLink className="h-4 w-4" /> Open in Google Maps
            </a>
          </div>
        </div>

        {/* Emergency Facilities & Contacts */}
        <div className="space-y-4">
          <div className="glass-panel p-6 border-rose-200/50 dark:border-rose-900/30 space-y-4">
            <h2 className="font-bold text-lg text-rose-600 dark:text-rose-450 flex items-center gap-2">
              <Ambulance className="h-5 w-5" /> Urgent Care & Hospitals
            </h2>
            
            <ul className="space-y-4">
              {facilities.map((fac) => (
                <li key={fac.id} className="border-b dark:border-slate-800 pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-start gap-2.5">
                    <Hospital className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-sm text-slate-850 dark:text-slate-100">{fac.name}</p>
                      <p className="text-xs text-slate-500">{fac.address} · {fac.distance}</p>
                      <p className="text-xs text-slate-400 font-semibold mt-1 uppercase">{fac.type}</p>
                      
                      <a 
                        href={`tel:${fac.phone.replace(/\D/g, '')}`} 
                        className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 dark:text-cyan-400 font-bold hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" /> Call: {fac.phone}
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
