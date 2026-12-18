import { useEffect, useMemo, useState } from 'react'
import { Printer, Sparkles, Loader2, User, AlertTriangle, CheckCircle, FileText, Send } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useClasses } from '../hooks/useClasses'
import { useTerms } from '../hooks/useTerms'
import { useAssessments } from '../hooks/useAssessments'
import { useSchool } from '../contexts/SchoolContext'
import { levelFor } from '../lib/assessmentUtils'
import { generateReportComments } from '../lib/reportComments'
import PageFooter from '../components/PageFooter'
import ReportRelease from '../components/ReportRelease'

const reportsCss = `
  .rp-banner { margin: 0 0 16px; padding: 14px 16px; border-radius: 12px; display: flex; align-items: flex-start; gap: 12px; }
  .rp-banner-title { font-size: 15px; font-weight: 700; margin: 0; }
  .rp-banner-sub { font-size: 13px; color: var(--text-muted); margin: 4px 0 0; line-height: 1.5; }
  .rp-missing-list { margin: 10px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
  .rp-missing-list li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 10px; border-radius: 8px; background: var(--surface); border: 1px solid var(--border); }
  .rp-strip { margin-bottom: 12px; padding: 10px 12px; border-radius: 8px; background: var(--warning-soft); border: 1px solid rgba(245, 158, 11, 0.35); font-size: 12px; line-height: 1.5; }
  .rp-notice { margin: 0 0 16px; padding: 12px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; background: var(--danger-soft); color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.3); }
  .rp-btn-disabled { opacity: 0.5; cursor: not-allowed; }
  .rp-foot { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .rp-foot-hint { font-size: 12px; color: var(--text-muted); }
`

