import { motion } from 'framer-motion'
import { Link, Outlet } from 'react-router-dom'
import { Activity } from 'lucide-react'

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="hidden lg:flex flex-col justify-between premium-gradient p-12 text-white"
      >
        <div className="flex items-center gap-3">
          <Activity className="h-10 w-10" />
          <span className="text-2xl font-bold">MediSense AI</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">Healthcare intelligence, beautifully simple.</h1>
          <p className="mt-4 text-lg text-white/80 max-w-md">
            AI-powered reports, prescriptions, and wellness coaching — built for patients and families.
          </p>
        </div>
        <p className="text-sm text-white/60">© 2025 MediSense AI · HIPAA-ready architecture</p>
      </motion.div>
      <div className="flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Link to="/" className="lg:hidden flex items-center gap-2 mb-8 text-brand-blue font-bold">
            <Activity className="h-8 w-8" /> MediSense AI
          </Link>
          <Outlet />
        </motion.div>
      </div>
    </div>
  )
}
