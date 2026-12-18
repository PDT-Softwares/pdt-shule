import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TrendingUp, Save, CloudOff, AlertTriangle } from 'lucide-react'
import { useMarks } from '../hooks/useMarks'
import { useClasses } from '../hooks/useClasses'
import { useSubjects } from '../hooks/useSubjects'
import { useTerms } from '../hooks/useTerms'
import { useAssessments } from '../hooks/useAssessments'
import { useSchool } from '../contexts/SchoolContext'
import { supabase } from '../lib/supabase'
import { CBC_LEVELS, levelFor } from '../lib/assessmentUtils'
import PageFooter from '../components/PageFooter'

const css = `
  .mk-header { margin-bottom: 20px; }
  .mk-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .mk-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .mk-hint {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px; font-size: 13px;
    background: var(--surface-2); border: 1px solid var(--border); color: var(--text-muted);
  }
  .mk-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px; font-size: 13px;
    font-weight: 600; line-height: 1.5; word-break: break-word;
  }
  .mk-banner.is-error { background: var(--danger-soft); color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.3); }
  .mk-banner.is-info { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
  .mk-conflicts { padding: 16px; margin-bottom: 16px; }
  .mk-conflict-row {
    display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
    padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 13px;
  }
  .mk-conflict-row:last-child { border-bottom: none; }
  .mk-conflict-actions { display: flex; gap: 6px; flex-wrap: wrap; }
  .mk-btn { border-radius: 999px; padding: 6px 12px; font-size: 12px; }
  .mk-filters {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px; align-items: end; padding: 16px; margin-bottom: 16px;
  }
  .mk-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    font-size: 16px; box-sizing: border-box;
  }
  .mk-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .mk-input:disabled { opacity: 0.6; cursor: not-allowed; }
  .mk-caption {
    display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700;
    letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted);
  }
  .mk-stat { padding: 16px; }
  .mk-stat-label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-muted); }
  .mk-stat-value { font-size: 28px; font-weight: 800; margin-top: 4px; }
  .mk-score { width: 100px; height: 40px; border-radius: 999px; text-align: center; font-weight: 600; }
  .mk-save-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  .mk-badge-level { font-weight: 800; }
  .mk-mobile { display: none; }
  @media (max-width: 768px) {
    .mk-title { font-size: 22px; }
    .mk-table { display: none; }
    .mk-mobile { display: block; }
  }
`