function PerformanceGraph({ studentData, classData, assessment }) {
  if (!assessment) return null
  const width = 400, height = 160
  const padding = { top: 24, right: 20, bottom: 40, left: 40 }
  const chartH = height - padding.top - padding.bottom
  const barW = 60
  const studentScore = studentData ?? 0
  const classScore = classData ?? 0
  const studentH = (Math.max(0, Math.min(100, studentScore)) / 100) * chartH
  const classH = (Math.max(0, Math.min(100, classScore)) / 100) * chartH
  const studentX = width / 2 - barW - 10, classX = width / 2 + 10
  const studentY = padding.top + chartH - studentH
  const classY = padding.top + chartH - classH
  const lvl = levelFor(studentScore)
  return (
    <div className="rc-graph">
      <div className="rc-label">Performance: {assessment.name}</div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
        {[0, 25, 50, 75, 100].map((v) => {
          const y = padding.top + chartH - (v / 100) * chartH
          return (
            <g key={v}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="3 3" />
              <text x={padding.left - 6} y={y + 4} textAnchor="end" fontSize="9" fill="currentColor" opacity="0.6">{v}</text>
            </g>
          )
        })}
        <rect x={studentX} y={studentY} width={barW} height={studentH} fill={lvl?.color ?? '#2563eb'} rx="2" />
        <text x={studentX + barW / 2} y={studentY - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">{studentScore.toFixed(0)}</text>
        <text x={studentX + barW / 2} y={padding.top + chartH + 16} textAnchor="middle" fontSize="10" fill="currentColor" fontWeight="600">You</text>
        <rect x={classX} y={classY} width={barW} height={classH} fill="#94a3b8" rx="2" opacity="0.7" />
        <text x={classX + barW / 2} y={classY - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">{classScore.toFixed(0)}</text>
        <text x={classX + barW / 2} y={padding.top + chartH + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">Class Mean</text>
        <line x1={padding.left} x2={width - padding.right} y1={padding.top + chartH} y2={padding.top + chartH} stroke="currentColor" strokeWidth="1" opacity="0.5" />
      </svg>
    </div>
  )
}

export default function Reports() {
  const { classes } = useClasses()
  const { terms } = useTerms()
  const { assessments } = useAssessments()
  const { currentSchool, currentRole, currentSchoolMembership } = useSchool()

  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'
  const isClassTeacher = currentRole === 'classteacher'

  const [classId, setClassId] = useState('')
  const [streamId, setStreamId] = useState('')
  const [termId, setTermId] = useState('')
  const [assessmentId, setAssessmentId] = useState('')
  const [studentFilter, setStudentFilter] = useState('all')

  const [streams, setStreams] = useState([])
  const [students, setStudents] = useState([])
  const [assignments, setAssignments] = useState([])
  const [marksByStudent, setMarksByStudent] = useState({})
  const [releasedIds, setReleasedIds] = useState(() => new Set())
  const [loading, setLoading] = useState(false)
  const [releasing, setReleasing] = useState(false)
  const [error, setError] = useState('')
  const [printNotice, setPrintNotice] = useState('')

  const [comments, setComments] = useState({})
  const [commentsBusy, setCommentsBusy] = useState(false)
  const [commentsError, setCommentsError] = useState('')

  useEffect(() => {
    if (isClassTeacher && currentSchoolMembership) {
      setClassId(currentSchoolMembership.class_id || '')
      setStreamId(currentSchoolMembership.stream_id || '')
    }
  }, [isClassTeacher, currentSchoolMembership])

  const currentAssessments = useMemo(
    () => assessments.filter((a) => a.term_id === termId),
    [assessments, termId]
  )
  const selectedAssessment = currentAssessments.find((a) => a.id === assessmentId)
  const termObj = terms.find((t) => t.id === termId)

  // Streams for the chosen class
  useEffect(() => {
    if (!schoolId || !classId) {
      setStreams([])
      return
    }
    let cancelled = false
    supabase
      .from('streams')
      .select('id, name')
      .eq('school_id', schoolId)
      .eq('class_id', classId)
      .order('name', { ascending: true })
      .then(({ data }) => {
        if (!cancelled) setStreams(data ?? [])
      })
    return () => {
      cancelled = true
    }
  }, [schoolId, classId])

  // Students, subject assignments, marks, and which reports are already released
  useEffect(() => {
    if (!schoolId || !classId || !termId || !assessmentId) {
      setStudents([])
      setAssignments([])
      setMarksByStudent({})
      setReleasedIds(new Set())
      setComments({})
      setError('')
      return
    }

    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      setComments({})
      setStudentFilter('all')
      setPrintNotice('')

      let studentQuery = supabase
        .from('students')
        .select('id, full_name, admission_number, class_id, stream_id, streams(name)')
        .eq('school_id', schoolId)
        .eq('class_id', classId)
        .eq('status', 'active')
        .order('admission_number', { ascending: true })
      if (streamId) studentQuery = studentQuery.eq('stream_id', streamId)

      const [stuRes, asgRes] = await Promise.all([
        studentQuery,
        supabase
          .from('teacher_subject_assignments')
          .select('stream_id, subject_id, subjects(id, name)')
          .eq('school_id', schoolId)
          .eq('class_id', classId),
      ])
      if (cancelled) return

      if (stuRes.error || asgRes.error) {
        setError((stuRes.error || asgRes.error).message)
        setLoading(false)
        return
      }

      const stu = stuRes.data ?? []
      setStudents(stu)
      setAssignments(
        (asgRes.data ?? [])
          .filter((a) => a.subject_id && a.subjects?.id)
          .map((a) => ({
            stream_id: a.stream_id ?? null,
            subject_id: a.subject_id,
            subject_name: a.subjects.name,
          }))
      )

      if (stu.length === 0) {
        setMarksByStudent({})
        setReleasedIds(new Set())
        setLoading(false)
        return
      }

      const studentIds = stu.map((s) => s.id)

      const [mkRes, relRes] = await Promise.all([
        supabase
          .from('marks')
          .select('student_id, score, grade, subject_id, subjects(id, name)')
          .eq('school_id', schoolId)
          .eq('term_id', termId)
          .eq('assessment_id', assessmentId)
          .in('student_id', studentIds),
        supabase
          .from('report_releases')
          .select('student_id')
          .eq('assessment_id', assessmentId)
          .in('student_id', studentIds),
      ])
      if (cancelled) return

      if (mkRes.error || relRes.error) {
        setError((mkRes.error || relRes.error).message)
        setLoading(false)
        return
      }

      const byStudent = {}
      for (const m of mkRes.data ?? []) {
        if (!byStudent[m.student_id]) byStudent[m.student_id] = []
        byStudent[m.student_id].push(m)
      }
      setMarksByStudent(byStudent)
      setReleasedIds(new Set((relRes.data ?? []).map((r) => r.student_id)))
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [schoolId, classId, streamId, termId, assessmentId])

  // Each student's subjects: class assignments, narrowed to their stream where one is set
  const subjectsFor = useMemo(() => {
    const out = {}
    for (const s of students) {
      const map = new Map()
      for (const a of assignments) {
        if (a.stream_id && a.stream_id !== s.stream_id) continue
        if (!map.has(a.subject_id)) map.set(a.subject_id, { id: a.subject_id, name: a.subject_name })
      }
      out[s.id] = [...map.values()].sort((x, y) => x.name.localeCompare(y.name))
    }
    return out
  }, [students, assignments])

  function marksFor(student) {
    const ids = new Set((subjectsFor[student.id] ?? []).map((x) => x.id))
    return (marksByStudent[student.id] ?? []).filter((m) => ids.has(m.subject_id))
  }

  // Every student must have a mark for every subject assigned to them
  const audit = useMemo(() => {
    const perStudent = {}
    const missingBySubject = new Map()
    let total = 0
    let missing = 0

    for (const s of students) {
      const subjects = subjectsFor[s.id] ?? []
      const marks = marksByStudent[s.id] ?? []
      const missingSubjects = []

      for (const sub of subjects) {
        total++
        const m = marks.find((x) => x.subject_id === sub.id)
        if (!m || m.score == null) {
          missing++
          missingSubjects.push(sub)
          const entry = missingBySubject.get(sub.id) ?? { name: sub.name, count: 0 }
          entry.count++
          missingBySubject.set(sub.id, entry)
        }
      }

      perStudent[s.id] = { subjects, missing: missingSubjects }
    }

    return {
      perStudent,
      total,
      missing,
      list: [...missingBySubject.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      ready: total > 0 && missing === 0,
    }
  }, [students, subjectsFor, marksByStudent])

  // Complete students who are not released yet
  const readyToRelease = useMemo(
    () =>
      students.filter((s) => {
        const info = audit.perStudent[s.id]
        return info && info.subjects.length > 0 && info.missing.length === 0 && !releasedIds.has(s.id)
      }),
    [students, audit, releasedIds]
  )

  const studentMeans = useMemo(() => {
    const out = {}
    for (const s of students) {
      const scores = marksFor(s).filter((m) => m.score != null).map((m) => Number(m.score)).filter((n) => !isNaN(n))
      if (scores.length > 0) {
        const mean = scores.reduce((a, b) => a + b, 0) / scores.length
        const level = levelFor(mean)
        out[s.id] = { mean: mean.toFixed(2), level: level?.level ?? '—', color: level?.color ?? 'var(--text-muted)' }
      } else {
        out[s.id] = { mean: '—', level: '—', color: 'var(--text-muted)' }
      }
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, subjectsFor, marksByStudent])

  const classMeanForAssessment = useMemo(() => {
    let total = 0
    let count = 0
    for (const s of students) {
      for (const m of marksFor(s)) {
        if (m.score != null) {
          total += Number(m.score)
          count++
        }
      }
    }
    return count > 0 ? total / count : 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, subjectsFor, marksByStudent])

  const showReport = !!classId && !!termId && !!assessmentId && !loading && students.length > 0

  function setReleased(studentId, value) {
    setReleasedIds((prev) => {
      const next = new Set(prev)
      if (value) next.add(studentId)
      else next.delete(studentId)
      return next
    })
  }

  // Releases every complete, unreleased student in one step
  async function releaseAllReady() {
    if (readyToRelease.length === 0 || releasing) return
    setReleasing(true)
    setPrintNotice('')

    const rows = readyToRelease.map((s) => ({
      student_id: s.id,
      assessment_id: assessmentId,
      school_id: schoolId,
    }))

    const { error: err } = await supabase.from('report_releases').insert(rows)
    setReleasing(false)

    if (err) {
      setPrintNotice(`Could not release the reports: ${err.message}`)
      return
    }

    setReleasedIds((prev) => {
      const next = new Set(prev)
      rows.forEach((r) => next.add(r.student_id))
      return next
    })
  }

  async function handleGenerateComments() {
    setCommentsError('')
    setCommentsBusy(true)
    try {
      const list = await generateReportComments({
        schoolName: currentSchool?.school?.name ?? '',
        className: classes.find((c) => c.id === classId)?.name ?? '',
        termName: `${termObj?.name ?? ''} — ${selectedAssessment?.name ?? ''}`,
        students: students.map((s) => ({
          name: s.full_name,
          adm: s.admission_number,
          subjects: marksFor(s).map((m) => ({
            subject: m.subjects?.name ?? 'Subject',
            score: m.score,
            grade: levelFor(m.score)?.level ?? '',
          })),
        })),
      })
      const map = {}
      for (const item of list) {
        const match = students.find(
          (s) => s.full_name.trim().toLowerCase() === item.name.trim().toLowerCase()
        )
        if (match) map[match.id] = item.comment
      }
      setComments(map)
      if (Object.keys(map).length === 0) setCommentsError('AI returned an unexpected format.')
    } catch (err) {
      setCommentsError(err.message)
    } finally {
      setCommentsBusy(false)
    }
  }

  function printAll() {
    if (!audit.ready) {
      setPrintNotice(
        `Printing is locked until every mark is recorded. ${audit.missing} ${audit.missing === 1 ? 'mark is' : 'marks are'} still missing.`
      )
      return
    }
    setPrintNotice('')
    setStudentFilter('all')
    setTimeout(() => window.print(), 100)
  }

  function printOne(studentId) {
    const info = audit.perStudent[studentId]
    if (!info || info.subjects.length === 0 || info.missing.length > 0) {
      setPrintNotice('This report is locked until all of this student’s marks are recorded.')
      return
    }
    setPrintNotice('')
    setStudentFilter(studentId)
    setTimeout(() => window.print(), 100)
  }

  const visibleStudents = studentFilter === 'all' ? students : students.filter((s) => s.id === studentFilter)

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{reportsCss}</style>

      <div
        className="no-print"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>Report cards</h1>
          <p className="muted" style={{ marginTop: 4, fontSize: 13 }}>
            Generate and print student performance reports.
          </p>
        </div>
        {showReport && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleGenerateComments}
              disabled={commentsBusy}
              style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
            >
              {commentsBusy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
              {commentsBusy ? 'Generating…' : Object.keys(comments).length ? 'Regenerate AI comments' : 'Generate AI comments'}
            </button>
            {readyToRelease.length > 0 && (
              <button
                type="button"
                onClick={releaseAllReady}
                disabled={releasing}
                style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
              >
                <Send size={16} />
                {releasing ? 'Releasing…' : `Release all ready (${readyToRelease.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={printAll}
              className={`primary ${audit.ready ? '' : 'rp-btn-disabled'}`}
              aria-disabled={!audit.ready}
              style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
            >
              <Printer size={16} /> Print all
            </button>
          </div>
        )}
      </div>

      <div className="no-print filter-bar" style={{ marginBottom: 20 }}>
        {isAdmin && (
          <div>
            <label>Class</label>
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value)
                setStreamId('')
              }}
              style={{ minWidth: 160, borderRadius: 999 }}
            >
              <option value="">— pick —</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        {isClassTeacher && currentSchoolMembership && (
          <div>
            <label>Class</label>
            <input
              value={classes.find((c) => c.id === currentSchoolMembership.class_id)?.name || '—'}
              disabled
              style={{ minWidth: 160, borderRadius: 999 }}
            />
          </div>
        )}

        {isAdmin && classId && streams.length > 0 && (
          <div>
            <label>Stream</label>
            <select value={streamId} onChange={(e) => setStreamId(e.target.value)} style={{ minWidth: 140, borderRadius: 999 }}>
              <option value="">All streams</option>
              {streams.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label>Term</label>
          <select
            value={termId}
            onChange={(e) => {
              setTermId(e.target.value)
              setAssessmentId('')
            }}
            style={{ minWidth: 200, borderRadius: 999 }}
          >
            <option value="">— pick —</option>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.academic_years?.name ? `${t.academic_years.name} — ` : ''}{t.name}{t.is_current ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </div>

        {termId && (
          <div>
            <label>Assessment</label>
            <select value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)} style={{ minWidth: 180, borderRadius: 999 }}>
              <option value="">— pick —</option>
              {currentAssessments.length === 0 ? (
                <option value="" disabled>No assessments</option>
              ) : (
                currentAssessments.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))
              )}
            </select>
          </div>
        )}
      </div>

      {error && <p className="error-text">{error}</p>}
      {commentsError && <p className="error-text">{commentsError}</p>}
      {printNotice && <p className="rp-notice no-print" role="alert">{printNotice}</p>}

      {showReport && (
        <div
          className="no-print ui-card"
          style={{
            marginBottom: 20,
            padding: 0,
            background: audit.ready ? 'var(--success-soft)' : 'var(--warning-soft)',
            borderLeft: `4px solid ${audit.ready ? 'var(--success)' : 'var(--warning)'}`,
          }}
        >
          <div className="rp-banner" style={{ margin: 0 }}>
            {audit.ready
              ? <CheckCircle size={26} style={{ color: 'var(--success)', flexShrink: 0 }} />
              : <AlertTriangle size={26} style={{ color: 'var(--warning)', flexShrink: 0 }} />}
            <div style={{ flex: 1, minWidth: 0 }}>
              {audit.total === 0 ? (
                <>
                  <p className="rp-banner-title">No subjects assigned to this class</p>
                  <p className="rp-banner-sub">
                    Assign subjects to a teacher for this class on the Teachers page. Reports can be printed once marks exist for those subjects.
                  </p>
                </>
              ) : audit.ready ? (
                <>
                  <p className="rp-banner-title">
                    Ready to print — {audit.total} {audit.total === 1 ? 'mark' : 'marks'} recorded for {students.length} {students.length === 1 ? 'student' : 'students'}
                  </p>
                  <p className="rp-banner-sub">
                    {selectedAssessment?.name}
                    {readyToRelease.length === 0 && releasedIds.size > 0 ? ' · All reports released to students' : ''}
                  </p>
                </>
              ) : (
                <>
                  <p className="rp-banner-title">
                    Printing locked — {audit.missing} of {audit.total} {audit.total === 1 ? 'mark is' : 'marks are'} still missing
                  </p>
                  <p className="rp-banner-sub">
                    Reports print only when every assigned subject has a mark. Missing marks by subject:
                  </p>
                  <ul className="rp-missing-list">
                    {audit.list.slice(0, 8).map((item) => (
                      <li key={item.name}>
                        <span style={{ fontWeight: 600 }}>{item.name}</span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {item.count} {item.count === 1 ? 'student' : 'students'} missing
                        </span>
                      </li>
                    ))}
                  </ul>
                  {audit.list.length > 8 && (
                    <p className="rp-banner-sub">and {audit.list.length - 8} more subjects</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {!classId || !termId || !assessmentId ? (
        <div className="ui-card" style={{ textAlign: 'center', padding: 40 }}>
          <FileText size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>Pick a class, term, and assessment to see report cards.</p>
        </div>
      ) : loading ? (
        <p className="muted">Loading…</p>
      ) : students.length === 0 ? (
        <p className="muted">No active students found for this class{streamId ? ' and stream' : ''}.</p>
      ) : null}

      {showReport && audit.total > 0 && (
        <div id="report-cards">
          {visibleStudents.map((s, idx) => {
            const info = audit.perStudent[s.id] ?? { subjects: [], missing: [] }
            const studentMarks = marksFor(s)
            const meanInfo = studentMeans[s.id] ?? { mean: '—', level: '—', color: 'var(--text-muted)' }
            const studentMean = Number(meanInfo.mean) || 0
            const complete = info.missing.length === 0 && info.subjects.length > 0
            const isLast = idx === visibleStudents.length - 1

            return (
              <div
                key={s.id}
                className="report-card"
                style={{
                  pageBreakAfter: isLast ? 'auto' : 'always',
                  breakAfter: isLast ? 'auto' : 'page',
                }}
              >
                {!complete && (
                  <div className="rp-strip no-print">
                    <strong>{s.full_name}</strong> is missing marks for:{' '}
                    {info.missing.map((x) => x.name).join(', ')}
                  </div>
                )}

                <div className="rc-header">
                  <div className="rc-school-name">{currentSchool?.school?.name}</div>
                  <div className="rc-subtitle">
                    {termObj?.academic_years?.name} — {termObj?.name} Academic Report (CBC)
                  </div>
                  {selectedAssessment && (
                    <div className="rc-assessment-name">Assessment: {selectedAssessment.name}</div>
                  )}
                  <div className="rc-title">Student Report Card</div>
                </div>

                <div className="rc-student">
                  <div className="rc-cell">
                    <span className="rc-key">Name:</span>
                    <span className="rc-val">{s.full_name}</span>
                  </div>
                  <div className="rc-cell">
                    <span className="rc-key">Adm No:</span>
                    <span className="rc-val">{s.admission_number}</span>
                  </div>
                  <div className="rc-cell">
                    <span className="rc-key">Class:</span>
                    <span className="rc-val">
                      {classes.find((c) => c.id === classId)?.name} {s.streams?.name ? `(${s.streams.name})` : ''}
                    </span>
                  </div>
                  <div className="rc-cell">
                    <span className="rc-key">Mean Level:</span>
                    <span className="rc-val" style={{ color: meanInfo.color, fontWeight: 600 }}>
                      {meanInfo.level} ({meanInfo.mean}%)
                    </span>
                  </div>
                </div>

                <table className="rc-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th style={{ textAlign: 'center' }}>Score</th>
                      <th style={{ textAlign: 'center' }}>Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {info.subjects.map((sub) => {
                      const m = studentMarks.find((x) => x.subject_id === sub.id)
                      const lvl = m && m.score != null ? levelFor(m.score) : null
                      return (
                        <tr key={sub.id}>
                          <td>{sub.name}</td>
                          <td style={{ textAlign: 'center' }}>{m?.score ?? '—'}</td>
                          <td style={{ textAlign: 'center' }}>
                            {lvl ? <strong style={{ color: lvl.color }}>{lvl.level}</strong> : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                <PerformanceGraph
                  studentData={studentMean}
                  classData={classMeanForAssessment}
                  assessment={selectedAssessment}
                />

                <div className="rc-comment">
                  <div className="rc-label">Class Teacher's Comment</div>
                  <div className="rc-comment-body">{comments[s.id] || ''}</div>
                </div>

                <div className="rc-signatures">
                  <div className="rc-sig">
                    <div className="rc-sig-label">Class Teacher's Signature</div>
                    <div className="rc-sig-line" />
                  </div>
                  <div className="rc-sig">
                    <div className="rc-sig-label">Head Teacher's Signature &amp; Stamp</div>
                    <div className="rc-sig-line" />
                  </div>
                </div>

                <div className="no-print rp-foot">
                  {complete ? (
                    <ReportRelease
                      schoolId={schoolId}
                      studentId={s.id}
                      assessmentId={assessmentId}
                      released={releasedIds.has(s.id)}
                      onChange={(value) => setReleased(s.id, value)}
                    />
                  ) : (
                    <span className="rp-foot-hint">
                      Release for printing becomes available once every mark is recorded.
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => printOne(s.id)}
                    aria-disabled={!complete}
                    className={complete ? '' : 'rp-btn-disabled'}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
                  >
                    <User size={14} /> Print this student
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="no-print">
        <PageFooter />
      </div>
    </div>
  )
}