import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity,
  LayoutDashboard,
  FileText,
  Pill,
  LineChart,
  MessageCircle,
  MapPin,
  Settings,
  Shield,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useUiStore } from '../../store/uiStore'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/prescriptions', label: 'Prescriptions', icon: Pill },
  { to: '/assistant', label: 'AI Assistant', icon: MessageCircle },
  { to: '/wellness', label: 'Wellness', icon: Sparkles },
  { to: '/pharmacy', label: 'Pharmacy', icon: MapPin },
  { to: '/profile', label: 'Settings', icon: Settings },
]

export default function AnimatedSidebar() {
  const { isAdmin } = useAuth()
  const collapsed = useUiStore((s) => s.sidebarCollapsed)

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 256 }}
      className="hidden lg:flex fixed left-0 top-0 z-40 h-screen flex-col border-r border-slate-200/60 bg-white/70 backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-900/80"
      aria-label="Sidebar"
    >
      <div className="flex h-16 items-center gap-2 px-5 border-b border-slate-200/50 dark:border-slate-800">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl premium-gradient text-white shrink-0">
          <Activity className="h-5 w-5" />
        </div>
        {!collapsed && <span className="font-bold text-lg">MediSense</span>}
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition min-h-[48px] ${
                isActive ? 'sidebar-link-active' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {!collapsed && label}
          </NavLink>
        ))}
        {isAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium min-h-[48px] ${
                isActive ? 'sidebar-link-active' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            <Shield className="h-5 w-5 shrink-0" />
            {!collapsed && 'Admin'}
          </NavLink>
        )}
      </nav>
    </motion.aside>
  )
}
