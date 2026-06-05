import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../hooks/useAuth'
import { useAuthStore } from '../store/authStore'
import { useUiStore } from '../store/uiStore'
import { useHealthStore } from '../store/healthStore'
import { getMe, updateProfile, updateSettings } from '../services/authService'

export default function Profile() {
  const { user } = useAuth()
  const updateUser = useAuthStore((s) => s.updateUser)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const { fontSize, setFontSize, highContrast, setHighContrast, language, setLanguage } = useUiStore()
  const { allergies, medicalHistory, emergencyContacts } = useHealthStore()

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    language: user?.language || 'en',
    medicalConditions: user?.medicalConditions || [],
    allergies: user?.allergies || [],
    emergencyContacts: user?.emergencyContacts || [],
  })
  const [settingsData, setSettingsData] = useState({
    accessibilitySettings: user?.accessibilitySettings || { fontSize: 'medium', highContrast: false },
    notificationSettings: user?.notificationSettings || { email: true, reminders: true, push: false },
    privacySettings: user?.privacySettings || { shareHistory: false },
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)

  useEffect(() => {
    let isMounted = true
    const loadProfile = async () => {
      setLoadingProfile(true)
      try {
        const data = await getMe()
        if (!isMounted) return
        setProfileData({
          name: data?.name || '',
          email: data?.email || '',
          language: data?.language || 'en',
          medicalConditions: data?.medicalConditions || [],
          allergies: data?.allergies || [],
          emergencyContacts: data?.emergencyContacts || [],
        })
        setSettingsData({
          accessibilitySettings: data?.accessibilitySettings || { fontSize: 'medium', highContrast: false },
          notificationSettings: data?.notificationSettings || { email: true, reminders: true, push: false },
          privacySettings: data?.privacySettings || { shareHistory: false },
        })
        setLanguage(data?.language || 'en')
        updateUser(data)
      } catch (error) {
        console.error("Profile load error:", error)
        if (isMounted) {
          // Don't crash - show empty form
          setProfileData({
            name: user?.name || '',
            email: user?.email || '',
            language: user?.language || 'en',
            medicalConditions: user?.medicalConditions || [],
            allergies: user?.allergies || [],
            emergencyContacts: user?.emergencyContacts || [],
          })
          toast.error('Unable to load profile settings')
        }
      } finally {
        if (isMounted) setLoadingProfile(false)
      }
    }

    loadProfile()
    return () => {
      isMounted = false
    }
  }, [])

  const handleSaveProfile = async () => {
    setSavingProfile(true)
    try {
      const res = await updateProfile({
        name: profileData.name,
        language: profileData.language,
        medicalConditions: profileData.medicalConditions,
        allergies: profileData.allergies,
        emergencyContacts: profileData.emergencyContacts,
      })
      updateUser(res.user)
      toast.success('Profile updated successfully')
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message || 'Failed to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      const res = await updateSettings(settingsData)
      updateUser(res.user)
      toast.success('Settings saved successfully')
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message || 'Failed to save settings')
    } finally {
      setSavingSettings(false)
    }
  }

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-4 md:p-8">
        <div className="max-w-2xl mx-auto min-h-[60vh] flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="skeleton-shimmer h-8 w-32 mx-auto rounded-xl" />
            <div className="skeleton-shimmer h-6 w-48 mx-auto rounded-xl" />
            <p className="text-sm text-slate-500">Loading your profile settings...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Profile & Settings</h1>
        
        {profileData && (
          <>
            <section className="glass-panel p-6 space-y-4">
              <h2 className="font-semibold">Account</h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium">Full name</label>
                  <input
                    className="input-field mt-1"
                    value={profileData?.name || ''}
                    onChange={(e) => setProfileData((prev) => ({ ...prev, name: e.target.value }))}
                    aria-label="Name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <input className="input-field mt-1" value={profileData?.email || ''} readOnly aria-label="Email" />
                </div>
              </div>
              <p className="text-sm text-slate-500">Role: {user?.role} · 2FA: {user?.twoFactorEnabled ? 'On' : 'Off (demo)'}</p>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="btn-gradient"
              >
                {savingProfile ? 'Saving profile...' : 'Save profile'}
              </button>
              <button type="button" onClick={() => { logout(); navigate('/') }} className="text-rose-600 font-medium text-sm">
                Sign out
              </button>
            </section>

            <section className="glass-panel p-6">
              <h2 className="font-semibold mb-4">Accessibility</h2>
              <div className="flex gap-2">
                {['small', 'medium', 'large'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setFontSize(s)
                      setSettingsData((prev) => ({
                        ...prev,
                        accessibilitySettings: { ...prev.accessibilitySettings, fontSize: s },
                      }))
                    }}
                    className={`flex-1 min-h-[48px] rounded-xl border capitalize ${fontSize === s ? 'border-brand-cyan bg-cyan-500/10' : ''}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <label className="mt-4 flex items-center gap-3 min-h-[48px]">
                <input
                  type="checkbox"
                  checked={highContrast}
                  onChange={(e) => {
                    setHighContrast(e.target.checked)
                    setSettingsData((prev) => ({
                      ...prev,
                      accessibilitySettings: { ...prev.accessibilitySettings, highContrast: e.target.checked },
                    }))
                  }}
                />
                High contrast mode
              </label>
              <div className="mt-4">
                <label className="text-sm font-medium">Language</label>
                <select
                  value={settingsData?.accessibilitySettings?.language || profileData?.language || 'en'}
                  onChange={(e) => {
                    setProfileData((prev) => ({ ...prev, language: e.target.value }))
                    setSettingsData((prev) => ({
                      ...prev,
                      accessibilitySettings: { ...prev.accessibilitySettings, language: e.target.value },
                    }))
                    setLanguage(e.target.value)
                  }}
                  className="input-field mt-1"
                >
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="btn-gradient mt-4"
              >
                {savingSettings ? 'Saving settings...' : 'Save settings'}
              </button>
            </section>

            <section className="glass-panel p-6">
              <h2 className="font-semibold">Medical profile</h2>
              <p className="text-sm text-slate-500 mt-2">Allergies: {allergies?.length ? allergies.join(', ') : 'None added'}</p>
              <p className="text-sm text-slate-500">Emergency contacts: {emergencyContacts?.length || 0}</p>
              <p className="text-sm text-slate-500">History entries: {medicalHistory?.length || 0}</p>
            </section>

            <section className="glass-panel p-6">
              <h2 className="font-semibold">Notifications</h2>
              <label className="flex items-center gap-3 mt-3 min-h-[48px]">
                <input
                  type="checkbox"
                  checked={settingsData?.notificationSettings?.email || false}
                  onChange={(e) => setSettingsData((prev) => ({
                    ...prev,
                    notificationSettings: { ...prev.notificationSettings, email: e.target.checked },
                  }))}
                />
                Email weekly health report
              </label>
              <label className="flex items-center gap-3 min-h-[48px]">
                <input
                  type="checkbox"
                  checked={settingsData?.notificationSettings?.reminders || false}
                  onChange={(e) => setSettingsData((prev) => ({
                    ...prev,
                    notificationSettings: { ...prev.notificationSettings, reminders: e.target.checked },
                  }))}
                />
                Medicine reminders
              </label>
              <label className="flex items-center gap-3 min-h-[48px]">
                <input
                  type="checkbox"
                  checked={settingsData?.notificationSettings?.push || false}
                  onChange={(e) => setSettingsData((prev) => ({
                    ...prev,
                    notificationSettings: { ...prev.notificationSettings, push: e.target.checked },
                  }))}
                />
                Push notifications (PWA)
              </label>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
