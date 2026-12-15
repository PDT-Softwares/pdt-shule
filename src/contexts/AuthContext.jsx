import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    // If the session can't be read (for example, no network), treat the user as
    // signed out rather than leaving the whole app on a loading screen.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Could not read session:', error)
        setSession(error ? null : data.session)
      })
      .catch((err) => {
        console.error('Session check failed:', err)
        if (active) setSession(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (active) setSession(newSession)
    })

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  // Throws on failure, so the caller can show a message and stay signed in
  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    // Clear local state straight away so the previous user's pages can't flash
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