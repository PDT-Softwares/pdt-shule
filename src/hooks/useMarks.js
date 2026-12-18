import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSchool } from '../contexts/SchoolContext'
import { useAuth } from '../contexts/AuthContext'
import { readCache, writeCache, deleteCache, listCacheKeys } from '../lib/offlineCache'

const QUEUE = 'mq'
const SNAP = 'ms'
const CONFLICT = 'mc'
const PAGE = 'mp'

const NETWORK_ERROR = /offline|reach the server|timed out|failed to fetch|network/i

function isOffline() {
  return typeof navigator !== 'undefined' && !navigator.onLine
}

function isNetworkError(err) {
  return isOffline() || NETWORK_ERROR.test(err?.message ?? '')
}

function scopeOf(userId, schoolId) {
  return `${userId}:${schoolId}`
}

function snapKey(s, assessmentId, subjectId, studentId) {
  return `${SNAP}:${s}:${assessmentId}:${subjectId}:${studentId}`
}

function sameScore(a, b) {
  if (a == null && b == null) return true
  if (a == null || b == null) return false
  return Number(a) === Number(b)
}

async function readPending(s) {
  const keys = (await listCacheKeys(`${QUEUE}:${s}:`)).sort()
  const items = []
  for (const key of keys) {
    const entry = await readCache(key)
    if (entry) items.push({ key, ...entry.value })
  }
  return items
}

async function readConflicts(s) {
  const keys = (await listCacheKeys(`${CONFLICT}:${s}:`)).sort()
  const items = []
  for (const key of keys) {
    const entry = await readCache(key)
    if (entry) items.push({ key, ...entry.value })
  }
  return items
}

async function sendMark(item, userId, schoolId, score) {
  const { error } = await supabase
    .from('marks')
    .upsert(
      {
        school_id: schoolId,
        student_id: item.student_id,
        subject_id: item.subject_id,
        term_id: item.term_id,
        assessment_id: item.assessment_id,
        score,
        grade: item.grade ?? null,
        recorded_by: userId,
      },
      { onConflict: 'student_id,subject_id,term_id,assessment_id' }
    )
  if (error) throw error
}

async function syncQueue(userId, schoolId) {
  const s = scopeOf(userId, schoolId)
  const pending = await readPending(s)

  for (const item of pending) {
    const { data: row, error: readErr } = await supabase
      .from('marks')
      .select('score')
      .eq('school_id', schoolId)
      .eq('student_id', item.student_id)
      .eq('subject_id', item.subject_id)
      .eq('term_id', item.term_id)
      .eq('assessment_id', item.assessment_id)
      .maybeSingle()
    if (readErr) throw readErr

    const serverScore = row?.score ?? null
    const mine = item.score ?? null

    if (sameScore(serverScore, mine)) {
      // Already the same on the server
    } else if (sameScore(serverScore, item.base)) {
      await sendMark(item, userId, schoolId, mine)
    } else {
      await writeCache(`${CONFLICT}:${s}:${item.id}`, { ...item, serverScore })
      await deleteCache(item.key)
      continue
    }

    await writeCache(snapKey(s, item.assessment_id, item.subject_id, item.student_id), mine)
    await deleteCache(item.key)
  }
}

let syncing = false
let rerun = false

async function runSyncOnce(userId, schoolId) {
  if (syncing) {
    rerun = true
    return
  }
  if (isOffline()) return
  syncing = true
  try {
    do {
      rerun = false
      await syncQueue(userId, schoolId)
    } while (rerun)
  } finally {
    syncing = false
  }
}

let sequence = 0

