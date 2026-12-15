import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const SchoolContext = createContext(null)

// Platform owner accounts. Kept in one place so it's easy to review.
const PLATFORM_ADMIN_EMAILS = ['wemapeter44@gmail.com']

const STORAGE_KEY = 'pdt_current_school_id'

function readSavedSchoolId() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function saveSchoolId(id) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be blocked (private mode). The app still works without it.
  }
}

export function SchoolProvider({ children }) {
  const { user } = useAuth()

  const [memberships, setMemberships] = useState(null)
  const [currentSchool, setCurrentSchool] = useState(null)
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const userId = user?.id ?? null
  const userEmail = user?.email ?? ''

  useEffect(() => {
    // No user: clear everything so the previous account's school can't show
    if (!userId) {
      setMemberships(null)
      setCurrentSchool(null)
      setIsPlatformAdmin(false)
      setError('')
      setLoading(false)
      return
    }

    let active = true

    async function load() {
      setLoading(true)
      setError('')
      setMemberships(null)
      setCurrentSchool(null)

      const owner = PLATFORM_ADMIN_EMAILS.includes(userEmail.toLowerCase())
      setIsPlatformAdmin(owner)

      // Platform owners manage schools from the admin area, so they don't need a membership
      if (owner) {
        setMemberships([])
        setLoading(false)
        return
      }

      const { data, error: err } = await supabase
        .from('school_members')
        .select('role, class_id, stream_id, schools(id, name, slug, status)')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (!active) return

      // A failed request is not the same as "no school". Show the error instead.
      if (err) {
        console.error('Could not load school memberships:', err)
        setError('We could not load your school. Check your connection and refresh.')
        setMemberships([])
        setLoading(false)
        return
      }

      const list = (data ?? [])
        .filter((m) => m.schools && m.schools.status !== 'suspended')
        .map((m) => ({
          role: m.role,
          class_id: m.class_id,
          stream_id: m.stream_id,
          user_id: userId,
          school: m.schools,
        }))

      setMemberships(list)

      // Only restore a saved school if this account is actually a member of it
      const savedId = readSavedSchoolId()
      const saved = list.find((m) => m.school.id === savedId)
      const chosen = saved ?? list[0] ?? null
      setCurrentSchool(chosen)
      saveSchoolId(chosen?.school.id ?? null)

      setLoading(false)
    }

    load()

    return () => {
      active = false
    }
  }, [userId, userEmail])

  const chooseSchool = useCallback(
    (schoolId) => {
      const found = memberships?.find((m) => m.school.id === schoolId)
      if (!found) return
      setCurrentSchool(found)
      saveSchoolId(schoolId)
    },
    [memberships]
  )

  const value = useMemo(
    () => ({
      memberships,
      currentSchool,
      currentRole: currentSchool?.role ?? null,
      currentSchoolMembership: currentSchool,
      isPlatformAdmin,
      chooseSchool,
      loading,
      error,
    }),
    [memberships, currentSchool, isPlatformAdmin, chooseSchool, loading, error]
  )

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
}

export function useSchool() {
  const ctx = useContext(SchoolContext)
  if (!ctx) throw new Error('useSchool must be used inside SchoolProvider')
  return ctx
}