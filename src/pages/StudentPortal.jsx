import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Home as HomeIcon, BookOpen, CalendarCheck, Bell, User, LogOut, Trophy, TrendingUp } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { isStudentUser } from '../lib/studentAccounts'
import { levelFor } from '../lib/assessmentUtils'
import StudentFooter from '../components/StudentFooter'

const css = `
  .sp-page { min-height: 100vh; background: var(--bg); padding: 20px 16px 48px; }
  .sp-inner { max-width: 760px; margin: 0 auto; }

  .sp-hero {
    display: flex; align-items: center; gap: 16px; padding: 22px;
    border-radius: var(--radius-lg); margin-bottom: 18px; position: relative; overflow: hidden;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    color: #0f172a; box-shadow: var(--shadow);
    animation: sp-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .sp-hero::after {
    content: ""; position: absolute; right: -40px; top: -50px; width: 170px; height: 170px;
    border-radius: 50%; background: rgba(255, 255, 255, 0.2); pointer-events: none;
  }
  .sp-avatar {
    width: 56px; height: 56px; border-radius: 50%; flex-shrink: 0;
    background: rgba(255, 255, 255, 0.55); border: 2px solid rgba(255, 255, 255, 0.8);
    display: flex; align-items: center; justify-content: center;
    font-size: 19px; font-weight: 900; position: relative; z-index: 1;
  }
  .sp-hero-body { min-width: 0; position: relative; z-index: 1; }
  .sp-hero-label { margin: 0; font-size: 12px; font-weight: 700; opacity: 0.8; text-transform: uppercase; letter-spacing: 0.06em; }
  .sp-hero-name {
    margin: 2px 0 8px; font-size: 22px; font-weight: 900; letter-spacing: -0.02em; line-height: 1.2;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .sp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .sp-chip {
    font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.5);
  }

  .sp-tabs {
    display: flex; gap: 6px; overflow-x: auto; padding: 4px; margin-bottom: 18px;
    background: var(--surface); border: 1px solid var(--border); border-radius: 999px;
    scrollbar-width: none;
  }
  .sp-tabs::-webkit-scrollbar { display: none; }
  .sp-tab {
    flex: 1 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    border-radius: 999px; padding: 9px 14px; font-size: 13px; font-weight: 600; white-space: nowrap;
    background: transparent; border: none; color: var(--text-muted); box-shadow: none;
  }
  .sp-tab:hover:not(:disabled) { transform: none; background: var(--surface-2); color: var(--text); }
  .sp-tab.is-active { background: var(--primary); color: #0f172a; }
  .sp-tab-label { overflow: hidden; text-overflow: ellipsis; max-width: 100%; }

  .sp-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .sp-tile { padding: 16px; display: flex; flex-direction: column; gap: 6px; }
  .sp-tile-icon {
    width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
    background: var(--primary-soft); color: var(--primary-hover);
  }
  .sp-label { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); }
  .sp-value { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.1; }

  .sp-card { padding: 18px; margin-bottom: 12px; }
  .sp-card-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
  .sp-card-title { margin: 0; font-size: 15px; font-weight: 700; color: var(--text); }
  .sp-muted { margin: 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .sp-empty { text-align: center; padding: 28px 12px; }

  .sp-row {
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    padding: 11px 0; border-bottom: 1px solid var(--border); font-size: 14px;
  }
  .sp-row:last-child { border-bottom: none; }
  .sp-row-main { min-width: 0; }
  .sp-row-title { font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; }
  .sp-row-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
  .sp-score { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
  .sp-score strong { font-size: 15px; font-variant-numeric: tabular-nums; }
  .sp-level {
    font-size: 12px; font-weight: 800; padding: 3px 9px; border-radius: 999px;
    background: var(--surface-2); border: 1px solid var(--border);
  }

  .sp-select {
    height: 44px; padding: 0 14px; border-radius: 12px; width: 100%; max-width: 360px;
    margin-bottom: 14px; border: 1px solid var(--border); background: var(--surface); color: var(--text);
    font-size: 16px; box-sizing: border-box;
  }
  .sp-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }

  .sp-notice { border-left: 4px solid var(--primary); }
  .sp-notice-title { margin: 0; font-size: 16px; font-weight: 700; }
  .sp-notice-date { margin-top: 2px; font-size: 12px; color: var(--text-muted); }
  .sp-notice-body { white-space: pre-wrap; font-size: 14px; line-height: 1.65; margin: 12px 0 0; word-break: break-word; color: var(--text); }

  .sp-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    font-size: 16px; box-sizing: border-box; margin-bottom: 14px;
  }
  .sp-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .sp-field-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: var(--text); }

  .sp-banner { margin: 0 0 14px; padding: 11px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; line-height: 1.5; word-break: break-word; }
  .sp-banner.is-error { background: var(--danger-soft); color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.3); }
  .sp-banner.is-success { background: var(--success-soft); color: var(--success); border: 1px solid rgba(34, 197, 94, 0.3); }

  .sp-signout {
    width: 100%; height: 46px; border-radius: 12px; border: none; font-weight: 700;
    background: var(--danger-soft); color: var(--danger);
    display: flex; align-items: center; justify-content: center; gap: 8px;
  }

  .sp-badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
  .sp-badge-present { background: var(--success-soft); color: var(--success); }
  .sp-badge-late { background: var(--warning-soft); color: var(--warning); }
  .sp-badge-absent { background: var(--danger-soft); color: var(--danger); }
  .sp-badge-excused { background: var(--surface-2); color: var(--text-muted); }

  .sp-skel {
    position: relative; overflow: hidden; background: var(--surface-2);
    border-radius: 6px; flex-shrink: 0;
  }
  .sp-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 50%, transparent 100%);
    animation: sp-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes sp-shimmer { 100% { transform: translateX(100%); } }
  @keyframes sp-up {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: none; }
  }

  .sp-setup { max-width: 420px; margin: 40px auto 0; padding: 26px; }
  .sp-setup-mark {
    width: 48px; height: 48px; border-radius: 14px; margin-bottom: 14px;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    color: #0f172a; display: flex; align-items: center; justify-content: center;
  }
  .sp-setup-title { margin: 0 0 4px; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }

  @media (max-width: 768px) {
    .sp-page { padding-bottom: 130px; }
    .sp-tabs {
      position: fixed;
      left: 12px;
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      z-index: 90;
      margin: 0;
      padding: 6px;
      border-radius: 22px;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 4px;
      overflow: visible;
      background: var(--surface);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-lg);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      animation: sp-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
    }
    .sp-tab {
      flex-direction: column;
      gap: 4px;
      min-width: 0;
      min-height: 56px;
      padding: 6px 2px;
      border-radius: 16px;
      font-size: 11px;
      line-height: 1;
      white-space: normal;
    }
    .sp-tab.is-active { background: var(--primary-soft); color: var(--primary-hover); }
    .sp-hero { padding: 18px; }
    .sp-hero-name { font-size: 19px; }
    .sp-avatar { width: 48px; height: 48px; font-size: 16px; }
    .sp-select { max-width: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .sp-skel::after { animation: none; }
    .sp-hero, .sp-tabs { animation: none; }
  }
`

