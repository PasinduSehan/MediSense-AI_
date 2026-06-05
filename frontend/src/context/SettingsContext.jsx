import { createContext, useContext, useEffect, useState } from 'react'

const SettingsContext = createContext(null)

const FONT_CLASSES = { small: 'font-small', medium: 'font-medium', large: 'font-large' }

export function SettingsProvider({ children }) {
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('medisense_font_size') || 'medium')
  const [highContrast, setHighContrast] = useState(
    () => localStorage.getItem('medisense_high_contrast') === 'true'
  )
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('medisense_user')
    return saved ? JSON.parse(saved) : { name: 'Demo User', email: 'demo@medisense.ai' }
  })

  useEffect(() => {
    document.body.classList.remove('font-small', 'font-medium', 'font-large')
    document.body.classList.add(FONT_CLASSES[fontSize] || 'font-medium')
    localStorage.setItem('medisense_font_size', fontSize)
  }, [fontSize])

  useEffect(() => {
    document.body.classList.toggle('high-contrast', highContrast)
    localStorage.setItem('medisense_high_contrast', String(highContrast))
  }, [highContrast])

  useEffect(() => {
    localStorage.setItem('medisense_user', JSON.stringify(user))
  }, [user])

  return (
    <SettingsContext.Provider
      value={{
        fontSize,
        setFontSize,
        highContrast,
        setHighContrast,
        user,
        setUser,
      }}
    >
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider')
  return ctx
}