export function useMarks() {
  const { currentSchool } = useSchool()
  const { user } = useAuth()

  const schoolId = currentSchool?.school?.id
  const userId = user?.id

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendingCount, setPendingCount] = useState(0)
  const [conflicts, setConflicts] = useState([])

  const refreshStatus = useCallback(async () => {
    if (!userId || !schoolId) return
    const s = scopeOf(userId, schoolId)
    const pending = await readPending(s)
    const found = await readConflicts(s)
    setPendingCount(pending.length)
    setConflicts(found)
  }, [userId, schoolId])

  const syncNow = useCallback(async () => {
    if (!userId || !schoolId) return
    try {
      await runSyncOnce(userId, schoolId)
    } catch (err) {
      if (!isNetworkError(err)) setError(err?.message || 'Some marks could not be sent. Try again.')
    }
    await refreshStatus()
  }, [userId, schoolId, refreshStatus])

  useEffect(() => {
    syncNow()
    window.addEventListener('online', syncNow)
    return () => window.removeEventListener('online', syncNow)
  }, [syncNow])

  const loadMarks = useCallback(
    async ({ classId, streamId, subjectId, termId, assessmentId }) => {
      if (!schoolId || !userId || !classId || !subjectId || !termId || !assessmentId) {
        return { students: [], marksByStudent: {} }
      }

      setLoading(true)
      setError('')

      const s = scopeOf(userId, schoolId)
      const pageKey = `${PAGE}:${s}:${classId}:${streamId || 'all'}:${subjectId}:${termId}:${assessmentId}`

      let page
      try {
        let query = supabase
          .from('students')
          .select('id, full_name, admission_number, streams(name)')
          .eq('school_id', schoolId)
          .eq('class_id', classId)
          .eq('status', 'active')
          .order('admission_number', { ascending: true })
        if (streamId) query = query.eq('stream_id', streamId)

        const { data: studentRows, error: sErr } = await query
        if (sErr) throw sErr

        const studentIds = (studentRows ?? []).map((st) => st.id)
        let serverMarks = {}
        if (studentIds.length > 0) {
          const { data: markRows, error: mErr } = await supabase
            .from('marks')
            .select('id, student_id, score, grade')
            .eq('school_id', schoolId)
            .eq('subject_id', subjectId)
            .eq('term_id', termId)
            .eq('assessment_id', assessmentId)
            .in('student_id', studentIds)
          if (mErr) throw mErr
          serverMarks = Object.fromEntries((markRows ?? []).map((m) => [m.student_id, m]))
        }

        await Promise.all(
          studentIds.map((id) =>
            writeCache(snapKey(s, assessmentId, subjectId, id), serverMarks[id]?.score ?? null)
          )
        )

        page = { students: studentRows ?? [], marksByStudent: serverMarks }
        await writeCache(pageKey, page)
      } catch (err) {
        const cached = await readCache(pageKey)
        if (cached) {
          page = cached.value
        } else {
          page = { students: [], marksByStudent: {} }
          setError(
            isNetworkError(err)
              ? 'You are offline, and these marks have not been saved on this device yet.'
              : err?.message || 'Could not load marks.'
          )
        }
      }

      const marksByStudent = { ...(page.marksByStudent ?? {}) }
      const pending = await readPending(s)
      for (const item of pending) {
        if (item.assessment_id !== assessmentId || item.subject_id !== subjectId || item.term_id !== termId) continue
        if (!(page.students ?? []).some((st) => st.id === item.student_id)) continue
        marksByStudent[item.student_id] = {
          ...(marksByStudent[item.student_id] ?? { student_id: item.student_id }),
          score: item.score,
          grade: item.grade,
          pending: true,
        }
      }

      setLoading(false)
      return { students: page.students ?? [], marksByStudent }
    },
    [schoolId, userId]
  )

  const saveMarks = useCallback(
    async (rows, assessmentId) => {
      if (!schoolId || !userId) throw new Error('No school or user selected')
      if (!rows || rows.length === 0) return

      const s = scopeOf(userId, schoolId)
      const now = Date.now()

      const bases = await Promise.all(
        rows.map((r) => readCache(snapKey(s, assessmentId, r.subject_id, r.student_id)))
      )

      await Promise.all(
        rows.map((r, i) => {
          sequence += 1
          const id = `${String(now).padStart(15, '0')}-${String(sequence).padStart(8, '0')}`
          return writeCache(`${QUEUE}:${s}:${id}`, {
            id,
            student_id: r.student_id,
            subject_id: r.subject_id,
            term_id: r.term_id,
            assessment_id: assessmentId,
            score: r.score ?? null,
            grade: r.grade ?? null,
            base: bases[i]?.value ?? null,
            createdAt: now,
          })
        })
      )

      await syncNow()
    },
    [schoolId, userId, syncNow]
  )

  const resolveConflict = useCallback(
    async (conflictKey, choice) => {
      if (!userId || !schoolId) return
      const entry = await readCache(conflictKey)
      if (!entry) return

      const c = entry.value
      const s = scopeOf(userId, schoolId)
      const snap = snapKey(s, c.assessment_id, c.subject_id, c.student_id)

      if (choice === 'mine') {
        if (isOffline()) throw new Error('You are offline. Connect to the internet to keep your change.')
        await sendMark(c, userId, schoolId, c.score ?? null)
        await writeCache(snap, c.score ?? null)
      } else {
        await writeCache(snap, c.serverScore ?? null)
      }

      await deleteCache(conflictKey)
      await refreshStatus()
    },
    [userId, schoolId, refreshStatus]
  )

  return {
    loading,
    error,
    loadMarks,
    saveMarks,
    pendingCount,
    conflicts: conflicts ?? [],
    resolveConflict,
    syncNow,
  }
}