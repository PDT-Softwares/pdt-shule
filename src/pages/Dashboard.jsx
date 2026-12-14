import { Link } from 'react-router-dom'
import {
  Users, UserCog, GraduationCap, ClipboardList, ArrowRight, Megaphone,
  Calendar, FileText, UserCheck, Home, BarChart3, Settings, AlertTriangle, Clock, CheckCircle2,
} from 'lucide-react'
import { useDashboardStats } from '../hooks/useDashboardStats'
import { useSchool } from '../contexts/SchoolContext'
import PageFooter from '../components/PageFooter'

const DAY_MS = 24 * 60 * 60 * 1000

const ROLE_LABELS = {
  admin: 'Administrator',
  classteacher: 'Class Teacher',
  teacher: 'Teacher',
}

const TONES = {
  danger: { color: 'var(--danger)', bg: 'var(--danger-soft)', badge: 'badge-danger' },
  warning: { color: 'var(--warning)', bg: 'var(--warning-soft)', badge: 'badge-warning' },
  success: { color: 'var(--success)', bg: 'var(--surface-2)', badge: 'badge-success' },
  primary: { color: 'var(--primary)', bg: 'var(--surface-2)', badge: 'badge-primary' },
  muted: { color: 'var(--text-muted)', bg: 'var(--surface-2)', badge: 'badge-muted' },
}

const skeletonCss = `
  .dsk-block {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .dsk-block::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: dsk-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes dsk-shimmer {
    100% { transform: translateX(100%); }
  }
  @media (prefers-reduced-motion: reduce) {
    .dsk-block::after { animation: none; }
  }
`

const alertCss = `
  .ta-card { padding: 18px 20px; margin-bottom: 24px; }
  .ta-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .ta-title { margin: 0; font-size: 15px; font-weight: 700; }
  .ta-sub { margin: 2px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .ta-group {
    margin-top: 14px; border: 1px solid var(--border);
    border-radius: 10px; overflow: hidden;
  }
  .ta-group-head {
    display: flex; justify-content: space-between; align-items: center;
    gap: 8px; flex-wrap: wrap; padding: 10px 12px;
    background: var(--surface-2); border-bottom: 1px solid var(--border);
  }
  .ta-group-name { font-weight: 700; font-size: 14px; }
  .ta-group-meta { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
  .ta-row {
    display: grid; grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px; align-items: center; padding: 12px;
  }
  .ta-row + .ta-row { border-top: 1px solid var(--border); }
  .ta-subject { font-weight: 600; font-size: 14px; }
  .ta-where { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
  .ta-bar {
    height: 5px; border-radius: 999px; overflow: hidden; margin-top: 8px;
    background: var(--surface-2); border: 1px solid var(--border);
  }
  .ta-bar > span { display: block; height: 100%; background: var(--warning); }
  .ta-missing { font-size: 13px; font-weight: 700; white-space: nowrap; text-align: right; }
  .ta-missing small { display: block; font-size: 11px; font-weight: 500; color: var(--text-muted); margin-top: 2px; }
  @media (max-width: 640px) {
    .ta-row { grid-template-columns: 1fr; }
    .ta-missing { text-align: left; white-space: normal; }
  }
`

const progressCss = `
  .mp-card { padding: 20px; margin-bottom: 28px; }
  .mp-title {
    margin: 0; font-size: 16px; font-weight: 700;
    display: flex; align-items: center; gap: 8px;
  }
  .mp-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); }
  .mp-headline { margin: 16px 0 14px; font-size: 18px; font-weight: 800; }
  .mp-tiles {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px; margin-bottom: 16px;
  }
  .mp-tile {
    padding: 12px 14px; border-radius: 10px;
    background: var(--surface-2); border: 1px solid var(--border);
  }
  .mp-tile-label {
    font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
    text-transform: uppercase; color: var(--text-muted);
  }
  .mp-tile-value { font-size: 20px; font-weight: 800; margin-top: 2px; }
  .mp-bar {
    height: 8px; border-radius: 999px; overflow: hidden;
    background: var(--surface-2); border: 1px solid var(--border);
  }
  .mp-bar > span {
    display: block; height: 100%; border-radius: 999px;
    background: var(--primary); transition: width 0.4s ease;
  }
  .mp-list { margin-top: 18px; display: flex; flex-direction: column; gap: 10px; }
  .mp-row {
    padding: 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface);
  }
  .mp-row-top {
    display: flex; justify-content: space-between; align-items: center;
    gap: 10px; margin-bottom: 4px;
  }
  .mp-meta { font-size: 12px; color: var(--text-muted); margin: 6px 0; }
  .mp-empty { margin: 0; font-size: 14px; color: var(--text-muted); }
`