const TABS = [
  { key: 'home', label: 'Home', icon: HomeIcon },
  { key: 'results', label: 'Results', icon: BookOpen },
  { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'account', label: 'Account', icon: User },
]

const STATUS_LABEL = { present: 'Present', late: 'Late', absent: 'Absent', excused: 'Excused' }
const STATUS_CLASS = { present: 'sp-badge-present', late: 'sp-badge-late', absent: 'sp-badge-absent', excused: 'sp-badge-excused' }

function fmtDate(value) {
  if (!value) return '—'
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-KE', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function fmtDateTime(value) {
  if (!value) return ''
  return new Date(value).toLocaleString('en-KE', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function termLabel(t) {
  const year = t.academic_years?.name
  return year ? `${year} — ${t.name}` : t.name
}

// Newest academic year first, then term order
function sortTerms(terms) {
  return [...terms].sort((a, b) => {
    const ya = a.academic_years?.name ?? ''
    const yb = b.academic_years?.name ?? ''
    if (ya !== yb) return yb.localeCompare(ya)
    return (a.name ?? '').localeCompare(b.name ?? '')
  })
}

function initialsOf(name) {
  return (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function Sk({ w = '100%', h = 14, style }) {
  return <div className="sp-skel" style={{ width: w, height: h, borderRadius: 6, ...style }} />
}

function PortalSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading your portal">
      <div className="ui-card" style={{ padding: 22, marginBottom: 18, display: 'flex', gap: 16, alignItems: 'center' }}>
        <Sk w={56} h={56} style={{ borderRadius: 999 }} />
        <div style={{ flex: 1 }}>
          <Sk w="40%" h={11} />
          <Sk w="65%" h={20} style={{ marginTop: 10 }} />
        </div>
      </div>
      <div className="sp-tiles">
        {[0, 1, 2].map((i) => (
          <div key={i} className="ui-card sp-tile">
            <Sk w="50%" h={11} />
            <Sk w="40%" h={24} style={{ marginTop: 8 }} />
          </div>
        ))}
      </div>
      <div className="ui-card sp-card">
        <Sk w="40%" h={15} />
        <Sk w="100%" h={12} style={{ marginTop: 16 }} />
        <Sk w="85%" h={12} style={{ marginTop: 12 }} />
      </div>
    </div>
  )
}

// Used on first sign-in and on the Account tab
function PasswordForm({ onSaved }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Use at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }

    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({
      password,
      data: { must_change_password: false },
    })
    setBusy(false)

    if (err) {
      setError(err.message)
      return
    }
    setPassword('')
    setConfirm('')
    onSaved?.()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label className="sp-field-label" htmlFor="sp-new">New password</label>
      <input
        id="sp-new"
        type="password"
        className="sp-input"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        disabled={busy}
      />

      <label className="sp-field-label" htmlFor="sp-confirm">Confirm new password</label>
      <input
        id="sp-confirm"
        type="password"
        className="sp-input"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        autoComplete="new-password"
        disabled={busy}
      />

      {error && <p className="sp-banner is-error" role="alert">{error}</p>}

      <button type="submit" className="primary" disabled={busy} style={{ width: '100%', height: 46, borderRadius: 12 }}>
        {busy ? 'Saving…' : 'Save password'}
      </button>
    </form>
  )
}

