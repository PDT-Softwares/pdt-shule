import { Link } from 'react-router-dom'
import {
  Users, UserCog, GraduationCap, ClipboardList, ArrowRight, Megaphone,
  Calendar, FileText, UserCheck, AlertTriangle, Clock, CheckCircle2, MapPin,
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
  success: { color: 'var(--success)', bg: 'var(--surface)', badge: 'badge-success' },
  primary: { color: 'var(--primary-hover)', bg: 'var(--surface)', badge: 'badge-primary' },
  muted: { color: 'var(--text-muted)', bg: 'var(--surface)', badge: 'badge-muted' },
}

const css = `
  .db-wrap { padding: 4px 0 110px; }

  .db-hero {
    position: relative; overflow: hidden;
    border-radius: 22px; padding: 26px 28px; margin-bottom: 16px;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    color: #0f172a; box-shadow: var(--shadow);
    display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;
    animation: db-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .db-hero::after {
    content: ""; position: absolute; right: -50px; top: -60px; width: 220px; height: 220px;
    border-radius: 50%; background: rgba(255, 255, 255, 0.22); pointer-events: none;
  }
  .db-hero-body { position: relative; z-index: 1; min-width: 0; }
  .db-eyebrow { margin: 0; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.75; }
  .db-greet { margin: 4px 0 6px; font-size: 26px; font-weight: 900; letter-spacing: -0.02em; line-height: 1.15; }
  .db-date { margin: 0; font-size: 13px; font-weight: 600; opacity: 0.85; }
  .db-role {
    position: relative; z-index: 1; align-self: flex-start;
    font-size: 12px; font-weight: 800; padding: 6px 12px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.55); white-space: nowrap;
  }

  .db-card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 18px; box-shadow: var(--shadow-sm); padding: 20px;
    margin-bottom: 16px; min-width: 0;
    animation: db-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .db-card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
  .db-title { margin: 0; font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; color: var(--text); }
  .db-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .db-muted { color: var(--text-muted); }

  .db-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0; }
  .db-fact {
    display: flex; flex-direction: column; gap: 6px; padding: 14px 16px;
    border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); min-width: 0;
  }
  .db-fact:last-child { border-right: none; }
  .db-fact-label {
    display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700;
    letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted);
  }
  .db-fact-value { font-size: 16px; font-weight: 700; color: var(--text); overflow-wrap: anywhere; line-height: 1.35; }
  .db-fact-value.is-empty { color: var(--text-muted); font-weight: 500; }

  .db-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .db-stat {
    display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 18px;
    background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow-sm);
    text-decoration: none; color: inherit; transition: transform 0.2s ease, box-shadow 0.2s ease;
    animation: db-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .db-stat:hover { transform: translateY(-2px); box-shadow: var(--shadow); text-decoration: none; }
  .db-stat-top { display: flex; justify-content: space-between; align-items: center; }
  .db-stat-icon {
    width: 38px; height: 38px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
    background: var(--primary-soft); color: var(--primary-hover);
  }
  .db-stat-value { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; line-height: 1; color: var(--text); }
  .db-stat-label { font-size: 12px; font-weight: 600; color: var(--text-muted); margin-top: 4px; }

  .db-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
  .db-list { display: flex; flex-direction: column; gap: 8px; }
  .db-link {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 13px 14px; border-radius: 12px; border: 1px solid var(--border);
    background: var(--surface-2); color: var(--text); text-decoration: none; font-size: 14px; font-weight: 600;
    transition: border-color 0.15s ease, transform 0.15s ease;
  }
  .db-link:hover { border-color: var(--primary); transform: translateX(2px); text-decoration: none; }
  .db-link-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .db-link-icon { color: var(--primary-hover); flex-shrink: 0; }
  .db-news { padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface-2); }
  .db-news-title { font-size: 14px; font-weight: 700; margin-bottom: 2px; color: var(--text); }

  .db-deadlines { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
  .db-deadline { padding: 16px; border-radius: 16px; border: 1px solid var(--border); box-shadow: var(--shadow-sm); min-width: 0; }
  .db-deadline-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px; }
  .db-deadline-name { font-size: 15px; font-weight: 700; overflow-wrap: anywhere; color: var(--text); }
  .db-deadline-meta { font-size: 12px; color: var(--text-muted); margin-bottom: 10px; }
  .db-deadline-note { font-size: 12px; line-height: 1.5; color: var(--text); }

  .db-alert { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .db-alert-body { flex: 1; min-width: 200px; }

  .ta-group { margin-top: 14px; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
  .ta-group-head {
    display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
    padding: 10px 12px; background: var(--surface-2); border-bottom: 1px solid var(--border);
  }
  .ta-group-name { font-weight: 700; font-size: 14px; color: var(--text); }
  .ta-group-meta { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
  .ta-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px; }
  .ta-row + .ta-row { border-top: 1px solid var(--border); }
  .ta-subject { font-weight: 600; font-size: 14px; color: var(--text); }
  .ta-where { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
  .ta-bar { height: 5px; border-radius: 999px; overflow: hidden; margin-top: 8px; background: var(--surface-2); }
  .ta-bar > span { display: block; height: 100%; background: var(--warning); border-radius: 999px; }
  .ta-missing { font-size: 13px; font-weight: 700; white-space: nowrap; text-align: right; color: var(--danger); }
  .ta-missing small { display: block; font-size: 11px; font-weight: 500; color: var(--text-muted); margin-top: 2px; }

  .mp-bar { height: 8px; border-radius: 999px; overflow: hidden; background: var(--surface-2); }
  .mp-bar > span { display: block; height: 100%; border-radius: 999px; background: var(--primary); transition: width 0.4s ease; }
  .mp-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin: 16px 0; }
  .mp-tile { padding: 12px 14px; border-radius: 12px; background: var(--surface-2); border: 1px solid var(--border); }
  .mp-tile-label { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); }
  .mp-tile-value { font-size: 20px; font-weight: 800; margin-top: 2px; color: var(--text); }
  .mp-list { margin-top: 16px; display: flex; flex-direction: column; gap: 10px; }
  .mp-row { padding: 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface-2); }
  .mp-row-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 4px; }
  .mp-meta { font-size: 12px; color: var(--text-muted); margin: 6px 0; }

  .db-skel { position: relative; overflow: hidden; background: var(--surface-2); border-radius: 8px; flex-shrink: 0; }
  .db-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 50%, transparent 100%);
    animation: db-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes db-shimmer { 100% { transform: translateX(100%); } }
  @keyframes db-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

  @media (max-width: 900px) {
    .db-two { grid-template-columns: 1fr; }
  }

  @media (max-width: 640px) {
    .db-hero { padding: 20px; border-radius: 18px; }
    .db-greet { font-size: 22px; }
    .db-card { padding: 16px; border-radius: 16px; }
    .db-facts { grid-template-columns: 1fr 1fr; }
    .db-fact { padding: 12px; }
    .db-fact:nth-child(2n) { border-right: none; }
    .db-fact:nth-last-child(-n+2) { border-bottom: none; }
    .db-fact-value { font-size: 14px; }
    .db-stats { grid-template-columns: 1fr 1fr; gap: 10px; }
    .db-stat { padding: 14px; }
    .db-stat-value { font-size: 22px; }
    .db-deadlines { grid-template-columns: 1fr; }
    .ta-row { grid-template-columns: 1fr; }
    .ta-missing { text-align: left; white-space: normal; }
    .mp-tiles { grid-template-columns: 1fr 1fr; }
  }

  @media (prefers-reduced-motion: reduce) {
    .db-hero, .db-card, .db-stat { animation: none; }
    .db-skel::after { animation: none; }
  }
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

function Bar({ pct, color }) {
  return (
    <div className="mp-bar">
      <span style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} />
    </div>
  )
}

function Fact({ icon: Icon, label, value }) {
  const empty = !value || value === '—'
  return (
    <div className="db-fact">
      <div className="db-fact-label">
        {Icon && <Icon size={13} aria-hidden="true" />}
        {label}
      </div>
      <div className={`db-fact-value ${empty ? 'is-empty' : ''}`}>{empty ? 'Not set' : value}</div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, to }) {
  return (
    <Link to={to} className="db-stat">
      <div className="db-stat-top">
        <span className="db-stat-icon"><Icon size={18} aria-hidden="true" /></span>
        <ArrowRight size={15} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
      </div>
      <div>
        <div className="db-stat-value">{value}</div>
        <div className="db-stat-label">{label}</div>
      </div>
    </Link>
  )
}

function QuickLink({ icon: Icon, label, to }) {
  return (
    <Link to={to} className="db-link">
      <span className="db-link-left">
        <Icon size={18} className="db-link-icon" aria-hidden="true" />
        <span>{label}</span>
      </span>
      <ArrowRight size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
    </Link>
  )
}

function EmptyCard({ message }) {
  return (
    <div className="db-card" style={{ marginBottom: 0 }}>
      <p className="db-sub" style={{ margin: 0 }}>{message}</p>
    </div>
  )
}

function Skel({ w = '100%', h = 14, r = 8, style }) {
  return <div className="db-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function DashboardSkeleton({ statCount }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading dashboard">
      <style>{css}</style>
      <div className="db-card" style={{ padding: 26, marginBottom: 16 }}>
        <Skel w={120} h={12} />
        <Skel w={280} h={28} style={{ marginTop: 12 }} />
        <Skel w={200} h={14} style={{ marginTop: 10 }} />
      </div>
      <div className="db-card">
        <Skel w={160} h={16} />
        <div className="db-facts" style={{ marginTop: 14 }}>
          {[0, 1, 2, 3].map((i) => <div key={i} className="db-fact"><Skel w="50%" h={11} /><Skel w="80%" h={16} /></div>)}
        </div>
      </div>
      <div className="db-stats">
        {Array.from({ length: statCount }).map((_, i) => (
          <div key={i} className="db-stat">
            <Skel w={38} h={38} r={12} />
            <Skel w="45%" h={24} />
            <Skel w="65%" h={12} />
          </div>
        ))}
      </div>
      <div className="db-card">
        <Skel w={200} h={16} />
        <Skel w="100%" h={44} r={12} style={{ marginTop: 14 }} />
        <Skel w="100%" h={44} r={12} style={{ marginTop: 10 }} />
      </div>
    </div>
  )
}

function TeacherAlert({ rows, error }) {
  if (error) {
    return (
      <div className="db-card" style={{ borderLeft: '4px solid var(--danger)' }}>
        <p className="error-text" style={{ margin: 0 }}>{error}</p>
      </div>
    )
  }
  if (rows.length === 0) {
    return (
      <EmptyCard message="No subjects are assigned to you for the current term yet. Ask the administrator to assign them." />
    )
  }

  const withStudents = rows.filter((r) => r.expected > 0)
  if (withStudents.length === 0) {
    return (
      <EmptyCard message="Your subjects have no students in their class or stream yet, so there are no marks to record." />
    )
  }

  const outstanding = withStudents.filter((r) => r.pending > 0)
  const totalMissing = outstanding.reduce((sum, r) => sum + r.pending, 0)

  if (totalMissing === 0) {
    return (
      <div className="db-card db-alert" style={{ borderLeft: '4px solid var(--success)' }}>
        <CheckCircle2 size={26} style={{ color: 'var(--success)', flexShrink: 0 }} aria-hidden="true" />
        <div className="db-alert-body">
          <p className="db-title" style={{ marginBottom: 2 }}>All your marks are recorded</p>
          <p className="db-sub" style={{ margin: 0 }}>Nothing is outstanding for the current term.</p>
        </div>
      </div>
    )
  }

  const groupMap = new Map()
  for (const r of outstanding) {
    if (!groupMap.has(r.assessment_id)) {
      groupMap.set(r.assessment_id, { id: r.assessment_id, name: r.assessment_name, deadline: r.deadline, items: [] })
    }
    groupMap.get(r.assessment_id).items.push(r)
  }
  const groups = [...groupMap.values()]
    .sort((a, b) => deadlineSort(a.deadline, b.deadline))
    .map((g) => ({ ...g, items: g.items.sort((a, b) => a.subject_name.localeCompare(b.subject_name)) }))

  const subjectCount = new Set(outstanding.map((r) => `${r.subject_id}|${r.class_id}|${r.stream_id ?? ''}`)).size
  const anyOverdue = groups.some((g) => deadlineState(g.deadline) === 'overdue')
  const accent = anyOverdue ? 'var(--danger)' : 'var(--warning)'

  return (
    <div className="db-card" style={{ borderLeft: `4px solid ${accent}` }}>
      <div className="db-alert">
        <AlertTriangle size={26} style={{ color: accent, flexShrink: 0 }} aria-hidden="true" />
        <div className="db-alert-body">
          <p className="db-title" style={{ marginBottom: 2 }}>
            {plural(totalMissing, 'mark')} still missing across {plural(subjectCount, 'subject')}
          </p>
          <p className="db-sub" style={{ margin: 0 }}>Here is what is missing, by assessment.</p>
        </div>
      </div>

      {groups.map((g) => {
        const state = deadlineState(g.deadline)
        const badge =
          state === 'overdue' ? { label: 'Overdue', cls: 'badge-danger' }
            : state === 'soon' ? { label: 'Due soon', cls: 'badge-warning' }
              : { label: 'Pending', cls: 'badge-primary' }

        return (
          <div key={g.id} className="ta-group">
            <div className="ta-group-head">
              <div>
                <div className="ta-group-name">{g.name}</div>
                <div className="ta-group-meta">{g.deadline ? `Deadline ${formatDate(g.deadline)}` : 'No deadline set'}</div>
              </div>
              <span className={`badge ${badge.cls}`}>{badge.label}</span>
            </div>

            {g.items.map((r) => {
              const pct = r.expected > 0 ? Math.round((r.recorded / r.expected) * 100) : 0
              return (
                <div key={`${r.subject_id}|${r.class_id}|${r.stream_id ?? ''}`} className="ta-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="ta-subject">{r.subject_name}</div>
                    <div className="ta-where">{[r.class_name, r.stream_name].filter(Boolean).join(' · ')}</div>
                    <div className="ta-bar"><span style={{ width: `${pct}%` }} /></div>
                  </div>
                  <div className="ta-missing">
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
    <section className="db-card">
      <div className="db-card-head" style={{ marginBottom: 6 }}>
        <div>
          <h2 className="db-title"><ClipboardList size={18} className="db-muted" aria-hidden="true" /> Marks entry progress</h2>
          <p className="db-sub">Marks still to be entered for the current term.</p>
        </div>
      </div>

      {error && <p className="error-text" style={{ margin: '12px 0 0' }}>{error}</p>}

      {!error && progress && progress.subjectCount === 0 && (
        <p className="db-sub" style={{ marginTop: 12 }}>
          No subjects are assigned to teachers yet. Assign subjects on the Teachers page and the progress will appear here.
        </p>
      )}

      {!error && progress && progress.subjectCount > 0 && progress.assessments.length === 0 && (
        <p className="db-sub" style={{ marginTop: 12 }}>No assessments are set up for this term yet.</p>
      )}

      {!error && progress && progress.subjectCount > 0 && progress.assessments.length > 0 && (() => {
        const { expected, subjectCount, assessments, totalPending } = progress
        const totalNeeded = expected * assessments.length
        const entered = assessments.reduce((sum, a) => sum + a.recorded, 0)
        const pct = totalNeeded > 0 ? Math.round((entered / totalNeeded) * 100) : 0

        return (
          <>
            <div style={{ fontSize: 18, fontWeight: 800, marginTop: 14, color: totalPending > 0 ? 'var(--warning)' : 'var(--success)' }}>
              {totalPending > 0 ? `${formatCount(totalPending)} marks still to be entered` : 'All marks are entered'}
            </div>

            <div className="mp-tiles">
              <div className="mp-tile"><div className="mp-tile-label">Subjects assigned</div><div className="mp-tile-value">{formatCount(subjectCount)}</div></div>
              <div className="mp-tile"><div className="mp-tile-label">Marks needed</div><div className="mp-tile-value">{formatCount(totalNeeded)}</div></div>
              <div className="mp-tile"><div className="mp-tile-label">Entered</div><div className="mp-tile-value">{formatCount(entered)}</div></div>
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
                    <div className="mp-meta">{a.deadline ? `Deadline ${formatDate(a.deadline)}` : 'No deadline set'}</div>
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

function DeadlineCard({ a, isTeacher }) {
  const status = getAssessmentStatus(a, isTeacher)
  const tone = TONES[status.tone]
  const recorded = a.recorded ?? null
  const expected = a.totalExpected ?? null

  return (
    <div className="db-deadline" style={{ background: tone.bg, borderLeft: `4px solid ${tone.color}` }}>
      <div className="db-deadline-top">
        <span className="db-deadline-name">{a.name}</span>
        <span className={`badge ${tone.badge}`} style={{ whiteSpace: 'nowrap' }}>{status.label}</span>
      </div>
      <div className="db-deadline-meta">
        Deadline {formatDate(a.deadline)} · Recorded {recorded ?? '—'}{expected !== null ? ` of ${expected}` : ''}
      </div>
      <div className="db-deadline-note">{status.note}</div>
    </div>
  )
}

export default function Dashboard() {
  const { stats, error } = useDashboardStats()
  const { currentSchool, currentRole } = useSchool()

  const today = new Date().toLocaleDateString('en-KE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const isAdmin = currentRole === 'admin'
  const isClassTeacher = currentRole === 'classteacher'
  const isTeacher = currentRole === 'teacher'
  const roleLabel = ROLE_LABELS[currentRole] ?? 'Staff'
  const schoolName = currentSchool?.school?.name ?? 'Your school'
  const skeletonStatCount = isAdmin ? 5 : isClassTeacher ? 3 : 2

  if (!stats && !error) {
    return (
      <div className="db-wrap">
        <DashboardSkeleton statCount={skeletonStatCount} />
        <PageFooter />
      </div>
    )
  }

  const deadlines = stats?.assessmentDeadlines ?? []
  const term = stats?.currentTerm
  const statusLabels = deadlines.map((a) => getAssessmentStatus(a, isTeacher).label)
  const pendingAssessmentCount = deadlines.filter((a) => (a.pending ?? 0) > 0).length

  return (
    <div className="db-wrap">
      <style>{css}</style>

      <header className="db-hero">
        <div className="db-hero-body">
          <p className="db-eyebrow">{schoolName}</p>
          <h1 className="db-greet">{getGreeting()}</h1>
          <p className="db-date">{today}</p>
        </div>
        <span className="db-role">{roleLabel}</span>
      </header>

      {error && (
        <div className="db-card" style={{ borderLeft: '4px solid var(--danger)' }}>
          <p className="error-text" style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {stats && (
        <>
          <section className="db-card">
            <div className="db-card-head">
              <div>
                <h2 className="db-title"><MapPin size={18} className="db-muted" aria-hidden="true" /> School details</h2>
                <p className="db-sub">Current term and academic year</p>
              </div>
            </div>
            <div className="db-facts" style={{ margin: '0 -20px -20px' }}>
              <Fact icon={GraduationCap} label="School" value={schoolName} />
              <Fact icon={Calendar} label="Academic year" value={term?.academic_years?.name} />
              <Fact icon={Clock} label="Current term" value={term?.name} />
              <Fact
                icon={Calendar}
                label="Term dates"
                value={term ? `${formatDate(term.start_date)} – ${formatDate(term.end_date)}` : null}
              />
            </div>
          </section>

          {!term && isAdmin && (
            <EmptyCard message="No active term is set. Add one in the Academic Calendar." />
          )}
          {!term && !isAdmin && (
            <EmptyCard message="No active term has been set by the school administrator." />
          )}

          {isClassTeacher && stats.attendanceToday && !stats.attendanceToday.taken && (
            <div className="db-card db-alert" style={{ borderLeft: '4px solid var(--warning)', background: 'var(--warning-soft)' }}>
              <AlertTriangle size={24} style={{ color: 'var(--warning)', flexShrink: 0 }} aria-hidden="true" />
              <div className="db-alert-body">
                <strong style={{ fontSize: 15 }}>Attendance not taken today</strong>
                <p className="db-sub" style={{ margin: '4px 0 0' }}>
                  No attendance has been recorded for your class on {formatDate(stats.attendanceToday.date)}.
                </p>
              </div>
              <Link to="/app/attendance" className="primary" style={{ padding: '9px 16px', borderRadius: 10, textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>
                Take attendance
              </Link>
            </div>
          )}

          {isTeacher && <TeacherAlert rows={stats.teacherRows ?? []} error={stats.teacherError} />}

          <section className="db-stats">
            {(isAdmin || isClassTeacher) && (
              <StatCard icon={Users} label="Students" value={formatCount(stats.students)} to="/app/students" />
            )}
            {isAdmin && (
              <StatCard icon={UserCog} label="Teachers" value={formatCount(stats.teachers)} to="/app/teachers" />
            )}
            {isAdmin && (
              <StatCard icon={GraduationCap} label="Classes" value={formatCount(stats.classes)} to="/app/classes" />
            )}
            <StatCard icon={ClipboardList} label="Marks recorded" value={formatCount(stats.marks)} to="/app/marks" />
            {(isAdmin || isClassTeacher) && (
              <StatCard icon={UserCheck} label="Attendance records" value={formatCount(stats.presentRecords)} to="/app/attendance" />
            )}
          </section>

          {isAdmin && <MarksProgress progress={stats.marksProgress} error={stats.marksError} />}

          {!isAdmin && deadlines.length > 0 && (
            <section className="db-card">
              <div className="db-card-head">
                <div>
                  <h2 className="db-title"><Clock size={18} className="db-muted" aria-hidden="true" /> Assessment deadlines</h2>
                  <p className="db-sub">
                    {isTeacher
                      ? `${plural(pendingAssessmentCount, 'assessment')} with marks still to record.`
                      : 'Marks and deadlines for your class.'}
                  </p>
                </div>
              </div>
              <div className="db-deadlines">
                {deadlines.map((a) => (
                  <DeadlineCard key={a.id} a={a} isTeacher={isTeacher} />
                ))}
              </div>
            </section>
          )}

          <div className="db-two">
            {isAdmin && (
              <section className="db-card" style={{ marginBottom: 0 }}>
                <h2 className="db-title" style={{ marginBottom: 14 }}>Quick actions</h2>
                <div className="db-list">
                  <QuickLink icon={Users} label="Add a student" to="/app/students" />
                  <QuickLink icon={ClipboardList} label="Record marks" to="/app/marks" />
                  <QuickLink icon={Calendar} label="Academic calendar" to="/app/terms" />
                  <QuickLink icon={Megaphone} label="Post an announcement" to="/app/announcements" />
                </div>
              </section>
            )}

            {isTeacher && (
              <section className="db-card" style={{ marginBottom: 0 }}>
                <h2 className="db-title" style={{ marginBottom: 14 }}>My tools</h2>
                <div className="db-list">
                  <QuickLink icon={ClipboardList} label="Record marks" to="/app/marks" />
                  <QuickLink icon={Calendar} label="My timetable" to="/app/timetable" />
                  <QuickLink icon={FileText} label="Announcements" to="/app/announcements" />
                </div>
              </section>
            )}

            <section className="db-card" style={{ marginBottom: 0 }}>
              <h2 className="db-title" style={{ marginBottom: 14 }}>Recent announcements</h2>
              {stats.recentAnnouncements?.length ? (
                <div className="db-list">
                  {stats.recentAnnouncements.map((a) => (
                    <div key={a.id} className="db-news">
                      <div className="db-news-title">{a.title}</div>
                      <div className="db-sub" style={{ fontSize: 12 }}>{formatDate(a.created_at)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="db-sub" style={{ margin: 0 }}>No announcements have been posted yet.</p>
              )}
            </section>
          </div>
        </>
      )}

      <PageFooter />
    </div>
  )
}