export default function Marks() {
  const { classes } = useClasses()
  const { subjects } = useSubjects()
  const { terms } = useTerms()
  const { assessments } = useAssessments()
  const { currentSchool, currentRole, currentSchoolMembership } = useSchool()
  const marksHook = useMarks() ?? {}
  const {
    loading = false,
    error = '',
    loadMarks,
    saveMarks,
    resolveConflict,
  } = marksHook
  const pendingCount = marksHook.pendingCount ?? 0
  const conflicts = Array.isArray(marksHook.conflicts) ? marksHook.conflicts : []
  const [searchParams] = useSearchParams()

  const schoolId = currentSchool?.school?.id
  const userId = currentSchoolMembership?.user_id
  const isAdmin = currentRole === 'admin'
  const isTeacher = currentRole === 'teacher'
  const isClassTeacher = currentRole === 'classteacher'

  // Opened from the Assessments page with a term and period already chosen
  const [classId, setClassId] = useState('')
  const [streamId, setStreamId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [termId, setTermId] = useState(() => searchParams.get('term') || '')
  const [assessmentId, setAssessmentId] = useState(() => searchParams.get('assessment') || '')

  const [streams, setStreams] = useState([])
  const [students, setStudents] = useState([])
  const [values, setValues] = useState({})
  const [busy, setBusy] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [conflictBusy, setConflictBusy] = useState('')
  const [teacherAssignments, setTeacherAssignments] = useState([])

  // Subjects and classes this teacher is assigned to
  useEffect(() => {
    async function load() {
      if (!userId || !schoolId) return
      const { data } = await supabase
        .from('teacher_subject_assignments')
        .select('class_id, stream_id, subject_id, classes(id, name), streams(id, name), subjects(id, name)')
        .eq('teacher_id', userId)
        .eq('school_id', schoolId)
      setTeacherAssignments(data ?? [])
    }
    load()
  }, [userId, schoolId])

  const teacherClasses = useMemo(() => {
    if (isAdmin) return classes ?? []
    const unique = {}
    for (const a of teacherAssignments) {
      if (a.classes?.id && !unique[a.classes.id]) unique[a.classes.id] = a.classes
    }
    return Object.values(unique)
  }, [isAdmin, classes, teacherAssignments])

  const teacherSubjects = useMemo(() => {
    if (isAdmin) return subjects ?? []
    const unique = {}
    for (const a of teacherAssignments) {
      if (a.subjects?.id && !unique[a.subjects.id]) unique[a.subjects.id] = a.subjects
    }
    return Object.values(unique)
  }, [isAdmin, subjects, teacherAssignments])

  // Class teacher is locked to their own class and stream
  useEffect(() => {
    if (isClassTeacher && currentSchoolMembership) {
      setClassId(currentSchoolMembership.class_id || '')
      setStreamId(currentSchoolMembership.stream_id || '')
    }
  }, [isClassTeacher, currentSchoolMembership])

  // Streams for the chosen class
  useEffect(() => {
    async function load() {
      if (!schoolId || !classId) {
        setStreams([])
        return
      }
      const { data } = await supabase
        .from('streams')
        .select('id, name, class_id')
        .eq('school_id', schoolId)
        .eq('class_id', classId)
        .order('name')
      setStreams(data ?? [])
    }
    load()
  }, [schoolId, classId])

  const currentAssessments = useMemo(
    () => (assessments ?? []).filter((a) => a.term_id === termId),
    [assessments, termId]
  )

  // Load the students and their saved marks whenever the selection changes
  useEffect(() => {
    async function run() {
      setSaveMsg('')
      if (!classId || !subjectId || !termId || !assessmentId || !loadMarks) {
        setStudents([])
        setValues({})
        return
      }
      const result = await loadMarks({ classId, streamId, subjectId, termId, assessmentId })
      setStudents(result?.students ?? [])
      const initial = {}
      for (const s of result?.students ?? []) {
        const existing = result?.marksByStudent?.[s.id]
        initial[s.id] = existing?.score != null ? String(existing.score) : ''
      }
      setValues(initial)
    }
    run()
  }, [classId, streamId, subjectId, termId, assessmentId, loadMarks])

  const stats = useMemo(() => {
    const entered = students.filter((s) => values[s.id] !== '' && values[s.id] != null)
    const scores = entered.map((s) => Number(values[s.id])).filter((n) => !isNaN(n))
    if (scores.length === 0) return null
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    const dist = {}
    for (const l of CBC_LEVELS) dist[l.level] = 0
    for (const s of entered) {
      const l = levelFor(values[s.id])
      if (l) dist[l.level] = (dist[l.level] ?? 0) + 1
    }
    return {
      avg,
      highest: Math.max(...scores),
      lowest: Math.min(...scores),
      count: scores.length,
      total: students.length,
      dist,
    }
  }, [students, values])

  async function handleSave() {
    if (!classId || !subjectId || !termId || !assessmentId) return
    setBusy(true)
    setSaveMsg('')
    try {
      const rows = students
        .filter((s) => values[s.id] !== '' && values[s.id] != null)
        .map((s) => {
          const score = Number(values[s.id])
          const l = levelFor(score)
          return {
            student_id: s.id,
            subject_id: subjectId,
            term_id: termId,
            assessment_id: assessmentId,
            score,
            grade: l?.level ?? '',
          }
        })
      if (rows.length === 0) {
        setSaveMsg('Nothing to save.')
        setBusy(false)
        return
      }
      await saveMarks(rows, assessmentId)
      setSaveMsg(`Saved ${rows.length} mark${rows.length === 1 ? '' : 's'}.`)
    } catch (err) {
      setSaveMsg('Error: ' + err.message)
    }
    setBusy(false)
  }

  async function handleConflict(conflict, choice) {
    setConflictBusy(conflict.key)
    try {
      await resolveConflict(conflict.key, choice)
      const result = await loadMarks({ classId, streamId, subjectId, termId, assessmentId })
      setStudents(result?.students ?? [])
      const next = {}
      for (const s of result?.students ?? []) {
        const existing = result?.marksByStudent?.[s.id]
        next[s.id] = existing?.score != null ? String(existing.score) : ''
      }
      setValues(next)
    } catch (err) {
      setSaveMsg('Error: ' + err.message)
    }
    setConflictBusy('')
  }

  const studentName = (id) => students.find((s) => s.id === id)?.full_name ?? 'Student'
  const canEnter = classId && subjectId && termId && assessmentId
  const selectedAssessment = (assessments ?? []).find((a) => a.id === assessmentId)

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{css}</style>

      <header className="mk-header">
        <h1 className="mk-title">Marks entry</h1>
        <p className="mk-sub">
          {selectedAssessment
            ? `Recording scores for ${selectedAssessment.name}.`
            : 'Record scores for the assessment periods set up on the Assessments page.'}
        </p>
      </header>

      {pendingCount > 0 && (
        <p className="mk-banner is-info" role="status">
          <CloudOff size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
          {pendingCount} {pendingCount === 1 ? 'change is' : 'changes are'} saved on this device and waiting to send.
        </p>
      )}

      {conflicts.length > 0 && (
        <section className="ui-card mk-conflicts" aria-label="Mark conflicts">
          <h2 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} aria-hidden="true" /> Marks that need a decision
          </h2>
          <p className="muted" style={{ margin: '0 0 8px', fontSize: 13 }}>
            Someone else changed these marks while you were offline. Choose which score to keep.
          </p>
          {conflicts.map((c) => (
            <div key={c.key} className="mk-conflict-row">
              <div>
                <strong>{studentName(c.student_id)}</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  Your score: {c.score ?? '—'} · Current score: {c.serverScore ?? '—'}
                </div>
              </div>
              <div className="mk-conflict-actions">
                <button
                  type="button"
                  className="primary mk-btn"
                  disabled={conflictBusy === c.key}
                  onClick={() => handleConflict(c, 'mine')}
                >
                  Keep mine
                </button>
                <button
                  type="button"
                  className="mk-btn"
                  disabled={conflictBusy === c.key}
                  onClick={() => handleConflict(c, 'server')}
                >
                  Use current
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="ui-card mk-filters" aria-label="Choose marks to enter">
        {isAdmin || isTeacher ? (
          <div>
            <label htmlFor="mk-class" className="mk-caption">Class</label>
            <select
              id="mk-class"
              className="mk-input"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value)
                setStreamId('')
              }}
            >
              <option value="">Pick a class</option>
              {teacherClasses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label htmlFor="mk-class-ro" className="mk-caption">Class</label>
            <input
              id="mk-class-ro"
              className="mk-input"
              value={(classes ?? []).find((c) => c.id === currentSchoolMembership?.class_id)?.name || '—'}
              disabled
            />
          </div>
        )}

        {(isAdmin || isTeacher) && classId && streams.length > 0 && (
          <div>
            <label htmlFor="mk-stream" className="mk-caption">Stream</label>
            <select id="mk-stream" className="mk-input" value={streamId} onChange={(e) => setStreamId(e.target.value)}>
              <option value="">All streams</option>
              {streams.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="mk-subject" className="mk-caption">Subject</label>
          <select id="mk-subject" className="mk-input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">Pick a subject</option>
            {teacherSubjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mk-term" className="mk-caption">Term</label>
          <select
            id="mk-term"
            className="mk-input"
            value={termId}
            onChange={(e) => {
              setTermId(e.target.value)
              setAssessmentId('')
            }}
          >
            <option value="">Pick a term</option>
            {(terms ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.academic_years?.name ? `${t.academic_years.name} — ` : ''}{t.name}{t.is_current ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </div>

        {termId && (
          <div>
            <label htmlFor="mk-assessment" className="mk-caption">Assessment period</label>
            <select
              id="mk-assessment"
              className="mk-input"
              value={assessmentId}
              onChange={(e) => setAssessmentId(e.target.value)}
            >
              <option value="">Pick a period</option>
              {currentAssessments.length === 0 ? (
                <option value="" disabled>No periods for this term. Set them up on Assessments.</option>
              ) : (
                currentAssessments.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))
              )}
            </select>
          </div>
        )}
      </section>

      {error && <p className="mk-banner is-error" role="alert">{error}</p>}
      {!canEnter && <p className="mk-hint">Pick a class, subject, term and assessment period to start entering marks.</p>}
      {canEnter && loading && <p className="muted">Loading students…</p>}
      {canEnter && !loading && students.length === 0 && <p className="muted">No active students found.</p>}

      {canEnter && !loading && students.length > 0 && (
        <>
          {stats && (
            <div className="dash-grid" style={{ marginBottom: 20 }}>
              <div className="dash-col-3 ui-card mk-stat"><div className="mk-stat-label">Average</div><div className="mk-stat-value">{stats.avg.toFixed(1)}</div></div>
              <div className="dash-col-3 ui-card mk-stat"><div className="mk-stat-label">Highest</div><div className="mk-stat-value" style={{ color: 'var(--success)' }}>{stats.highest}</div></div>
              <div className="dash-col-3 ui-card mk-stat"><div className="mk-stat-label">Lowest</div><div className="mk-stat-value" style={{ color: 'var(--warning)' }}>{stats.lowest}</div></div>
              <div className="dash-col-3 ui-card mk-stat"><div className="mk-stat-label">Recorded</div><div className="mk-stat-value">{stats.count} <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>/ {stats.total}</span></div></div>
            </div>
          )}

          {stats && (
            <div className="ui-card" style={{ marginBottom: 20, padding: 18 }}>
              <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                <TrendingUp size={16} aria-hidden="true" /> Performance distribution
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {CBC_LEVELS.map((l) => {
                  const count = stats.dist[l.level] ?? 0
                  const pct = stats.count ? (count / stats.count) * 100 : 0
                  return (
                    <div key={l.level} style={{ flex: '1 1 100px', minWidth: 100 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, color: l.color }}>{l.level}</span>
                        <span className="muted" style={{ fontSize: 12 }}>{count}</span>
                      </div>
                      <div style={{ height: 8, background: 'var(--surface-2)', borderRadius: 6, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: l.color }} />
                      </div>
                      <div className="muted" style={{ fontSize: 10, marginTop: 4 }}>{l.remark}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="ui-card mk-table" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>Adm. No</th>
                  <th>Name</th>
                  <th>Stream</th>
                  <th style={{ width: 140 }}>Score</th>
                  <th style={{ width: 100 }}>Level</th>
                  <th>Remark</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const v = values[s.id] ?? ''
                  const l = v === '' ? null : levelFor(v)
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 600 }}>{s.admission_number}</td>
                      <td>{s.full_name}</td>
                      <td>{s.streams?.name ?? '—'}</td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={v}
                          aria-label={`Score for ${s.full_name}`}
                          className="mk-score"
                          onChange={(e) => setValues({ ...values, [s.id]: e.target.value })}
                        />
                      </td>
                      <td>{l ? <span className="badge badge-muted mk-badge-level" style={{ color: l.color }}>{l.level}</span> : '—'}</td>
                      <td className="muted" style={{ fontSize: 12 }}>{l ? l.remark : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mk-mobile" style={{ marginBottom: 16 }}>
            {students.map((s) => {
              const v = values[s.id] ?? ''
              const l = v === '' ? null : levelFor(v)
              return (
                <div key={s.id} className="ui-card" style={{ padding: 16, marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{s.full_name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {s.admission_number}{s.streams?.name ? ` · ${s.streams.name}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        value={v}
                        aria-label={`Score for ${s.full_name}`}
                        placeholder="Score"
                        className="mk-score"
                        onChange={(e) => setValues({ ...values, [s.id]: e.target.value })}
                      />
                      {l && <span className="badge badge-muted mk-badge-level" style={{ color: l.color }}>{l.level} · {l.remark}</span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mk-save-row">
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className="primary"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <Save size={16} aria-hidden="true" /> {busy ? 'Saving…' : 'Save marks'}
            </button>
            {saveMsg && <span className="muted">{saveMsg}</span>}
          </div>
        </>
      )}

      <PageFooter />
    </div>
  )
}