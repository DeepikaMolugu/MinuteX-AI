import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { api } from '../lib/api'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('meetmind_theme')
    return saved === 'dark'
  })
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('meetmind_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [systemStatus, setSystemStatus] = useState(null)
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) {
      root.classList.add('dark')
      localStorage.setItem('meetmind_theme', 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem('meetmind_theme', 'light')
    }
  }, [darkMode])

  const refreshSystemStatus = useCallback(async () => {
    try {
      const data = await api.get('/api/system/status')
      setSystemStatus(data)
    } catch {
      setSystemStatus(null)
    }
  }, [])

  useEffect(() => {
    refreshSystemStatus()
  }, [refreshSystemStatus])

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const loginSuccess = useCallback((token, userObj) => {
    localStorage.setItem('meetmind_token', token)
    localStorage.setItem('meetmind_user', JSON.stringify(userObj))
    setUser(userObj)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('meetmind_token')
    localStorage.removeItem('meetmind_user')
    setUser(null)
    addToast('Signed out successfully.', 'info')
  }, [addToast])

  return (
    <AppContext.Provider
      value={{
        darkMode,
        setDarkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        user,
        loginSuccess,
        logout,
        systemStatus,
        refreshSystemStatus,
        notify: addToast,
      }}
    >
      {children}
      {/* Toast Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const styles =
            t.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/90 dark:text-rose-200'
              : t.type === 'info'
              ? 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/90 dark:text-blue-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-200'
          const Icon =
            t.type === 'error' ? AlertTriangle : t.type === 'info' ? Info : CheckCircle2
          return (
            <div
              key={t.id}
              className={`animate-toast-in pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur ${styles}`}
            >
              <Icon className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                className="opacity-60 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
