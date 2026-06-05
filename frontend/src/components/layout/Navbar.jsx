import { Link, NavLink } from 'react-router-dom'
import { Activity, HelpCircle, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/reports', label: 'History' },
  { to: '/profile', label: 'Profile' },
]

export default function Navbar({ onHelpClick }) {
  const { darkMode, toggleDarkMode } = useTheme()

  return (
    <header className="sticky top-0 z-40 no-print border-b border-white/50 bg-white/80 backdrop-blur-lg dark:border-slate-700/50 dark:bg-slate-900/80">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6"
        aria-label="Main navigation"
      >
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-medical-blue"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-medical-blue to-medical-teal text-white shadow-md">
            <Activity className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg font-bold text-slate-800 dark:text-white">
            MediSense <span className="text-medical-teal">AI</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `min-h-touch rounded-lg px-4 py-2 font-medium transition ${
                  isActive
                    ? 'bg-medical-blue/10 text-medical-blue'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onHelpClick}
            className="btn-secondary hidden !min-h-10 !min-w-auto !py-2 sm:inline-flex"
          >
            <HelpCircle className="h-4 w-4" aria-hidden />
            Help
          </button>
        </div>
      </nav>
    </header>
  )
}
