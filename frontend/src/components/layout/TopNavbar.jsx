import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Menu, Moon, Search, Sun, Settings, LogOut, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useUiStore } from '../../store/uiStore'
import { useAuth } from '../../hooks/useAuth'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../services/api'

export default function TopNavbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { darkMode, toggleDarkMode, setSidebarCollapsed, sidebarCollapsed } = useUiStore()
  
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const loadNotifications = async () => {
    try {
      const data = await getNotifications()
      setNotifications(data)
      setUnreadCount(data.filter(n => !n.read).length)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    loadNotifications()
    // Check notifications every 30s
    const interval = setInterval(loadNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead()
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      setUnreadCount(0)
      toast.success("All notifications marked read")
    } catch (err) {
      toast.error("Failed to mark notifications read")
    }
  }

  const handleMarkOneRead = async (id) => {
    try {
      await markNotificationRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-slate-200/60 bg-white/60 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/60 md:px-6">
      <button
        type="button"
        className="hidden lg:flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        aria-label="Toggle sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex flex-1 items-center gap-2 rounded-xl bg-slate-100/80 px-4 py-2 dark:bg-slate-800/80 max-w-xl">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="search"
          placeholder="Search reports, medicines..."
          className="flex-1 bg-transparent text-sm outline-none"
          aria-label="Search"
        />
      </div>
      
      {/* Dark/Light Theme Button */}
      <button
        type="button"
        onClick={toggleDarkMode}
        className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
        aria-label="Toggle theme"
      >
        {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      {/* Notification bell dropdown */}
      <div className="relative">
        <button 
          type="button" 
          onClick={() => { setShowNotifications(!showNotifications); setShowProfileMenu(false); }}
          className="relative min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800" 
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-rose-500" />
          )}
        </button>

        {showNotifications && (
          <div className="absolute right-0 mt-2 w-80 glass-panel p-4 z-50 bg-white dark:bg-slate-900 shadow-xl max-h-[400px] overflow-y-auto">
            <div className="flex items-center justify-between border-b dark:border-slate-800 pb-2 mb-3">
              <span className="font-bold text-sm">Notifications ({unreadCount})</span>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllRead} className="text-xs text-blue-600 dark:text-cyan-400 hover:underline font-semibold">
                  Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No notifications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 10).map((note) => {
                  return (
                    <div 
                      key={note.id}
                      onClick={() => handleMarkOneRead(note.id)}
                      className={`p-2.5 rounded-xl text-xs cursor-pointer transition border ${
                        note.read 
                          ? 'border-slate-50 dark:border-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800' 
                          : 'border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-bold text-slate-800 dark:text-slate-200">{note.title}</span>
                        {!note.read && <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 shrink-0 mt-1" />}
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">{note.message}</p>
                      <span className="text-[10px] text-slate-400 block mt-1.5">{new Date(note.createdAt).toLocaleDateString()}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* User profile dropdown settings menu */}
      <div className="relative">
        <button 
          onClick={() => { setShowProfileMenu(!showProfileMenu); setShowNotifications(false); }}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600/10 to-cyan-500/10 px-3 py-2 text-left cursor-pointer hover:opacity-90 transition min-h-[48px]"
        >
          {user?.avatar ? (
            <img src={user.avatar.startsWith('/') ? `${import.meta.env.VITE_API_URL || '/api'}${user.avatar}` : user.avatar} alt="Avatar" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <div className="h-8 w-8 rounded-full premium-gradient flex items-center justify-center text-white text-sm font-bold">
              {user?.name?.[0] || 'U'}
            </div>
          )}
          <span className="hidden md:block text-sm font-medium">{user?.name}</span>
        </button>

        {showProfileMenu && (
          <div className="absolute right-0 mt-2 w-48 glass-panel p-2 z-50 bg-white dark:bg-slate-900 shadow-xl">
            <div className="px-3 py-2 border-b dark:border-slate-800 text-xs">
              <p className="font-bold truncate text-slate-850 dark:text-slate-200">{user?.name}</p>
              <p className="text-slate-400 truncate mt-0.5">{user?.email}</p>
            </div>
            
            <Link 
              to="/profile" 
              onClick={() => setShowProfileMenu(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition font-medium mt-1"
            >
              <Settings className="h-4 w-4" /> Profile Settings
            </Link>
            
            <button 
              onClick={() => { logout(); navigate('/'); }}
              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition font-medium"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
