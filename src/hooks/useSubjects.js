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

// scope 'assigned' (default): subjects that have a teacher assignment.
//   - Admin: every assignment in the school, from all teachers.
//   - Teacher or class teacher: only their own assignments.
// scope 'all': every subject in the school. Use this only on the Subjects management page.
//
// Returns subjectsFor(classId, streamId): the subjects for one class (and stream).
//   - No class chosen: returns [] so dropdowns stay empty until a class is picked.
//   - Stream chosen: includes assignments for that stream, plus whole-class assignments.
//   - No stream chosen: includes every assignment for the class.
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
      return { subjects: data ?? [], assignments: [] }
    }

    let query = supabase
      .from('teacher_subject_assignments')
      .select('class_id, stream_id, subject_id, subjects(id, name, code)')
      .eq('school_id', schoolId)
    if (!isAdmin) query = query.eq('teacher_id', userId)

    const { data, error } = await query
    if (error) throw error

    const assignments = (data ?? [])
      .filter((r) => r.class_id && r.subject_id && r.subjects?.id)
      .map((r) => ({
        class_id: r.class_id,
        stream_id: r.stream_id ?? null,
        subject_id: r.subject_id,
        subject: r.subjects,
      }))

    const unique = new Map()
    for (const a of assignments) {
      if (!unique.has(a.subject_id)) unique.set(a.subject_id, a.subject)
    }
    const subjects = [...unique.values()].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))

    return { subjects, assignments }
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

  const assignments = data?.assignments ?? []

  function subjectsFor(classId, streamId) {
    if (!classId) return []
    const map = new Map()
    for (const a of assignments) {
      if (a.class_id !== classId) continue
      if (streamId && a.stream_id && a.stream_id !== streamId) continue
      if (!map.has(a.subject_id)) map.set(a.subject_id, a.subject)
    }
    return [...map.values()].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
  }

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
    subjects: data?.subjects ?? [],
    assignments,
    subjectsFor,
    loading,
    error,
    savedAt,
    addSubject,
    updateSubject,
    deleteSubject,
    reload,
  }
}