function formatDate(value) {
  if (!value) return '—'
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
  return d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatCount(value) {
  return (value ?? 0).toLocaleString('en-KE')
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// A date with no time means the end of that day
function parseDeadline(value) {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T23:59:59`)
  return new Date(value)
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function deadlineState(deadline) {
  const due = parseDeadline(deadline)
  if (!due) return 'none'
  const ms = due - new Date()
  if (ms < 0) return 'overdue'
  if (ms < 7 * DAY_MS) return 'soon'
  return 'ok'
}

function deadlineSort(a, b) {
  const da = parseDeadline(a)?.getTime() ?? Infinity
  const db = parseDeadline(b)?.getTime() ?? Infinity
  return da - db
}

function getAssessmentStatus(a, isTeacher) {
  const { pending, totalExpected } = a

  if (pending === null || pending === undefined) {
    return { label: 'Status unavailable', tone: 'muted', note: 'We could not check mark entries. Refresh to try again.' }
  }

  if (totalExpected === 0) {
    return isTeacher
      ? { label: 'No subjects assigned', tone: 'muted', note: 'Ask the administrator to assign your subjects.' }
      : { label: 'Nothing to mark', tone: 'muted', note: 'No students or subjects are linked to this assessment yet.' }
  }

  if (pending === 0) {
    return {
      label: 'Complete',
      tone: 'success',
      note: isTeacher ? 'All your marks are recorded.' : 'All marks are recorded.',
    }
  }

  const remaining = isTeacher
    ? `${plural(pending, 'mark')} still to record`
    : `${plural(pending, 'mark')} outstanding`
  const state = deadlineState(a.deadline)

  if (state === 'none') {
    return { label: 'Marks pending', tone: 'primary', note: `${remaining}. No deadline set.` }
  }

  if (state === 'overdue') {
    const late = Math.max(1, Math.ceil((parseDeadline(a.deadline) - new Date()) / -DAY_MS))
    return {
      label: 'Overdue',
      tone: 'danger',
      note: `${remaining}, overdue by ${plural(late, 'day')}.${isTeacher ? ' Record them now.' : ''}`,
    }
  }

  if (state === 'soon') {
    const left = Math.max(1, Math.ceil((parseDeadline(a.deadline) - new Date()) / DAY_MS))
    return { label: 'Due soon', tone: 'warning', note: `${remaining}. Due in ${plural(left, 'day')}.` }
  }

  return {
    label: 'Marks pending',
    tone: 'primary',
    note: `${remaining}. Due ${formatDate(a.deadline)}.`,
  }
}

function adminAssessmentState(a) {
  if (a.pending === 0) return { label: 'Complete', badge: 'badge-success' }
  const state = deadlineState(a.deadline)
  if (state === 'overdue') return { label: 'Overdue', badge: 'badge-danger' }
  if (state === 'soon') return { label: 'Due soon', badge: 'badge-warning' }
  return { label: 'Pending', badge: 'badge-primary' }
}

function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
        {Icon && <Icon size={18} style={{ color: 'var(--text-muted)' }} />}
        {title}
      </h2>
      {subtitle && <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>{subtitle}</p>}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, to }) {
  const content = (
    <div
      className="ui-card"
      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18, height: '100%', boxSizing: 'border-box' }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 10,
          background: 'var(--surface-2)',
          color: 'var(--primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={20} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.2, marginTop: 2 }}>{value}</div>
      </div>
      {to && <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-muted)', flexShrink: 0 }} />}
    </div>
  )

  return to
    ? <Link to={to} style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>{content}</Link>
    : content
}

function QuickAction({ icon: Icon, label, to }) {
  return (
    <Link to={to} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div
        className="ui-card"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Icon size={18} style={{ color: 'var(--primary)' }} />
          <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
        </div>
        <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />
      </div>
    </Link>
  )
}

function EmptyState({ message }) {
  return (
    <div className="ui-card" style={{ padding: 20 }}>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>{message}</p>
    </div>
  )
}

function Bar({ pct, color }) {
  return (
    <div className="mp-bar">
      <span style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} />
    </div>
  )
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="dsk-block" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

// Shown only while the first load is in progress. Its shape matches the real page.
function DashboardSkeleton({ statCount }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading dashboard">
      <style>{skeletonCss}</style>

      <div style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Skel w={200} h={24} />
        <Skel w={300} h={14} />
      </div>

      <div className="ui-card" style={{ padding: 18, marginBottom: 24 }}>
        <Skel w="35%" h={16} />
        <Skel w="60%" h={12} style={{ marginTop: 10 }} />
        <Skel w="85%" h={12} style={{ marginTop: 8 }} />
      </div>

      <div className="ui-card" style={{ marginBottom: 28, display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Skel w={110} h={11} />
          <Skel w={180} h={20} />
          <Skel w={130} h={13} />
        </div>
        <Skel w={200} h={14} />
      </div>

      <div className="dash-grid" style={{ marginBottom: 28 }}>
        {Array.from({ length: statCount }).map((_, i) => (
          <div key={i} className="dash-col-4">
            <div className="ui-card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18, height: '100%', boxSizing: 'border-box' }}>
              <Skel w={42} h={42} r={10} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Skel w="55%" h={12} />
                <Skel w="35%" h={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="ui-card" style={{ padding: 20, marginBottom: 28 }}>
        <Skel w={220} h={16} />
        <Skel w={320} h={12} style={{ marginTop: 8 }} />
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Skel w="100%" h={44} r={10} />
          <Skel w="100%" h={44} r={10} />
          <Skel w="100%" h={44} r={10} />
        </div>
      </div>

      <div className="dash-grid">
        <div className="dash-col-6">
          <Skel w={120} h={16} style={{ marginBottom: 14 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="ui-card" style={{ padding: '14px 18px' }}>
                <Skel w="60%" h={14} />
              </div>
            ))}
          </div>
        </div>
        <div className="dash-col-6">
          <Skel w={160} h={16} style={{ marginBottom: 14 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[0, 1].map((i) => (
              <div key={i} className="ui-card" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Skel w="70%" h={14} />
                <Skel w="25%" h={11} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function TeacherAlert({ rows, error }) {
  if (error) {
    return (
      <div className="ui-card" style={{ borderLeft: '4px solid var(--danger)', marginBottom: 24 }}>
        <p className="error-text" style={{ margin: 0 }}>{error}</p>
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="ui-card" style={{ marginBottom: 24 }}>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          No subjects are assigned to you for the current term yet. Ask the administrator to assign them.
        </p>
      </div>
    )
  }

  const withStudents = rows.filter((r) => r.expected > 0)

  if (withStudents.length === 0) {
    return (
      <div className="ui-card" style={{ marginBottom: 24 }}>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          Your subjects have no students in their class or stream yet, so there are no marks to record.
        </p>
      </div>
    )
  }

  const outstanding = withStudents.filter((r) => r.pending > 0)
  const totalMissing = outstanding.reduce((sum, r) => sum + r.pending, 0)

  if (totalMissing === 0) {
    return (
      <div className="ui-card" style={{ borderLeft: '4px solid var(--success)', marginBottom: 24 }}>
        <div className="ta-head">
          <CheckCircle2 size={24} style={{ color: 'var(--success)', flexShrink: 0 }} />
          <div>
            <p className="ta-title">All your marks are recorded</p>
            <p className="ta-sub">Nothing is outstanding for the current term.</p>
          </div>
        </div>
      </div>
    )
  }

  const groupMap = new Map()
  for (const r of outstanding) {
    if (!groupMap.has(r.assessment_id)) {
      groupMap.set(r.assessment_id, {
        id: r.assessment_id,
        name: r.assessment_name,
        deadline: r.deadline,
        items: [],
      })
    }
    groupMap.get(r.assessment_id).items.push(r)
  }
  const groups = [...groupMap.values()]
    .sort((a, b) => deadlineSort(a.deadline, b.deadline))
    .map((g) => ({
      ...g,
      items: g.items.sort((a, b) => a.subject_name.localeCompare(b.subject_name)),
    }))

  const subjectCount = new Set(
    outstanding.map((r) => `${r.subject_id}|${r.class_id}|${r.stream_id ?? ''}`)
  ).size
  const anyOverdue = groups.some((g) => deadlineState(g.deadline) === 'overdue')

  return (
    <div
      className="ui-card ta-card"
      style={{ borderLeft: `4px solid ${anyOverdue ? 'var(--danger)' : 'var(--warning)'}` }}
    >
      <style>{alertCss}</style>

      <div className="ta-head">
        <AlertTriangle size={24} style={{ color: anyOverdue ? 'var(--danger)' : 'var(--warning)', flexShrink: 0 }} />
        <div>
          <p className="ta-title">
            {plural(totalMissing, 'mark')} still missing across {plural(subjectCount, 'subject')}
          </p>
          <p className="ta-sub">Here is what is missing, by assessment.</p>
        </div>
      </div>

      {groups.map((g) => {
        const state = deadlineState(g.deadline)
        const badge =
          state === 'overdue'
            ? { label: 'Overdue', cls: 'badge-danger' }
            : state === 'soon'
              ? { label: 'Due soon', cls: 'badge-warning' }
              : { label: 'Pending', cls: 'badge-primary' }

        return (
          <div key={g.id} className="ta-group">
            <div className="ta-group-head">
              <div>
                <div className="ta-group-name">{g.name}</div>
                <div className="ta-group-meta">
                  {g.deadline ? `Deadline ${formatDate(g.deadline)}` : 'No deadline set'}
                </div>
              </div>
              <span className={`badge ${badge.cls}`}>{badge.label}</span>
            </div>

            {g.items.map((r) => {
              const pct = r.expected > 0 ? Math.round((r.recorded / r.expected) * 100) : 0
              return (
                <div key={`${r.subject_id}|${r.class_id}|${r.stream_id ?? ''}`} className="ta-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="ta-subject">{r.subject_name}</div>
                    <div className="ta-where">
                      {[r.class_name, r.stream_name].filter(Boolean).join(' · ')}
                    </div>
                    <div className="ta-bar">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="ta-missing" style={{ color: 'var(--danger)' }}>
                    {formatCount(r.pending)} missing
                    <small>{r.recorded} of {r.expected} entered</small>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function MarksProgress({ progress, error }) {
  return (
    <section className="ui-card mp-card">
      <style>{progressCss}</style>

      <h2 className="mp-title">
        <ClipboardList size={18} style={{ color: 'var(--text-muted)' }} />
        Marks entry progress
      </h2>
      <p className="mp-sub">Marks still to be entered for the current term.</p>

      {error && <p className="error-text" style={{ margin: '14px 0 0' }}>{error}</p>}

      {!error && progress && progress.subjectCount === 0 && (
        <p className="mp-empty" style={{ marginTop: 14 }}>
          No subjects are assigned to teachers yet. Assign subjects on the Teachers page and the progress will appear here.
        </p>
      )}

      {!error && progress && progress.subjectCount > 0 && progress.assessments.length === 0 && (
        <p className="mp-empty" style={{ marginTop: 14 }}>
          No assessments are set up for this term yet.
        </p>
      )}

      {!error && progress && progress.subjectCount > 0 && progress.assessments.length > 0 && (() => {
        const { expected, subjectCount, assessments, totalPending } = progress
        const totalNeeded = expected * assessments.length
        const entered = assessments.reduce((sum, a) => sum + a.recorded, 0)
        const pct = totalNeeded > 0 ? Math.round((entered / totalNeeded) * 100) : 0

        return (
          <>
            <div className="mp-headline" style={{ color: totalPending > 0 ? 'var(--warning)' : 'var(--success)' }}>
              {totalPending > 0
                ? `${formatCount(totalPending)} marks still to be entered`
                : 'All marks are entered'}
            </div>

            <div className="mp-tiles">
              <div className="mp-tile">
                <div className="mp-tile-label">Subjects assigned</div>
                <div className="mp-tile-value">{formatCount(subjectCount)}</div>
              </div>
              <div className="mp-tile">
                <div className="mp-tile-label">Marks needed</div>
                <div className="mp-tile-value">{formatCount(totalNeeded)}</div>
              </div>
              <div className="mp-tile">
                <div className="mp-tile-label">Entered</div>
                <div className="mp-tile-value">{formatCount(entered)}</div>
              </div>
              <div className="mp-tile">
                <div className="mp-tile-label">Still to enter</div>
                <div className="mp-tile-value" style={{ color: totalPending > 0 ? 'var(--danger)' : 'var(--success)' }}>
                  {formatCount(totalPending)}
                </div>
              </div>
            </div>

            <Bar pct={pct} color="var(--primary)" />

            <div className="mp-list">
              {assessments.map((a) => {
                const state = adminAssessmentState(a)
                const aPct = a.expected > 0 ? Math.round((a.recorded / a.expected) * 100) : 0
                return (
                  <div key={a.id} className="mp-row">
                    <div className="mp-row-top">
                      <strong style={{ fontSize: 14 }}>{a.name}</strong>
                      <span className={`badge ${state.badge}`}>{state.label}</span>
                    </div>
                    <div className="mp-meta">
                      {a.deadline ? `Deadline ${formatDate(a.deadline)}` : 'No deadline set'}
                    </div>
                    <Bar pct={aPct} color={a.pending === 0 ? 'var(--success)' : 'var(--warning)'} />
                    <div className="mp-meta" style={{ marginBottom: 0 }}>
                      {formatCount(a.recorded)} of {formatCount(a.expected)} entered ·{' '}
                      <strong style={{ color: a.pending > 0 ? 'var(--danger)' : 'var(--success)' }}>
                        {formatCount(a.pending)} still to enter
                      </strong>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )
      })()}
    </section>
  )
}

function AssessmentCard({ a, status }) {
  const tone = TONES[status.tone]
  const showRecorded = a.recorded !== null && a.recorded !== undefined
  const showExpected = a.totalExpected !== null && a.totalExpected !== undefined

  return (
    <div className="ui-card" style={{ padding: 16, background: tone.bg, borderLeft: `4px solid ${tone.color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
        <strong style={{ fontSize: 15 }}>{a.name}</strong>
        <span className={`badge ${tone.badge}`} style={{ fontSize: 10, whiteSpace: 'nowrap' }}>
          {status.label}
        </span>
      </div>

      <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
        Deadline: {formatDate(a.deadline)}
      </div>

      <div style={{ fontSize: 13 }}>
        Recorded <strong>{showRecorded ? a.recorded : '—'}</strong>
        {showExpected && <> of <strong>{a.totalExpected}</strong></>}
      </div>

      <div style={{ marginTop: 10, fontSize: 12, lineHeight: 1.5 }}>{status.note}</div>
    </div>
  )
}

export default function Dashboard() {
  const { stats, error } = useDashboardStats()
  const { currentSchool, currentRole } = useSchool()

  const today = new Date().toLocaleDateString('en-KE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const isAdmin = currentRole === 'admin'
  const isClassTeacher = currentRole === 'classteacher'
  const isTeacher = currentRole === 'teacher'
  const roleLabel = ROLE_LABELS[currentRole] ?? 'Staff'

  const skeletonStatCount = isAdmin ? 5 : isClassTeacher ? 3 : 2

  // Skeleton until the first data or an error arrives. Later refreshes keep the content visible.
  const showSkeleton = !stats && !error

  if (showSkeleton) {
    return (
      <div className="dash-wrap" style={{ paddingBottom: 90 }}>
        <DashboardSkeleton statCount={skeletonStatCount} />
        <PageFooter />
      </div>
    )
  }

  const deadlines = stats?.assessmentDeadlines ?? []
  const statuses = deadlines.map((a) => ({ a, status: getAssessmentStatus(a, isTeacher) }))

  const totalPending = deadlines.reduce((sum, a) => sum + (a.pending ?? 0), 0)
  const overdueCount = statuses.filter((s) => s.status.label === 'Overdue').length
  const dueSoonCount = statuses.filter((s) => s.status.label === 'Due soon').length
  const pendingAssessmentCount = deadlines.filter((a) => (a.pending ?? 0) > 0).length

  return (
    <div className="dash-wrap" style={{ paddingBottom: 90 }}>
      <header
        style={{
          marginBottom: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>{getGreeting()}</h1>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>
            {currentSchool?.school?.name ?? 'Your school'} · {today}
          </p>
        </div>
        <span className="badge" style={{ alignSelf: 'center' }}>{roleLabel}</span>
      </header>

      {error && (
        <div className="ui-card" style={{ borderLeft: '4px solid var(--danger)', marginBottom: 20 }}>
          <p className="error-text" style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {stats && (
        <>
          {isClassTeacher && stats.attendanceToday && !stats.attendanceToday.taken && (
            <div
              className="ui-card"
              style={{
                marginBottom: 24,
                borderLeft: '4px solid var(--warning)',
                background: 'var(--warning-soft)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                flexWrap: 'wrap',
              }}
            >
              <AlertTriangle size={24} style={{ color: 'var(--warning)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 200 }}>
                <strong style={{ fontSize: 15 }}>Attendance not taken today</strong>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                  No attendance has been recorded for your class on {formatDate(stats.attendanceToday.date)}.
                </p>
              </div>
              <Link
                to="/app/attendance"
                className="primary"
                style={{ padding: '8px 16px', borderRadius: 8, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}
              >
                Take attendance
              </Link>
            </div>
          )}

          {isTeacher && <TeacherAlert rows={stats.teacherRows ?? []} error={stats.teacherError} />}

          <section style={{ marginBottom: 28 }}>
            {stats.currentTerm ? (
              <div
                className="ui-card"
                style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}
              >
                <div>
                  <div
                    className="muted"
                    style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}
                  >
                    Current term
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                    {stats.currentTerm.name || '—'}
                  </div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                    {stats.currentTerm.academic_years?.name || '—'}
                  </div>
                </div>
                <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <Calendar size={16} />
                  <span>
                    {formatDate(stats.currentTerm.start_date)} – {formatDate(stats.currentTerm.end_date)}
                  </span>
                </div>
              </div>
            ) : (
              <EmptyState
                message={
                  isAdmin
                    ? 'No active term is set. Add one in the Academic Calendar.'
                    : 'No active term has been set by the school administrator.'
                }
              />
            )}
          </section>

          <section style={{ marginBottom: 28 }}>
            <div className="dash-grid">
              {(isAdmin || isClassTeacher) && (
                <div className="dash-col-4">
                  <StatCard icon={Users} label="Students" value={formatCount(stats.students)} to="/app/students" />
                </div>
              )}
              {isAdmin && (
                <div className="dash-col-4">
                  <StatCard icon={UserCog} label="Teachers" value={formatCount(stats.teachers)} to="/app/teachers" />
                </div>
              )}
              {isAdmin && (
                <div className="dash-col-4">
                  <StatCard icon={GraduationCap} label="Classes" value={formatCount(stats.classes)} to="/app/classes" />
                </div>
              )}
              <div className="dash-col-4">
                <StatCard icon={ClipboardList} label="Marks recorded" value={formatCount(stats.marks)} to="/app/marks" />
              </div>
              {(isAdmin || isClassTeacher) && (
                <div className="dash-col-4">
                  <StatCard
                    icon={UserCheck}
                    label="Attendance records"
                    value={formatCount(stats.presentRecords)}
                    to="/app/attendance"
                  />
                </div>
              )}
            </div>
          </section>

          {isAdmin && (
            <MarksProgress progress={stats.marksProgress} error={stats.marksError} />
          )}

          {!isAdmin && deadlines.length > 0 && (
            <section style={{ marginBottom: 28 }}>
              <SectionHeader
                icon={Clock}
                title="Assessment deadlines"
                subtitle={
                  isTeacher
                    ? 'Marks you still need to record for each assessment.'
                    : 'Marks and deadlines for your class.'
                }
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                {statuses.map(({ a, status }) => (
                  <AssessmentCard key={a.id} a={a} status={status} />
                ))}
              </div>
            </section>
          )}

          <div className="dash-grid">
            {isAdmin && (
              <div className="dash-col-6">
                <SectionHeader title="Quick actions" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <QuickAction icon={Users} label="Add a student" to="/app/students" />
                  <QuickAction icon={ClipboardList} label="Record marks" to="/app/marks" />
                  <QuickAction icon={Calendar} label="Academic calendar" to="/app/terms" />
                  <QuickAction icon={Megaphone} label="Post an announcement" to="/app/announcements" />
                </div>
              </div>
            )}

            {isTeacher && (
              <div className="dash-col-6">
                <SectionHeader title="My tools" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <QuickAction icon={ClipboardList} label="Record marks" to="/app/marks" />
                  <QuickAction icon={Calendar} label="My timetable" to="/app/timetable" />
                  <QuickAction icon={FileText} label="Announcements" to="/app/announcements" />
                </div>
              </div>
            )}

            <div className={isAdmin || isTeacher ? 'dash-col-6' : 'dash-col-12'}>
              <SectionHeader title="Recent announcements" />
              {stats.recentAnnouncements?.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stats.recentAnnouncements.map((a) => (
                    <div key={a.id} className="ui-card" style={{ padding: '12px 16px' }}>
                      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{a.title}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{formatDate(a.created_at)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No announcements have been posted yet." />
              )}
            </div>
          </div>
        </>
      )}

      <PageFooter />

      <nav className="bottom-nav">
        <Link to="/app/dashboard" className="active"><Home size={22} /></Link>
        <Link to="/app/marks"><ClipboardList size={22} /></Link>
        <Link to="/app/reports"><BarChart3 size={22} /></Link>
        <Link to="/app/settings"><Settings size={22} /></Link>
      </nav>
    </div>
  )
}