import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSchool } from '../contexts/SchoolContext'

const LOAD_TIMEOUT_MS = 15000
const PAGE_SIZE = 1000

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Loading the dashboard is taking too long. Check your connection and try again.'))
    }, ms)
    promise.then(
      (value) => { clearTimeout(timer); resolve(value) },
      (err) => { clearTimeout(timer); reject(err) }
    )
  })
}

function getTodayString() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// The API returns at most 1000 rows per request, so read in pages
async function fetchAll(makeQuery) {
  const rows = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await makeQuery()
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if ((data ?? []).length < PAGE_SIZE) break
  }
  return rows
}

// Teacher view. Works out, for each assessment and each of this teacher's
// subjects, how many students in that class (and stream) have a saved mark.
async function fetchTeacherProgress(schoolId, termId, userId) {
  const [assessRes, assignments] = await Promise.all([
    supabase
      .from('assessments')
      .select('id, name, deadline, weight')
      .eq('school_id', schoolId)
      .eq('term_id', termId)
      .order('deadline', { ascending: true }),
    fetchAll(() =>
      supabase
        .from('teacher_subject_assignments')
        .select('class_id, stream_id, subject_id, classes(name), streams(name), subjects(name)')
        .eq('school_id', schoolId)
        .eq('teacher_id', userId)
    ),
  ])

  if (assessRes.error) throw assessRes.error
  const assessments = assessRes.data ?? []

  // One entry per class, stream and subject
  const seen = new Set()
  const scope = []
  for (const a of assignments) {
    if (!a.class_id || !a.subject_id) continue
    const key = `${a.class_id}|${a.stream_id ?? ''}|${a.subject_id}`
    if (seen.has(key)) continue
    seen.add(key)
    scope.push(a)
  }

  if (assessments.length === 0 || scope.length === 0) {
    return { assessments, rows: [] }
  }

  const classIds = [...new Set(scope.map((a) => a.class_id))]
  const subjectIds = [...new Set(scope.map((a) => a.subject_id))]

  const [students, marks] = await Promise.all([
    fetchAll(() =>
      supabase
        .from('students')
        .select('id, class_id, stream_id')
        .eq('school_id', schoolId)
        .eq('status', 'active')
        .in('class_id', classIds)
    ),
    fetchAll(() =>
      supabase
        .from('marks')
        .select('student_id, subject_id, assessment_id')
        .eq('school_id', schoolId)
        .eq('term_id', termId)
        .in('subject_id', subjectIds)
    ),
  ])

  const saved = new Set(marks.map((m) => `${m.assessment_id}|${m.subject_id}|${m.student_id}`))

  const rows = []
  for (const asm of assessments) {
    for (const a of scope) {
      const roster = students.filter(
        (s) => s.class_id === a.class_id && (!a.stream_id || s.stream_id === a.stream_id)
      )
      const recorded = roster.filter((s) => saved.has(`${asm.id}|${a.subject_id}|${s.id}`)).length
      rows.push({
        assessment_id: asm.id,
        assessment_name: asm.name,
        deadline: asm.deadline,
        class_id: a.class_id,
        class_name: a.classes?.name ?? '',
        stream_id: a.stream_id ?? null,
        stream_name: a.streams?.name ?? null,
        subject_id: a.subject_id,
        subject_name: a.subjects?.name ?? '',
        expected: roster.length,
        recorded,
        pending: Math.max(0, roster.length - recorded),
      })
    }
  }

  return { assessments, rows }
}

// Adds up a teacher's rows for each assessment, so the assessment cards match the alert
function buildAssessmentTotals(assessments, rows) {
  return assessments.map((asm) => {
    const mine = rows.filter((r) => r.assessment_id === asm.id)
    const subjects = [...new Map(mine.map((r) => [r.subject_id, { id: r.subject_id, name: r.subject_name }])).values()]
    return {
      id: asm.id,
      name: asm.name,
      deadline: asm.deadline,
      weight: asm.weight,
      recorded: mine.reduce((sum, r) => sum + r.recorded, 0),
      totalExpected: mine.reduce((sum, r) => sum + r.expected, 0),
      pending: mine.reduce((sum, r) => sum + r.pending, 0),
      subjects,
    }
  })
}

