import { Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import AnimatedSidebar from '../components/layout/AnimatedSidebar'
import TopNavbar from '../components/layout/TopNavbar'
import FloatingAssistant from '../components/assistant/FloatingAssistant'
import MobileNav from '../components/layout/MobileNav'

export default function DashboardLayout() {
  const location = useLocation()
  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0a0f1a]">
      <AnimatedSidebar />
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <TopNavbar />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            id="main-content"
            className="flex-1 p-4 md:p-6 lg:p-8 pb-24 lg:pb-8"
            role="main"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
      <MobileNav />
      <FloatingAssistant />
    </div>
  )
}