function FirstPassword() {
  return (
    <div className="sp-page">
      <style>{css}</style>
      <div className="ui-card sp-setup">
        <div className="sp-setup-mark" aria-hidden="true">
          <User size={22} />
        </div>
        <h1 className="sp-setup-title">Choose your password</h1>
        <p className="sp-muted" style={{ marginBottom: 20 }}>
          Your school's starting password can only be used once. Choose your own now.
        </p>
        <PasswordForm />
      </div>
      <div style={{ maxWidth: 420, margin: '0 auto' }}>
        <StudentFooter />
      </div>
    </div>
  )
}

function Hero({ student }) {
  return (
    <section className="sp-hero" aria-label="Student details">
      <div className="sp-avatar" aria-hidden="true">{initialsOf(student.full_name)}</div>
      <div className="sp-hero-body">
        <p className="sp-hero-label">Welcome back</p>
        <h1 className="sp-hero-name">{student.full_name}</h1>
        <div className="sp-chips">
          <span className="sp-chip">Adm {student.admission_number}</span>
          <span className="sp-chip">{student.classes?.name ?? 'No class'}</span>
          {student.streams?.name && <span className="sp-chip">{student.streams.name}</span>}
        </div>
      </div>
    </section>
  )
}

function Home({ data, onGo }) {
  const current = sortTerms(data.terms).find((t) => t.is_current) ?? null
  const inTerm = current ? data.assessments.filter((a) => a.term_id === current.id) : []
  const inTermIds = new Set(inTerm.map((a) => a.id))
  const marksThisTerm = data.marks.filter((m) => inTermIds.has(m.assessment_id)).length

  const records = data.attendance
  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length
  const rate = records.length ? Math.round((attended / records.length) * 100) : null

  const latest = data.notices.slice(0, 3)

  return (
    <>
      <div className="sp-tiles">
        <div className="ui-card sp-tile">
          <span className="sp-tile-icon" aria-hidden="true"><Trophy size={16} /></span>
          <div className="sp-label">Current term</div>
          <div className="sp-value" style={{ fontSize: 16 }}>{current ? current.name : 'Not set'}</div>
        </div>
        <div className="ui-card sp-tile">
          <span className="sp-tile-icon" aria-hidden="true"><BookOpen size={16} /></span>
          <div className="sp-label">Marks this term</div>
          <div className="sp-value">{marksThisTerm}</div>
        </div>
        <div className="ui-card sp-tile">
          <span className="sp-tile-icon" aria-hidden="true"><TrendingUp size={16} /></span>
          <div className="sp-label">Attendance rate</div>
          <div className="sp-value">{rate == null ? '—' : `${rate}%`}</div>
        </div>
      </div>

      <div className="ui-card sp-card">
        <div className="sp-card-head">
          <h2 className="sp-card-title">Latest notices</h2>
          {data.notices.length > 3 && (
            <button type="button" onClick={() => onGo('notices')} style={{ padding: '6px 12px', fontSize: 12, borderRadius: 999 }}>
              See all
            </button>
          )}
        </div>

        {latest.length === 0 && <p className="sp-muted">No notices yet.</p>}

        {latest.map((n) => (
          <div key={n.id} className="sp-row">
            <div className="sp-row-main">
              <div className="sp-row-title">{n.title}</div>
              <div className="sp-row-sub">{fmtDateTime(n.created_at)}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function Results({ data }) {
  const sortedTerms = useMemo(() => sortTerms(data.terms), [data.terms])
  const defaultTermId = sortedTerms.find((t) => t.is_current)?.id ?? sortedTerms[0]?.id ?? ''
  const [picked, setPicked] = useState('')
  const termId = picked || defaultTermId

  const marksByAssessment = useMemo(() => {
    const map = new Map()
    for (const m of data.marks) {
      if (!map.has(m.assessment_id)) map.set(m.assessment_id, [])
      map.get(m.assessment_id).push(m)
    }
    return map
  }, [data.marks])

  if (sortedTerms.length === 0) {
    return (
      <div className="ui-card sp-card sp-empty">
        <p className="sp-muted">No terms have been set up yet.</p>
      </div>
    )
  }

  const assessments = data.assessments.filter((a) => a.term_id === termId)

  return (
    <>
      <select
        className="sp-select"
        value={termId}
        onChange={(e) => setPicked(e.target.value)}
        aria-label="Choose a term"
      >
        {sortedTerms.map((t) => (
          <option key={t.id} value={t.id}>{termLabel(t)}</option>
        ))}
      </select>

      {assessments.length === 0 && (
        <div className="ui-card sp-card sp-empty">
          <p className="sp-muted">No assessments for this term yet.</p>
        </div>
      )}

      {assessments.map((a) => {
        const rows = [...(marksByAssessment.get(a.id) ?? [])].sort((x, y) =>
          (x.subjects?.name ?? '').localeCompare(y.subjects?.name ?? '')
        )
        const scores = rows.map((r) => Number(r.score)).filter((n) => !Number.isNaN(n))
        const mean = scores.length ? scores.reduce((sum, n) => sum + n, 0) / scores.length : null
        const meanLevel = mean == null ? null : levelFor(mean)

        return (
          <section key={a.id} className="ui-card sp-card">
            <div className="sp-card-head">
              <h2 className="sp-card-title">{a.name}</h2>
              {mean != null && (
                <span className="sp-muted">
                  Mean <strong style={{ color: 'var(--text)' }}>{mean.toFixed(1)}</strong>
                  {meanLevel?.level ? ` · ${meanLevel.level}` : ''}
                </span>
              )}
            </div>

            {rows.length === 0 && <p className="sp-muted">No marks recorded yet.</p>}

            {rows.map((r) => {
              const lvl = r.score == null ? null : levelFor(Number(r.score))
              return (
                <div key={`${r.assessment_id}-${r.subject_id}`} className="sp-row">
                  <span className="sp-row-title">{r.subjects?.name ?? 'Subject'}</span>
                  <span className="sp-score">
                    <strong>{r.score ?? '—'}</strong>
                    {lvl?.level && (
                      <span className="sp-level" style={{ color: lvl.color }}>{lvl.level}</span>
                    )}
                  </span>
                </div>
              )
            })}
          </section>
        )
      })}
    </>
  )
}

function Attendance({ data }) {
  const records = data.attendance
  const counts = useMemo(() => {
    const c = { present: 0, late: 0, absent: 0, excused: 0 }
    for (const r of records) {
      if (c[r.status] !== undefined) c[r.status]++
    }
    return c
  }, [records])

  const total = records.length
  const attended = counts.present + counts.late
  const rate = total ? Math.round((attended / total) * 100) : null

  return (
    <>
      <div className="sp-tiles">
        <div className="ui-card sp-tile">
          <span className="sp-tile-icon" aria-hidden="true"><TrendingUp size={16} /></span>
          <div className="sp-label">Attendance rate</div>
          <div className="sp-value">{rate == null ? '—' : `${rate}%`}</div>
        </div>
        <div className="ui-card sp-tile">
          <div className="sp-label">Present</div>
          <div className="sp-value" style={{ color: 'var(--success)' }}>{counts.present}</div>
        </div>
        <div className="ui-card sp-tile">
          <div className="sp-label">Late</div>
          <div className="sp-value" style={{ color: 'var(--warning)' }}>{counts.late}</div>
        </div>
        <div className="ui-card sp-tile">
          <div className="sp-label">Absent</div>
          <div className="sp-value" style={{ color: 'var(--danger)' }}>{counts.absent}</div>
        </div>
      </div>

      <div className="ui-card sp-card">
        <div className="sp-card-head">
          <h2 className="sp-card-title">Daily record</h2>
          {total > 0 && <span className="sp-muted">{total} {total === 1 ? 'day' : 'days'}</span>}
        </div>

        {records.length === 0 && <p className="sp-muted">No attendance has been recorded yet.</p>}

        {records.map((r, i) => (
          <div key={`${r.date}-${i}`} className="sp-row">
            <div className="sp-row-main">
              <div className="sp-row-title">{fmtDate(r.date)}</div>
              {r.notes && <div className="sp-row-sub">{r.notes}</div>}
            </div>
            <span className={`sp-badge ${STATUS_CLASS[r.status] ?? 'sp-badge-excused'}`}>
              {STATUS_LABEL[r.status] ?? r.status}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

function Notices({ data }) {
  if (data.notices.length === 0) {
    return (
      <div className="ui-card sp-card sp-empty">
        <p className="sp-muted">No notices yet.</p>
      </div>
    )
  }
  return data.notices.map((n) => (
    <article key={n.id} className="ui-card sp-card sp-notice">
      <h2 className="sp-notice-title">{n.title}</h2>
      <div className="sp-notice-date">{fmtDateTime(n.created_at)}</div>
      <p className="sp-notice-body">{n.body}</p>
    </article>
  ))
}

function Account({ data, onSignOut, signingOut }) {
  const [saved, setSaved] = useState(false)
  const s = data.student

  return (
    <>
      <div className="ui-card sp-card">
        <div className="sp-card-head">
          <h2 className="sp-card-title">My details</h2>
        </div>
        <div className="sp-row"><span className="sp-muted">Full name</span><strong>{s.full_name}</strong></div>
        <div className="sp-row"><span className="sp-muted">Admission number</span><strong>{s.admission_number}</strong></div>
        <div className="sp-row"><span className="sp-muted">Class</span><strong>{s.classes?.name ?? '—'}</strong></div>
        <div className="sp-row"><span className="sp-muted">Stream</span><strong>{s.streams?.name ?? '—'}</strong></div>
      </div>

      <div className="ui-card sp-card">
        <h2 className="sp-card-title" style={{ marginBottom: 6 }}>Change password</h2>
        <p className="sp-muted" style={{ marginBottom: 16 }}>
          Use at least 8 characters. Choose something only you know.
        </p>
        {saved && <p className="sp-banner is-success" role="status">Password changed.</p>}
        <PasswordForm onSaved={() => setSaved(true)} />
      </div>

      <button type="button" className="sp-signout" onClick={onSignOut} disabled={signingOut}>
        <LogOut size={16} aria-hidden="true" />
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
    </>
  )
}

function Portal() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('home')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [data, setData] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setLoadError('')

      const { data: student, error: sErr } = await supabase
        .from('students')
        .select('id, school_id, full_name, admission_number, status, classes(name), streams(name)')
        .maybeSingle()

      if (!active) return
      if (sErr) {
        setLoadError(sErr.message)
        setLoading(false)
        return
      }
      if (!student) {
        setData({ student: null })
        setLoading(false)
        return
      }

      const [termRes, asmRes, markRes, attRes, noticeRes] = await Promise.all([
        supabase.from('terms').select('id, name, is_current, academic_years(name)'),
        supabase
          .from('assessments')
          .select('id, name, term_id, max_score, deadline')
          .eq('school_id', student.school_id),
        supabase
          .from('marks')
          .select('assessment_id, subject_id, score, subjects(name)')
          .eq('student_id', student.id),
        supabase
          .from('attendance')
          .select('date, status, notes')
          .eq('student_id', student.id)
          .order('date', { ascending: false }),
        supabase
          .from('announcements')
          .select('id, title, body, audience, created_at')
          .order('created_at', { ascending: false })
          .limit(50),
      ])

      if (!active) return

      const firstError = [termRes, asmRes, markRes, attRes, noticeRes].find((r) => r.error)?.error
      if (firstError) {
        setLoadError(firstError.message)
        setLoading(false)
        return
      }

      setData({
        student,
        terms: termRes.data ?? [],
        assessments: asmRes.data ?? [],
        marks: markRes.data ?? [],
        attendance: attRes.data ?? [],
        notices: noticeRes.data ?? [],
      })
      setLoading(false)
    }

    load()
    return () => {
      active = false
    }
  }, [reloadKey])

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await supabase.auth.signOut()
      navigate('/student', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="sp-page">
      <style>{css}</style>

      <div className="sp-inner">
        {loading && <PortalSkeleton />}

        {!loading && data?.student && <Hero student={data.student} />}

        {!loading && data?.student && (
          <nav className="sp-tabs" aria-label="Portal sections">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tab === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  className={`sp-tab ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setTab(t.key)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span className="sp-tab-label">{t.label}</span>
                </button>
              )
            })}
          </nav>
        )}

        {loadError && (
          <p className="sp-banner is-error" role="alert">
            {loadError}{' '}
            <button type="button" onClick={() => setReloadKey((k) => k + 1)} style={{ marginLeft: 8, padding: '4px 10px', fontSize: 12, borderRadius: 999 }}>
              Try again
            </button>
          </p>
        )}

        {!loading && data && !data.student && (
          <div className="ui-card sp-card sp-empty">
            <p className="sp-muted">Your account is not active. Contact your school administrator.</p>
          </div>
        )}

        {!loading && data?.student && (
          <>
            {tab === 'home' && <Home data={data} onGo={setTab} />}
            {tab === 'results' && <Results data={data} />}
            {tab === 'attendance' && <Attendance data={data} />}
            {tab === 'notices' && <Notices data={data} />}
            {tab === 'account' && (
              <Account data={data} onSignOut={handleSignOut} signingOut={signingOut} />
            )}
          </>
        )}

        <StudentFooter />
      </div>
    </div>
  )
}

export default function StudentPortal() {
  const { user, loading } = useAuth()

  if (loading) return null
  if (!user || !isStudentUser(user)) return <Navigate to="/student" replace />
  if (user.user_metadata?.must_change_password) return <FirstPassword />
  return <Portal />
}