import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { clearOfflineCache } from '../lib/offlineCache'

const AuthContext = createContext(null)
const STORAGE_KEY = 'pdt-shule-auth'

// Reads the session saved in the browser, without any network call
function readSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw)
    return saved?.user ? saved : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSavedSession())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    // Ask Supabase to confirm the session. If it can't (offline, slow, or an error),
    // keep the saved session so the user stays signed in and sees their cached data.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          console.warn('Session check failed, using saved session:', error.message)
          return
        }
        if (data?.session) setSession(data.session)
      })
      .catch((err) => {
        console.warn('Session check failed, using saved session:', err)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    // Only a real sign-out clears the user
    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        setSession(null)
        return
      }
      if (newSession) setSession(newSession)
    })

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  const signOut = useCallback(async () => {
    await clearOfflineCache()
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signOut,
    }),
    [session, loading, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}