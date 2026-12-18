import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { clearOfflineCache } from '../lib/offlineCache'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    // Read the saved session. A failed or slow check must NOT sign the user out,
    // so we only keep what Supabase returns and never clear it on error.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          console.warn('Session check failed, keeping saved session:', error.message)
          return
        }
        if (data?.session) setSession(data.session)
      })
      .catch((err) => {
        console.warn('Session check failed, keeping saved session:', err)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    // Only an explicit sign-out or a truly expired session clears the user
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

  // Clears saved school data first, then signs out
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