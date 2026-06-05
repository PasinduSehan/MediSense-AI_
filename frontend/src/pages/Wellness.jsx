import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Plus, Calendar, Activity, Check, X, Trash2, 
  Clock, Pill, Heart, Sparkles, ClipboardList, AlertTriangle 
} from 'lucide-react'
import toast from 'react-hot-toast'
import { 
  getReminders, 
  createReminder, 
  deleteReminder, 
  getDoseTracker, 
  updateDoseStatus, 
  getHealthAnalytics 
} from '../services/api'

export default function Wellness() {
  const [reminders, setReminders] = useState([])
  const [doses, setDoses] = useState([])
  const [analytics, setAnalytics] = useState(null)
  
  // Scheduler State
  const [showScheduler, setShowScheduler] = useState(false)
  const [medicineName, setMedicineName] = useState('')
  const [dosage, setDosage] = useState('')
  const [frequency, setFrequency] = useState('Once daily')
  const [timeSlots, setTimeSlots] = useState([])
  const [customTime, setCustomTime] = useState('08:00')
  const [durationDays, setDurationDays] = useState(30)
  const [submittingReminder, setSubmittingReminder] = useState(false)

  // Tracker State
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [loadingTracker, setLoadingTracker] = useState(false)
  const [loadingAnalytics, setLoadingAnalytics] = useState(false)

  // Generate 7-day strip centered around today
  const getDayStrip = () => {
    const dates = []
    const today = new Date()
    for (let i = -3; i <= 3; i++) {
      const d = new Date()
      d.setDate(today.getDate() + i)
      dates.push(d)
    }
    return dates
  }
  const dayStrip = getDayStrip()

  const loadRemindersAndAnalytics = async () => {
    setLoadingAnalytics(true)
    try {
      const [rems, analyticsData] = await Promise.all([
        getReminders(),
        getHealthAnalytics()
      ])
      setReminders(Array.isArray(rems) ? rems : [])
      setAnalytics(analyticsData && typeof analyticsData === 'object' ? analyticsData : {})
    } catch (err) {
      console.error("Wellness data error:", err)
      setReminders([])
      setAnalytics({})
      toast.error("Failed to load wellness profile")
    } finally {
      setLoadingAnalytics(false)
    }
  }

  const loadTracker = async (dateStr) => {
    setLoadingTracker(true)
    try {
      const data = await getDoseTracker(dateStr)
      setDoses(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error("Dose tracker error:", err)
      setDoses([])
      if (selectedDate === new Date().toISOString().split('T')[0]) {
        toast.error("Failed to load today's medications")
      }
    } finally {
      setLoadingTracker(false)
    }
  }

  useEffect(() => {
    loadRemindersAndAnalytics()
  }, [])

  useEffect(() => {
    loadTracker(selectedDate)
  }, [selectedDate])

  const handleAddReminder = async (e) => {
    e.preventDefault()
    if (!medicineName.trim() || !dosage.trim()) {
      return toast.error("Please fill in all medication fields")
    }
    if (timeSlots.length === 0) {
      return toast.error("Please select or add at least one reminder time")
    }
    setSubmittingReminder(true)
    try {
      await createReminder({
        medicineName,
        dosage,
        frequency,
        timeSlots,
        endDateDays: Number(durationDays)
      })
      toast.success("Medication reminder scheduled!")
      setMedicineName('')
      setDosage('')
      setFrequency('Once daily')
      setTimeSlots(['08:00'])
      setShowScheduler(false)
      
      // Reload UI
      await Promise.all([
        loadRemindersAndAnalytics(),
        loadTracker(selectedDate)
      ])
    } catch (err) {
      toast.error(err.response?.data?.detail || err.message || "Failed to create reminder")
    } finally {
      setSubmittingReminder(false)
    }
  }

  const handleDeleteReminder = async (id) => {
    if (!window.confirm("Cancel this medicine reminder plan?")) return
    try {
      await deleteReminder(id)
      toast.success("Reminder removed")
      setReminders(prev => prev.filter(r => r.id !== id))
      loadTracker(selectedDate)
    } catch (err) {
      toast.error("Failed to cancel reminder")
    }
  }

  const handleUpdateStatus = async (doseId, status) => {
    try {
      const res = await updateDoseStatus(doseId, status)
      setDoses(prev => prev.map(d => d.id === doseId ? { ...d, status } : d))
      
      // Update adherence rate
      if (analytics) {
        setAnalytics(prev => ({
          ...prev,
          medicineAdherence: res.adherenceRate
        }))
      }
      toast.success(`Dose marked as ${status}`)
    } catch (err) {
      toast.error("Failed to update status")
    }
  }

  const toggleTimeSlot = (time) => {
    if (timeSlots.includes(time)) {
      if (timeSlots.length > 1) {
        setTimeSlots(prev => prev.filter(t => t !== time))
      } else {
        toast.error("Please keep at least one scheduled slot")
      }
    } else {
      setTimeSlots(prev => [...prev, time].sort())
    }
  }

  const addCustomTimeSlot = () => {
    if (!customTime) {
      return toast.error('Enter a valid time slot')
    }
    if (timeSlots.includes(customTime)) {
      return toast.error('This time is already selected')
    }
    setTimeSlots(prev => [...prev, customTime].sort())
    toast.success(`Added ${customTime}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header section */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Wellness & Reminders</h1>
            <p className="text-slate-500 mt-1">Schedule your prescription intake, log doses, and review your AI wellness program</p>
          </div>
          <button 
            onClick={() => setShowScheduler(!showScheduler)} 
            className="btn-gradient text-sm !min-h-10 inline-flex items-center gap-1.5"
          >
            <Plus className="h-4.5 w-4.5" /> Schedule Reminder
          </button>
        </div>

      {/* Scheduler Dialog Overlay */}
      <AnimatePresence>
        {showScheduler && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-panel w-full max-w-md p-6 relative overflow-hidden bg-white dark:bg-slate-900 shadow-premium"
            >
              <button 
                onClick={() => setShowScheduler(false)}
                className="absolute right-4 top-4 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
              <h2 className="text-xl font-bold flex items-center gap-2 mb-2 text-slate-900 dark:text-white">
                <Pill className="h-5.5 w-5.5 text-cyan-500" /> New Medication Reminder
              </h2>
              <p className="text-xs text-slate-500 mb-6">Setup medication timing. This will automatically pre-populate your tracker.</p>
              
              <form onSubmit={handleAddReminder} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Medication Name</label>
                  <input 
                    type="text" 
                    value={medicineName}
                    onChange={(e) => setMedicineName(e.target.value)}
                    placeholder="e.g. Metformin, Atorvastatin..."
                    className="input-field mt-1" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase">Dosage</label>
                    <input 
                      type="text" 
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="e.g. 500 mg, 1 tablet" 
                      className="input-field mt-1" 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase">Duration (Days)</label>
                    <input 
                      type="number" 
                      value={durationDays}
                      onChange={(e) => setDurationDays(e.target.value)}
                      min={1}
                      className="input-field mt-1" 
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Daily Frequency</label>
                  <select 
                    value={frequency} 
                    onChange={(e) => setFrequency(e.target.value)}
                    className="input-field mt-1"
                  >
                    <option value="Once daily">Once daily</option>
                    <option value="Twice daily">Twice daily</option>
                    <option value="Three times daily">Three times daily</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase block mb-2">Timing Slots</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['08:00', '13:00', '18:00', '21:00'].map((time) => {
                      const isSelected = timeSlots.includes(time)
                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => toggleTimeSlot(time)}
                          aria-pressed={isSelected}
                          className={`min-w-[70px] py-2 rounded-xl text-xs font-semibold border transition ${
                            isSelected 
                              ? 'bg-cyan-500/10 border-cyan-500 text-cyan-600 dark:text-cyan-400' 
                              : 'border-slate-200 hover:bg-slate-100 dark:border-slate-800 text-slate-500'
                          }`}
                        >
                          {time}
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-3 grid grid-cols-[1fr_auto] gap-3 items-end">
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase block mb-2">Custom Time</label>
                      <input
                        type="time"
                        value={customTime}
                        onChange={(e) => setCustomTime(e.target.value)}
                        className="input-field mt-1"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={addCustomTimeSlot}
                      className="btn-gradient h-11 px-4"
                    >
                      Add Time
                    </button>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={submittingReminder}
                  className="btn-gradient w-full mt-4"
                >
                  {submittingReminder ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Main Adherence & Intake Tracker - Column 2 */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Adherence Rate Tracker card */}
          <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-bold text-lg text-slate-850 dark:text-white">Medication Adherence Adherence</h2>
              <p className="text-xs text-slate-500">Your total score is recalculated automatically as you mark doses taken</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 relative flex items-center justify-center">
                <svg className="absolute inset-0 h-full w-full -rotate-90">
                  <circle cx="32" cy="32" r="28" fill="transparent" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="6" />
                  <circle cx="32" cy="32" r="28" fill="transparent" stroke="currentColor" className="text-cyan-500" strokeWidth="6" 
                    strokeDasharray={2 * Math.PI * 28} 
                    strokeDashoffset={2 * Math.PI * 28 * (1 - (analytics?.medicineAdherence ?? 100) / 100)} 
                  />
                </svg>
                <span className="text-sm font-bold text-slate-800 dark:text-white">{analytics?.medicineAdherence ?? 100}%</span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {analytics?.medicineAdherence >= 90 ? 'Outstanding Adherence!' : analytics?.medicineAdherence >= 75 ? 'Good Progress' : 'Needs attention'}
                </p>
                <p className="mt-0.5">Keep logging your pills regularly</p>
              </div>
            </div>
          </div>

          {/* Date Selector Strip & Daily Intake List */}
          <div className="glass-panel p-6 space-y-6">
            <div className="flex items-center justify-between border-b dark:border-slate-800 pb-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Calendar className="h-5.5 w-5.5 text-cyan-500" /> Daily Intake Tracker
              </h2>
              <span className="text-xs bg-slate-100 dark:bg-slate-800 font-semibold px-3 py-1 rounded-full text-slate-550 dark:text-slate-400">
                {new Date(selectedDate).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
              </span>
            </div>

            {/* Calendar Strip */}
            <div className="grid grid-cols-7 gap-2">
              {dayStrip.map((day) => {
                const dateStr = day.toISOString().split('T')[0]
                const isSelected = selectedDate === dateStr
                const isToday = new Date().toISOString().split('T')[0] === dateStr
                
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`py-3 rounded-2xl flex flex-col items-center gap-1 border transition ${
                      isSelected 
                        ? 'bg-cyan-500/10 border-cyan-500 text-cyan-600 dark:text-cyan-400 shadow-md shadow-cyan-500/5' 
                        : 'border-slate-100 hover:bg-slate-100/50 dark:border-slate-850 text-slate-500'
                    } ${isToday && !isSelected ? 'ring-2 ring-blue-600/30' : ''}`}
                  >
                    <span className="text-[10px] uppercase font-bold tracking-wider">{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                    <span className="text-base font-extrabold">{day.getDate()}</span>
                  </button>
                )
              })}
            </div>

            {/* Doses List */}
            {loadingTracker ? (
              <div className="space-y-3">
                {[1, 2].map(n => <div key={n} className="skeleton-shimmer h-16 rounded-xl" />)}
              </div>
            ) : !doses || doses.length === 0 ? (
              <div className="py-8 text-center bg-slate-50/50 dark:bg-slate-900/20 rounded-2xl border border-dashed dark:border-slate-800">
                <ClipboardList className="mx-auto h-10 w-10 text-slate-350 dark:text-slate-700" />
                <p className="mt-2 text-sm text-slate-500">No medication doses scheduled for this day.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(doses || []).map((dose) => {
                  if (!dose) return null
                  const localTime = dose?.scheduledTime ? new Date(dose.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'
                  
                  return (
                    <div 
                      key={dose?.id || Math.random()}
                      className="flex items-center justify-between border dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900/30 transition hover:shadow-md"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${
                          dose?.status === 'taken' 
                            ? 'bg-emerald-500/10 text-emerald-600' 
                            : dose.status === 'missed' 
                            ? 'bg-rose-500/10 text-rose-600' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        }`}>
                          <Pill className="h-5.5 w-5.5" />
                        </div>
                        <div>
                          <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{dose.medicineName}</span>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                            <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" /> {localTime}</span>
                            <span>·</span>
                            <span className="capitalize">{dose.status}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(dose.id, 'taken')}
                          disabled={dose.status === 'taken'}
                          className={`p-2 rounded-lg border transition ${
                            dose.status === 'taken' 
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-600' 
                              : 'border-slate-200 hover:bg-slate-100 dark:border-slate-800 text-slate-400 hover:text-emerald-500'
                          }`}
                          aria-label="Mark Taken"
                        >
                          <Check className="h-4.5 w-4.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(dose.id, 'missed')}
                          disabled={dose.status === 'missed'}
                          className={`p-2 rounded-lg border transition ${
                            dose.status === 'missed' 
                              ? 'bg-rose-500/20 border-rose-500/50 text-rose-600' 
                              : 'border-slate-200 hover:bg-slate-100 dark:border-slate-800 text-slate-400 hover:text-rose-500'
                          }`}
                          aria-label="Mark Missed"
                        >
                          <X className="h-4.5 w-4.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Active Plans & Mapped Diets - Column 1 */}
        <div className="space-y-6">
          
          {/* Active reminders list */}
          <div className="glass-panel p-5 space-y-4">
            <h2 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-1.5">
              <Pill className="h-5 w-5 text-cyan-500" /> Reminder Schedules
            </h2>
            
            {reminders.length === 0 ? (
              <p className="text-xs text-slate-500">No active medication routines scheduled. Create one above.</p>
            ) : (
              <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                {reminders.map((rem) => (
                  <div key={rem.id} className="flex items-start justify-between gap-2 text-xs border-b dark:border-slate-800 pb-2">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200">{rem.medicineName}</p>
                      <p className="text-slate-400 mt-0.5">{rem.dosage} · {rem.frequency}</p>
                      <p className="text-slate-500 font-mono mt-0.5">Times: {rem.timeSlots?.join(', ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteReminder(rem.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                      aria-label="Cancel schedule"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Diet and Exercise panel based on detected labs */}
          <div className="glass-panel p-5 space-y-5">
            <h2 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-1.5 border-b dark:border-slate-800 pb-3">
              <Sparkles className="h-5 w-5 text-cyan-500" /> AI Wellness Program
            </h2>
            
            {loadingAnalytics ? (
              <div className="space-y-4">
                {[1, 2].map(n => <div key={n} className="skeleton-shimmer h-24 rounded-xl" />)}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Diet recommendations */}
                {analytics?.dietPlans?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1">
                      <Heart className="h-4 w-4 text-emerald-500" /> Dietary Adjustments
                    </h3>
                    {analytics.dietPlans.map((plan) => (
                      <div key={plan.title} className="border dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-900/30 text-xs">
                        <p className="font-bold text-slate-700 dark:text-slate-300">{plan.title}</p>
                        <ul className="mt-1.5 space-y-1 list-disc pl-4 text-slate-550 dark:text-slate-450">
                          {plan.items.map((it, idx) => <li key={idx}>{it}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {/* Fitness recommendation */}
                {analytics?.fitnessPlans?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1">
                      <Activity className="h-4 w-4 text-blue-600" /> Workout Regimen
                    </h3>
                    {analytics.fitnessPlans.map((plan) => (
                      <div key={plan.title} className="border dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-900/30 text-xs">
                        <p className="font-bold text-slate-700 dark:text-slate-300">{plan.title}</p>
                        <ul className="mt-1.5 space-y-1 list-disc pl-4 text-slate-550 dark:text-slate-450">
                          {plan.items.map((it, idx) => <li key={idx}>{it}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {/* Risk predictions */}
                {analytics?.riskPrediction && (
                  <div className="space-y-2 border-t dark:border-slate-800 pt-3">
                    <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1 text-amber-500">
                      <AlertTriangle className="h-4 w-4" /> AI Risk Profile
                    </h3>
                    <div className="p-3 border border-amber-200/50 dark:border-amber-900/30 rounded-xl bg-amber-500/5 text-xs">
                      <p className="font-bold text-slate-700 dark:text-slate-300">{analytics.riskPrediction.risk}</p>
                      <p className="mt-1 text-slate-550 dark:text-slate-400">{analytics.riskPrediction.trends}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
      </div>
    </div>
  )
}
