import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, Save, CheckCircle2, XCircle, Clock, AlertCircle, ClipboardCheck, Users } from 'lucide-react'
import { useAttendance } from '../hooks/useAttendance'
import { useClasses } from '../hooks/useClasses'
import { useSchool } from '../contexts/SchoolContext'
import { supabase } from '../lib/supabase'
import PageFooter from '../components/PageFooter'

const STATUSES = [
  { value: 'present', label: 'Present', icon: CheckCircle2, color: 'var(--success)' },
  { value: 'absent', label: 'Absent', icon: XCircle, color: 'var(--danger)' },
  { value: 'late', label: 'Late', icon: Clock, color: 'var(--warning)' },
  { value: 'excused', label: 'Excused', icon: AlertCircle, color: 'var(--text-muted)' },
]

const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]))

const pageCss = `
  .att-header {
    display: flex; justify-content: space-between; align-items: flex-end;
    gap: 16px; flex-wrap: wrap; margin-bottom: 20px;
  }
  .att-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .att-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .att-actions { display: flex; gap: 8px; flex-wrap: wrap; }

  .att-filters {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px; align-items: end; padding: 16px; margin-bottom: 16px;
  }
  .att-caption {
    display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700;
    letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted);
  }
  .att-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box;
  }
  .att-input:focus {
    outline: none; border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .att-input:disabled { opacity: 0.6; cursor: not-allowed; }
  .att-input-note { height: 38px; font-size: 14px; }

  .att-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; line-height: 1.5;
    display: flex; align-items: flex-start; gap: 10px; border: 1px solid;
  }
  .att-banner.is-error { background: var(--danger-soft); color: var(--danger); border-color: rgba(239, 68, 68, 0.3); }
  .att-banner.is-success { background: var(--success-soft); color: var(--success); border-color: rgba(34, 197, 94, 0.3); }
  .att-banner.is-warning { background: var(--warning-soft); color: var(--warning); border-color: rgba(245, 158, 11, 0.35); }
  .att-banner.is-info { background: var(--surface-2); color: var(--text); border-color: var(--border); }

  .att-tiles {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 10px; margin-bottom: 16px;
  }
  .att-tile { padding: 14px 16px; }
  .att-tile-label {
    font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
    text-transform: uppercase; color: var(--text-muted);
  }
  .att-tile-value { font-size: 22px; font-weight: 800; margin-top: 2px; }

  .att-bulk { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .att-bulk button { font-size: 13px; padding: 8px 12px; border-radius: 999px; }

  .att-seg { display: inline-flex; gap: 4px; flex-wrap: wrap; }
  .att-seg button {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 6px 10px; font-size: 12px; font-weight: 600;
    border-radius: 8px; border: 1px solid var(--border);
    background: transparent; color: var(--text-muted); box-shadow: none;
    min-height: 32px;
  }
  .att-seg button:hover:not(:disabled) { transform: none; color: var(--text); }
  .att-seg button.is-active {
    background: var(--c); border-color: var(--c); color: #ffffff;
  }
  .att-seg button:disabled { opacity: 0.5; cursor: not-allowed; }

  .att-table td, .att-table th { vertical-align: middle; }
  .att-name { font-weight: 600; }
  .att-muted { font-size: 12px; color: var(--text-muted); }

  .att-card { padding: 14px; margin-bottom: 10px; }
  .att-card-head {
    display: flex; justify-content: space-between; align-items: flex-start;
    gap: 10px; margin-bottom: 10px;
  }
  .att-card .att-seg { display: grid; grid-template-columns: 1fr 1fr; width: 100%; gap: 6px; }
  .att-card .att-seg button { justify-content: center; min-height: 40px; font-size: 13px; }

  .att-savebar {
    display: flex; gap: 12px; align-items: center; justify-content: flex-end;
    flex-wrap: wrap; margin-top: 18px; padding: 16px; border-radius: 12px;
    border: 1px solid var(--border); background: var(--surface);
  }
  .att-savebar-msg { font-size: 13px; color: var(--text-muted); margin-right: auto; }

  .att-skel {
    position: relative; overflow: hidden;
    background: var(--surface-2); border-radius: 6px; flex-shrink: 0;
  }
  .att-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: att-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes att-shimmer { 100% { transform: translateX(100%); } }

  .att-empty { text-align: center; padding: 40px 20px; }

  /* Print sheet: lives outside the app layout, so it never inherits hidden parents */
  .att-print-root { display: none; }

  @media (max-width: 640px) {
    .att-title { font-size: 22px; }
    .att-filters { grid-template-columns: 1fr; }
    .att-savebar { justify-content: stretch; }
    .att-savebar .att-savebar-msg { width: 100%; margin-right: 0; }
    .att-savebar button { flex: 1; }
  }

  @media (prefers-reduced-motion: reduce) {
    .att-skel::after { animation: none; }
  }

  @media print {
    @page { margin: 12mm; }
    html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
    body * { visibility: hidden !important; }
    .att-print-root, .att-print-root * { visibility: visible !important; }
    .att-print-root {
      display: block !important;
      position: absolute; left: 0; top: 0; width: 100%;
      background: #fff; color: #000; font-size: 12px;
    }
    .att-print-root table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    .att-print-root th,
    .att-print-root td {
      border: 1px solid #000; padding: 5px 6px; text-align: left; color: #000;
    }
    .att-print-root th {
      background: #e5e5e5 !important;
      -webkit-print-color-adjust: exact; print-color-adjust: exact;
    }
    .att-print-root .pr-title { font-size: 16px; font-weight: 700; }
    .att-print-root .pr-meta { margin-top: 2px; }
    .att-print-root .pr-summary { margin-top: 8px; font-weight: 600; }
    .att-print-root .pr-warn { margin-top: 8px; font-weight: 700; }
    .att-print-root .pr-sign {
      display: flex; justify-content: space-between; gap: 40px; margin-top: 36px;
    }
    .att-print-root .pr-sign div { flex: 1; border-top: 1px solid #000; padding-top: 4px; }
  }
`

function todayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatLongDate(iso) {
  if (!iso) return ''
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-KE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="att-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function RegisterSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading register">
      <div className="att-tiles">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="ui-card att-tile">
            <Skel w="50%" h={11} />
            <Skel w="30%" h={22} style={{ marginTop: 8 }} />
          </div>
        ))}
      </div>
      <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="att-table">
          <thead>
            <tr>
              <th style={{ width: 90 }}>Adm no.</th>
              <th>Name</th>
              <th style={{ width: 110 }}>Stream</th>
              <th style={{ width: 380 }}>Status</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4].map((i) => (
              <tr key={i}>
                <td><Skel w={50} h={12} /></td>
                <td><Skel w={150} h={14} /></td>
                <td><Skel w={70} h={12} /></td>
                <td><Skel w={340} h={32} r={8} /></td>
                <td><Skel w="100%" h={34} r={8} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cards-mobile">
        {[0, 1, 2].map((i) => (
          <div key={i} className="ui-card att-card">
            <Skel w="45%" h={14} />
            <Skel w="25%" h={11} style={{ marginTop: 6 }} />
            <Skel w="100%" h={40} r={8} style={{ marginTop: 12 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

function Field({ label, htmlFor, children }) {
  return (
    <div style={{ minWidth: 0 }}>
      <label htmlFor={htmlFor} className="att-caption">{label}</label>
      {children}
    </div>
  )
}

function StatusControl({ value, disabled, onChange, label }) {
  return (
    <div className="att-seg" role="group" aria-label={label}>
      {STATUSES.map((st) => {
        const Icon = st.icon
        const active = value === st.value
        return (
          <button
            key={st.value}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(st.value)}
            className={active ? 'is-active' : ''}
            style={{ '--c': st.color }}
          >
            <Icon size={13} />
            {st.label}
          </button>
        )
      })}
    </div>
  )
}

export default function Attendance() {
  const { classes } = useClasses()
  const { currentSchool, currentRole, currentSchoolMembership } = useSchool()
  const { error: hookError, loadDay, saveDay } = useAttendance()

  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'
  const isClassTeacher = currentRole === 'classteacher'
  const today = todayISO()

  const [classId, setClassId] = useState('')
  const [streamId, setStreamId] = useState('')
  const [date, setDate] = useState(today)
  const [streams, setStreams] = useState([])

  const [students, setStudents] = useState([])
  const [statuses, setStatuses] = useState({})
  const [notes, setNotes] = useState({})
  const [baseline, setBaseline] = useState({})
  const [hasRecord, setHasRecord] = useState(false)

  const [rosterLoading, setRosterLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  const requestRef = useRef(0)

  const selectedClass = classes.find((c) => c.id === classId)
  const selectedStream = streams.find((s) => s.id === streamId)
  const canEnter = !!classId && !!date
  const teacherHasNoClass = isClassTeacher && !currentSchoolMembership?.class_id

  useEffect(() => {
    if (isClassTeacher && currentSchoolMembership) {
      setClassId(currentSchoolMembership.class_id || '')
      setStreamId(currentSchoolMembership.stream_id || '')
    }
  }, [isClassTeacher, currentSchoolMembership])

  useEffect(() => {
    if (!schoolId || !classId) {
      setStreams([])
      return
    }
    let cancelled = false
    supabase
      .from('streams')
      .select('id, name, class_id')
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

  useEffect(() => {
    if (!schoolId || !classId || !date) {
      setStudents([])
      setStatuses({})
      setNotes({})
      setBaseline({})
      setHasRecord(false)
      return
    }

    const reqId = ++requestRef.current
    setRosterLoading(true)
    setNotice(null)
    setStudents([])

    loadDay({ classId, streamId, date })
      .then((result) => {
        if (reqId !== requestRef.current) return

        const list = result?.students ?? []
        const byStudent = result?.byStudent ?? {}
        const nextStatuses = {}
        const nextNotes = {}
        const nextBaseline = {}

        for (const s of list) {
          const existing = byStudent[s.id]
          nextStatuses[s.id] = existing?.status ?? 'present'
          nextNotes[s.id] = existing?.notes ?? ''
          if (existing) {
            nextBaseline[s.id] = { status: existing.status, notes: existing.notes ?? '' }
          }
        }

        setStudents(list)
        setStatuses(nextStatuses)
        setNotes(nextNotes)
        setBaseline(nextBaseline)
        setHasRecord(Object.keys(nextBaseline).length > 0)
      })
      .catch((err) => {
        if (reqId === requestRef.current) setNotice({ type: 'error', text: err.message })
      })
      .finally(() => {
        if (reqId === requestRef.current) setRosterLoading(false)
      })
  }, [schoolId, classId, streamId, date, loadDay])

  const dirty = useMemo(
    () =>
      students.some((s) => {
        const saved = baseline[s.id]
        const savedStatus = saved?.status ?? 'present'
        const savedNote = saved?.notes ?? ''
        return (statuses[s.id] ?? 'present') !== savedStatus || (notes[s.id] ?? '') !== savedNote
      }),
    [students, statuses, notes, baseline]
  )

  useEffect(() => {
    if (!dirty) return
    const handler = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const summary = useMemo(() => {
    const counts = { present: 0, absent: 0, late: 0, excused: 0 }
    for (const s of students) {
      const v = statuses[s.id] ?? 'present'
      if (counts[v] !== undefined) counts[v]++
    }
    const total = students.length
    const attended = counts.present + counts.late
    const rate = total > 0 ? Math.round((attended / total) * 100) : 0
    return { ...counts, total, rate }
  }, [students, statuses])

  function setStatus(studentId, value) {
    setStatuses((prev) => ({ ...prev, [studentId]: value }))
  }

  function setNote(studentId, value) {
    setNotes((prev) => ({ ...prev, [studentId]: value }))
  }

  function setAll(value) {
    const next = {}
    for (const s of students) next[s.id] = value
    setStatuses(next)
  }

  function handleClassChange(value) {
    setClassId(value)
    setStreamId('')
  }

  async function handleSave() {
    if (!canEnter || students.length === 0) return

    if (date > today) {
      setNotice({ type: 'error', text: 'You cannot record attendance for a future date.' })
      return
    }

    setBusy(true)
    setNotice(null)
    try {
      const entries = students.map((s) => ({
        student_id: s.id,
        status: statuses[s.id] ?? 'present',
        notes: notes[s.id] ?? '',
      }))
      await saveDay({ date, entries })

      const nextBaseline = {}
      for (const s of students) {
        nextBaseline[s.id] = { status: statuses[s.id] ?? 'present', notes: notes[s.id] ?? '' }
      }
      setBaseline(nextBaseline)
      setHasRecord(true)
      setNotice({ type: 'success', text: `Register saved for ${plural(entries.length, 'student')}.` })
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not save the register.' })
    } finally {
      setBusy(false)
    }
  }

  const showRegister = canEnter && !rosterLoading && students.length > 0
  const locationLabel = [selectedClass?.name, selectedStream?.name].filter(Boolean).join(' — ')

  // The print sheet is rendered straight into <body>, so the app layout never hides it
  const printSheet = showRegister
    ? createPortal(
        <div className="att-print-root">
          <div className="pr-title">{currentSchool?.school?.name}</div>
          <div className="pr-meta">Class register — {locationLabel || 'All classes'}</div>
          <div className="pr-meta">Date: {formatLongDate(date)}</div>

          <div className="pr-summary">
            Present: {summary.present} · Absent: {summary.absent} · Late: {summary.late} · Excused: {summary.excused} · Rate: {summary.rate}%
          </div>

          {dirty && (
            <div className="pr-warn">Note: some changes on this register have not been saved.</div>
          )}

          <table>
            <thead>
              <tr>
                <th style={{ width: 30 }}>#</th>
                <th style={{ width: 80 }}>Adm no.</th>
                <th>Name</th>
                <th style={{ width: 90 }}>Stream</th>
                <th style={{ width: 90 }}>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id}>
                  <td>{i + 1}</td>
                  <td>{s.admission_number}</td>
                  <td>{s.full_name}</td>
                  <td>{s.streams?.name ?? '—'}</td>
                  <td>{STATUS_LABEL[statuses[s.id] ?? 'present']}</td>
                  <td>{notes[s.id] ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pr-sign">
            <div>Class teacher's signature</div>
            <div>Date</div>
          </div>
        </div>,
        document.body
      )
    : null

  function handlePrint() {
    window.print()
  }

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="att-header">
        <div>
          <h1 className="att-title">Class register</h1>
          <p className="att-sub">
            {canEnter && date
              ? `${locationLabel || 'Choose a class'} · ${formatLongDate(date)}`
              : 'Record attendance for your class each day.'}
          </p>
        </div>
        {showRegister && (
          <div className="att-actions">
            <button
              type="button"
              onClick={handlePrint}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
            >
              <Printer size={16} /> Print register
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy || (!dirty && hasRecord)}
              className="primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
            >
              <Save size={16} /> {busy ? 'Saving…' : 'Save register'}
            </button>
          </div>
        )}
      </header>

      <section className="ui-card att-filters">
        {isAdmin && (
          <Field label="Class" htmlFor="att-class">
            <select
              id="att-class"
              value={classId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="att-input"
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
        )}

        {isClassTeacher && (
          <Field label="Class" htmlFor="att-class-ro">
            <input
              id="att-class-ro"
              value={selectedClass ? (locationLabel || selectedClass.name) : 'Not assigned'}
              disabled
              className="att-input"
            />
          </Field>
        )}

        {isAdmin && classId && streams.length > 0 && (
          <Field label="Stream" htmlFor="att-stream">
            <select
              id="att-stream"
              value={streamId}
              onChange={(e) => setStreamId(e.target.value)}
              className="att-input"
            >
              <option value="">All streams</option>
              {streams.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
        )}

        <Field label="Date" htmlFor="att-date">
          <input
            id="att-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="att-input"
          />
        </Field>
      </section>

      {hookError && <p className="att-banner is-error" role="alert">{hookError}</p>}

      {teacherHasNoClass && (
        <p className="att-banner is-warning" role="alert">
          You are not assigned to a class yet. Ask the administrator to assign one.
        </p>
      )}

      {notice && (
        <p
          className={`att-banner is-${notice.type === 'error' ? 'error' : 'success'}`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      )}

      {showRegister && dirty && (
        <p className="att-banner is-warning" role="status">
          You have unsaved changes. Save the register before leaving this page.
        </p>
      )}

      {showRegister && !hasRecord && !dirty && (
        <p className="att-banner is-info" role="status">
          Not saved yet. Everyone shows as Present until you save this register.
        </p>
      )}

      {!canEnter && !teacherHasNoClass && (
        <section className="ui-card att-empty">
          <ClipboardCheck size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>
            {isAdmin ? 'Choose a class to open its register.' : 'Your class register will appear here.'}
          </p>
        </section>
      )}

      {canEnter && rosterLoading && <RegisterSkeleton />}

      {canEnter && !rosterLoading && students.length === 0 && !hookError && (
        <section className="ui-card att-empty">
          <Users size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>
            No active students in {locationLabel || 'this class'}.
          </p>
        </section>
      )}

      {showRegister && (
        <>
          <div className="att-tiles">
            <div className="ui-card att-tile">
              <div className="att-tile-label">Present</div>
              <div className="att-tile-value" style={{ color: 'var(--success)' }}>{summary.present}</div>
            </div>
            <div className="ui-card att-tile">
              <div className="att-tile-label">Absent</div>
              <div className="att-tile-value" style={{ color: 'var(--danger)' }}>{summary.absent}</div>
            </div>
            <div className="ui-card att-tile">
              <div className="att-tile-label">Late</div>
              <div className="att-tile-value" style={{ color: 'var(--warning)' }}>{summary.late}</div>
            </div>
            <div className="ui-card att-tile">
              <div className="att-tile-label">Attendance rate</div>
              <div className="att-tile-value">{summary.rate}%</div>
              <div className="att-muted">of {summary.total} present or late</div>
            </div>
          </div>

          <div className="att-bulk">
            <button type="button" onClick={() => setAll('present')} disabled={busy}>Mark all present</button>
            <button type="button" onClick={() => setAll('absent')} disabled={busy}>Mark all absent</button>
          </div>

          <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="att-table">
              <thead>
                <tr>
                  <th style={{ width: 90 }}>Adm no.</th>
                  <th>Name</th>
                  <th style={{ width: 120 }}>Stream</th>
                  <th style={{ width: 400 }}>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const status = statuses[s.id] ?? 'present'
                  const isSaved = !!baseline[s.id]
                  return (
                    <tr key={s.id}>
                      <td>{s.admission_number}</td>
                      <td>
                        <div className="att-name">{s.full_name}</div>
                        {!isSaved && <div className="att-muted">Not saved yet</div>}
                      </td>
                      <td>{s.streams?.name ?? '—'}</td>
                      <td>
                        <StatusControl
                          value={status}
                          disabled={busy}
                          onChange={(v) => setStatus(s.id, v)}
                          label={`Attendance for ${s.full_name}`}
                        />
                      </td>
                      <td>
                        <input
                          value={notes[s.id] ?? ''}
                          onChange={(e) => setNote(s.id, e.target.value)}
                          placeholder="Optional"
                          disabled={busy}
                          className="att-input att-input-note"
                          aria-label={`Notes for ${s.full_name}`}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="cards-mobile">
            {students.map((s) => {
              const status = statuses[s.id] ?? 'present'
              return (
                <div key={s.id} className="ui-card att-card">
                  <div className="att-card-head">
                    <div style={{ minWidth: 0 }}>
                      <div className="att-name">{s.full_name}</div>
                      <div className="att-muted">
                        {s.admission_number} · {s.streams?.name ?? 'No stream'}
                      </div>
                    </div>
                    {!baseline[s.id] && <span className="badge badge-muted">Not saved</span>}
                  </div>
                  <StatusControl
                    value={status}
                    disabled={busy}
                    onChange={(v) => setStatus(s.id, v)}
                    label={`Attendance for ${s.full_name}`}
                  />
                  <input
                    value={notes[s.id] ?? ''}
                    onChange={(e) => setNote(s.id, e.target.value)}
                    placeholder="Notes (optional)"
                    disabled={busy}
                    className="att-input att-input-note"
                    style={{ marginTop: 10 }}
                    aria-label={`Notes for ${s.full_name}`}
                  />
                </div>
              )
            })}
          </div>

          <div className="att-savebar">
            <span className="att-savebar-msg">
              {dirty ? 'Changes not saved yet.' : hasRecord ? 'Register is up to date.' : 'Register not saved yet.'}
            </span>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy || (!dirty && hasRecord)}
              className="primary"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 999, minWidth: 160 }}
            >
              <Save size={16} /> {busy ? 'Saving…' : 'Save register'}
            </button>
          </div>
        </>
      )}

      {printSheet}

      <PageFooter />
    </div>
  )
}