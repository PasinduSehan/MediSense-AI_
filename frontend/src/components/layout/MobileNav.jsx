import { NavLink } from 'react-router-dom'
import { Home, FileText, Pill, MessageCircle, User } from 'lucide-react'

const items = [
  { to: '/dashboard', icon: Home, label: 'Home' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/assistant', icon: MessageCircle, label: 'AI' },
  { to: '/prescriptions', icon: Pill, label: 'Rx' },
  { to: '/profile', icon: User, label: 'You' },
]

export default function MobileNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 safe-bottom">
      <ul className="flex justify-around py-2">
        {items.map(({ to, icon: Icon, label }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 min-h-[48px] min-w-[56px] justify-center text-xs ${isActive ? 'text-brand-cyan' : 'text-slate-500'}`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
