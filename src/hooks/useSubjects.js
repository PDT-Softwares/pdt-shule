import { useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useSchool } from '../contexts/SchoolContext'
import { useAuth } from '../contexts/AuthContext'
import { useCachedQuery } from './useCachedQuery'
import { cacheKey } from '../lib/offlineCache'

const OFFLINE_WRITE_MESSAGE = 'You are offline. Changes to subjects need an internet connection.'

function requireOnline() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(OFFLINE_WRITE_MESSAGE)
  }
}

// scope 'assigned' (default): subjects shown in dropdowns across the system.
//   - Admin: subjects assigned to at least one teacher in the school.
//   - Teacher or class teacher: only their own assigned subjects.
// scope 'all': every subject in the school. Use this only on the Subjects management page.
export function useSubjects({ scope = 'assigned' } = {}) {
  const { currentSchool, currentRole } = useSchool()
  const { user } = useAuth()

  const schoolId = currentSchool?.school?.id
  const userId = user?.id
  const isAdmin = currentRole === 'admin'
  const showAll = scope === 'all'

  const fetcher = useCallback(async () => {
    if (showAll) {
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
        .eq('school_id', schoolId)
        .order('name', { ascending: true })
      if (error) throw error
      return data ?? []
    }

    let query = supabase
      .from('teacher_subject_assignments')
      .select('subject_id, subjects(id, name, code)')
      .eq('school_id', schoolId)
    if (!isAdmin) query = query.eq('teacher_id', userId)

    const { data, error } = await query
    if (error) throw error

    const unique = new Map()
    for (const row of data ?? []) {
      if (row.subjects?.id && !unique.has(row.subjects.id)) {
        unique.set(row.subjects.id, row.subjects)
      }
    }
    return [...unique.values()].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
  }, [schoolId, userId, isAdmin, showAll])

  const key =
    schoolId && userId
      ? cacheKey(userId, schoolId, `subjects:${scope}:${isAdmin ? 'admin' : 'staff'}`)
      : null

  const { data, loading, error, savedAt, reload } = useCachedQuery({
    key,
    fetcher,
    enabled: !!key,
  })

  // Write functions always work on the full subject list
  async function addSubject({ name, code }) {
    requireOnline()
    const { error: err } = await supabase
      .from('subjects')
      .insert({ school_id: schoolId, name, code: code || null })
    if (err) throw new Error(err.message)
    await reload()
  }

  async function updateSubject(id, patch) {
    requireOnline()
    const { error: err } = await supabase
      .from('subjects')
      .update(patch)
      .eq('id', id)
      .eq('school_id', schoolId)
    if (err) throw new Error(err.message)
    await reload()
  }

  async function deleteSubject(id) {
    requireOnline()
    const { error: err } = await supabase
      .from('subjects')
      .delete()
      .eq('id', id)
      .eq('school_id', schoolId)
    if (err) throw new Error(err.message)
    await reload()
  }

  return {
    subjects: data ?? [],
    loading,
    error,
    savedAt,
    addSubject,
    updateSubject,
    deleteSubject,
    reload,
  }
}