// Admin view. Counts real student and subject pairs, not capped totals.
async function fetchAdminProgress(schoolId, termId) {
  const [assessRes, assignments, students, marks] = await Promise.all([
    supabase
      .from('assessments')
      .select('id, name, deadline')
      .eq('school_id', schoolId)
      .eq('term_id', termId)
      .order('deadline', { ascending: true }),
    fetchAll(() =>
      supabase
        .from('teacher_subject_assignments')
        .select('class_id, stream_id, subject_id')
        .eq('school_id', schoolId)
    ),
    fetchAll(() =>
      supabase
        .from('students')
        .select('id, class_id, stream_id')
        .eq('school_id', schoolId)
        .eq('status', 'active')
    ),
    fetchAll(() =>
      supabase
        .from('marks')
        .select('student_id, subject_id, assessment_id')
        .eq('school_id', schoolId)
        .eq('term_id', termId)
    ),
  ])

  if (assessRes.error) throw assessRes.error

  const validAssignments = assignments.filter((a) => a.class_id && a.subject_id)

  const expectedPairs = new Set()
  for (const s of students) {
    for (const a of validAssignments) {
      if (a.class_id === s.class_id && (!a.stream_id || a.stream_id === s.stream_id)) {
        expectedPairs.add(`${s.id}|${a.subject_id}`)
      }
    }
  }
  const expected = expectedPairs.size

  const enteredByAssessment = new Map()
  for (const m of marks) {
    const key = `${m.student_id}|${m.subject_id}`
    if (!expectedPairs.has(key)) continue
    if (!enteredByAssessment.has(m.assessment_id)) {
      enteredByAssessment.set(m.assessment_id, new Set())
    }
    enteredByAssessment.get(m.assessment_id).add(key)
  }

  const assessments = (assessRes.data ?? []).map((asm) => {
    const recorded = enteredByAssessment.get(asm.id)?.size ?? 0
    return {
      id: asm.id,
      name: asm.name,
      deadline: asm.deadline,
      expected,
      recorded,
      pending: Math.max(0, expected - recorded),
    }
  })

  return {
    expected,
    subjectCount: new Set(validAssignments.map((a) => a.subject_id)).size,
    assessments,
    totalPending: assessments.reduce((sum, a) => sum + a.pending, 0),
  }
}

async function fetchDashboardStats({ schoolId, role, userId }) {
  const termQuery = supabase
    .from('terms')
    .select('id, name, start_date, end_date, academic_years(name, start_date, end_date)')
    .eq('school_id', schoolId)
    .eq('is_current', true)
    .maybeSingle()

  const statsQuery = supabase.rpc('get_dashboard_stats', {
    p_school_id: schoolId,
    p_today: getTodayString(),
  })

  const [termResult, statsResult] = await Promise.all([termQuery, statsQuery])

  if (termResult.error) throw termResult.error
  if (statsResult.error) throw statsResult.error
  if (!statsResult.data) {
    throw new Error("You don't have access to this school's dashboard.")
  }

  const currentTerm = termResult.data ?? null
  const stats = {
    ...statsResult.data,
    currentTerm,
    marksProgress: null,
    marksError: '',
    teacherRows: [],
    teacherError: '',
  }

  if (!currentTerm?.id) return stats

  if (role === 'admin') {
    try {
      const progress = await fetchAdminProgress(schoolId, currentTerm.id)
      stats.marksProgress = progress

      if (progress.subjectCount > 0 && progress.expected === 0) {
        stats.marksError =
          "Subjects are assigned to teachers, but no active students match those classes and streams. Check each student's class and stream."
      }
    } catch (err) {
      console.error('Marks progress error:', err)
      stats.marksError = 'Could not calculate marks progress. Refresh to try again.'
    }
    return stats
  }

  if (role === 'teacher') {
    try {
      const { assessments, rows } = await fetchTeacherProgress(schoolId, currentTerm.id, userId)
      stats.teacherRows = rows
      stats.assessmentDeadlines = buildAssessmentTotals(assessments, rows)
    } catch (err) {
      console.error('Teacher progress error:', err)
      stats.teacherError = 'Could not check which marks are missing. Refresh to try again.'
      stats.assessmentDeadlines = (stats.assessmentDeadlines ?? []).map((a) => ({
        ...a,
        recorded: null,
        totalExpected: null,
        pending: null,
        subjects: [],
      }))
    }
  }

  return stats
}

export function useDashboardStats() {
  const { currentSchool, currentRole, currentSchoolMembership } = useSchool()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const requestRef = useRef(0)
  const loadedSchoolRef = useRef(null)
  const mountedRef = useRef(true)

  const schoolId = currentSchool?.school?.id
  const userId = currentSchoolMembership?.user_id

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const load = useCallback(() => {
    if (!schoolId) {
      setLoading(false)
      return Promise.resolve()
    }

    // Only the latest request may update state, so a slower response
    // from a previous school can't overwrite the current one.
    const requestId = ++requestRef.current
    const isCurrent = () => mountedRef.current && requestId === requestRef.current

    if (loadedSchoolRef.current !== schoolId) {
      setStats(null)
      loadedSchoolRef.current = schoolId
    }

    setLoading(true)
    setError('')

    return withTimeout(fetchDashboardStats({ schoolId, role: currentRole, userId }), LOAD_TIMEOUT_MS)
      .then((data) => {
        if (isCurrent()) setStats(data)
      })
      .catch((err) => {
        console.error('Dashboard stats error:', err)
        if (isCurrent()) setError(err?.message || 'Could not load dashboard data.')
      })
      .finally(() => {
        if (isCurrent()) setLoading(false)
      })
  }, [schoolId, currentRole, userId])

  useEffect(() => {
    load()
  }, [load])

  return { stats, loading, error, reload: load }
}