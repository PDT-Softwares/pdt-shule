import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  Home as HomeIcon, BookOpen, CalendarCheck, Bell, Settings as SettingsIcon,
  LogOut, Trophy, TrendingUp, ChevronDown, ChevronUp, Printer, Award,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { isStudentUser } from '../lib/studentAccounts'
import { levelFor } from '../lib/assessmentUtils'
import { APP_NAME, APP_VERSION, DEVELOPER, SUPPORT_EMAIL } from '../lib/appInfo'
import PrivacyPolicy from '../components/PrivacyPolicy'
import StudentBrand from '../components/StudentBrand'
import StudentFooter from '../components/StudentFooter'

const css = `
  .sp-page { min-height: 100vh; background: var(--bg); padding: 20px 16px 48px; }
  .sp-inner { max-width: 760px; margin: 0 auto; }
  .sp-topbar { display: flex; align-items: center; margin-bottom: 16px; }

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
  .sp-chip { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.5); }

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
  .sp-row-kv { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--border); font-size: 14px; }
  .sp-row-kv:last-child { border-bottom: none; }

  .sr-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
  .sr-select {
    height: 44px; padding: 0 14px; border-radius: 12px; min-width: 220px; max-width: 100%;
    border: 1px solid var(--border); background: var(--surface); color: var(--text);
    font-size: 16px; box-sizing: border-box;
  }
  .sr-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .sr-print-btn {
    display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px;
    border-radius: 12px; font-weight: 700;
  }
  .sr-overall { display: flex; align-items: center; gap: 14px; padding: 16px 18px; margin-bottom: 14px; }
  .sr-overall-icon {
    width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0;
    background: var(--primary-soft); color: var(--primary-hover);
    display: flex; align-items: center; justify-content: center;
  }
  .sr-label { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); }
  .sr-big { font-size: 22px; font-weight: 800; line-height: 1.2; margin-top: 2px; }
  .sr-card { padding: 0; overflow: hidden; margin-bottom: 14px; }
  .sr-card-head {
    display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap;
    padding: 14px 18px; border-bottom: 1px solid var(--border);
  }
  .sr-card-title { margin: 0; font-size: 15px; font-weight: 700; color: var(--text); }
  .sr-card-mean { font-size: 13px; color: var(--text-muted); }
  .sr-table { width: 100%; border-collapse: collapse; }
  .sr-table th {
    text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
    color: var(--text-muted); padding: 10px 18px; background: var(--surface-2); border-bottom: 1px solid var(--border);
  }
  .sr-table td { padding: 11px 18px; border-bottom: 1px solid var(--border); font-size: 14px; color: var(--text); }
  .sr-table tr:last-child td { border-bottom: none; }
  .sr-num { text-align: center; font-variant-numeric: tabular-nums; }
  .sr-level { font-weight: 800; font-size: 13px; }
  .sr-remark { color: var(--text-muted); font-size: 12px; }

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

  .sp-notice { border-left: 4px solid var(--primary); }
  .sp-notice-title { margin: 0; font-size: 16px; font-weight: 700; }
  .sp-notice-date { margin-top: 2px; font-size: 12px; color: var(--text-muted); }
  .sp-notice-body { white-space: pre-wrap; font-size: 14px; line-height: 1.65; margin: 12px 0 0; word-break: break-word; color: var(--text); }

  .sp-switch-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .sp-switch {
    position: relative; width: 52px; height: 30px; padding: 0; border-radius: 999px;
    border: 1px solid var(--border); background: var(--surface-2); box-shadow: none; flex-shrink: 0;
  }
  .sp-switch:hover:not(:disabled) { transform: none; }
  .sp-switch.is-on { background: var(--primary); border-color: var(--primary); }
  .sp-knob {
    position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%;
    background: #fff; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .sp-switch.is-on .sp-knob { transform: translateX(22px); }

  .sp-disclosure {
    width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 10px;
    padding: 4px 0; border: none; background: transparent; box-shadow: none;
    font-size: 15px; font-weight: 700; color: var(--text); text-align: left;
  }
  .sp-disclosure:hover:not(:disabled) { transform: none; color: var(--primary-hover); background: transparent; }
  .sp-policy { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border); }
  .sp-about { margin-top: 12px; padding-top: 4px; border-top: 1px solid var(--border); }

  .sp-signout {
    width: 100%; height: 46px; border-radius: 12px; border: none; font-weight: 700;
    background: var(--danger-soft); color: var(--danger);
    display: flex; align-items: center; justify-content: center; gap: 8px;
  }
  .sp-signout:hover:not(:disabled) { transform: none; background: var(--danger-soft); }
  .sp-signout:disabled { opacity: 0.6; cursor: not-allowed; }

  .sp-badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
  .sp-badge-present { background: var(--success-soft); color: var(--success); }
  .sp-badge-late { background: var(--warning-soft); color: var(--warning); }
  .sp-badge-absent { background: var(--danger-soft); color: var(--danger); }
  .sp-badge-excused { background: var(--surface-2); color: var(--text-muted); }

  .sp-setup { max-width: 420px; margin: 40px auto 0; padding: 26px; }
  .sp-setup-title { margin: 0 0 4px; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }

  .sp-skel { position: relative; overflow: hidden; background: var(--surface-2); border-radius: 6px; flex-shrink: 0; }
  .sp-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 50%, transparent 100%);
    animation: sp-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes sp-shimmer { 100% { transform: translateX(100%); } }
  @keyframes sp-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

  .sr-print-root { display: none; }

  @media (max-width: 640px) {
    .sr-select { min-width: 0; width: 100%; }
    .sr-table th, .sr-table td { padding: 10px 12px; }
    .sr-remark, .sr-remark-h { display: none; }
  }

  @media (max-width: 768px) {
    .sp-page { padding-bottom: 130px; }
    .sp-tabs {
      position: fixed; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      z-index: 90; margin: 0; padding: 6px; border-radius: 22px;
      display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; overflow: visible;
      background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow-lg);
      backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      animation: sp-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
    }
    .sp-tab {
      flex-direction: column; gap: 4px; min-width: 0; min-height: 56px; padding: 6px 2px;
      border-radius: 16px; font-size: 11px; line-height: 1; white-space: normal;
    }
    .sp-tab.is-active { background: var(--primary-soft); color: var(--primary-hover); }
    .sp-hero { padding: 18px; }
    .sp-hero-name { font-size: 19px; }
    .sp-avatar { width: 48px; height: 48px; font-size: 16px; }
  }

  @media print {
    body > *:not(.sr-print-root) { display: none !important; }
    .sr-print-root { display: block !important; position: absolute; left: 0; top: 0; width: 100%; }
    @page { size: A4 portrait; margin: 12mm; }
  }

  @media (prefers-reduced-motion: reduce) {
    .sp-skel::after { animation: none; }
    .sp-hero, .sp-tabs { animation: none; }
    .sp-knob { transition: none; }
  }
`

const printCss = `
  .rs-sheet { font-family: Georgia, 'Times New Roman', serif; color: #000; background: #fff; font-size: 11pt; line-height: 1.4; }
  .rs-head { display: flex; align-items: center; gap: 14px; border-bottom: 3px double #000; padding-bottom: 10px; }
  .rs-logo { width: 62px; height: 62px; object-fit: contain; }
  .rs-school { font-size: 16pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
  .rs-title { font-size: 12pt; font-weight: 700; margin-top: 4px; letter-spacing: 2px; text-transform: uppercase; }
  .rs-meta { font-size: 10pt; margin-top: 2px; }
  .rs-details { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin: 14px 0; padding-bottom: 10px; border-bottom: 1px solid #000; }
  .rs-detail { display: flex; gap: 8px; }
  .rs-key { font-weight: 700; min-width: 120px; font-size: 10pt; text-transform: uppercase; }
  .rs-val { border-bottom: 1px dotted #000; flex: 1; padding-bottom: 1px; }
  .rs-block { margin-bottom: 14px; page-break-inside: avoid; }
  .rs-block-title { font-size: 11pt; font-weight: 700; margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.5px; }
  .rs-table { width: 100%; border-collapse: collapse; }
  .rs-table th, .rs-table td { border: 1px solid #000; padding: 5px 8px; font-size: 10pt; }
  .rs-table th { background: #e8e8e8; text-transform: uppercase; font-size: 9pt; letter-spacing: 0.4px; text-align: left; }
  .rs-table .c { text-align: center; }
  .rs-table tfoot td { font-weight: 700; background: #f4f4f4; }
  .rs-summary { display: flex; justify-content: space-between; border: 1px solid #000; padding: 8px 12px; margin-top: 8px; font-size: 11pt; }
  .rs-sign { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; margin-top: 36px; }
  .rs-sign-line { border-top: 1px solid #000; padding-top: 4px; font-size: 9.5pt; }
  .rs-foot { margin-top: 22px; font-size: 8.5pt; color: #333; text-align: center; border-top: 1px solid #999; padding-top: 6px; }
`

const TABS = [
  { key: 'home', label: 'Home', icon: HomeIcon },
  { key: 'results', label: 'Results', icon: BookOpen },
  { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { key: 'notices', label: 'Notices', icon: Bell },
  { key: 'settings', label: 'Settings', icon: SettingsIcon },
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

function fmtLong(value) {
  return new Date(value).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })
}

function termLabel(t) {
  const year = t?.academic_years?.name
  return year ? `${year} — ${t.name}` : t?.name ?? ''
}

function sortTerms(terms) {
  return [...terms].sort((a, b) => {
    const ya = a.academic_years?.name ?? ''
    const yb = b.academic_years?.name ?? ''
    if (ya !== yb) return yb.localeCompare(ya)
    return (a.name ?? '').localeCompare(b.name ?? '')
  })
}

function initialsOf(name) {
  return (name ?? '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

// Builds the report for one term from the released assessments and marks
function buildTermReport(term, assessments, marks) {
  const groups = assessments
    .filter((a) => a.term_id === term?.id)
    .map((a) => {
      const rows = marks
        .filter((m) => m.assessment_id === a.id && m.score != null)
        .map((m) => {
          const score = Number(m.score)
          return { subject: m.subjects?.name ?? 'Subject', score, level: levelFor(score) }
        })
        .sort((x, y) => x.subject.localeCompare(y.subject))
      const scores = rows.map((r) => r.score)
      const mean = scores.length ? scores.reduce((s, n) => s + n, 0) / scores.length : null
      return { id: a.id, name: a.name, rows, mean, meanLevel: mean == null ? null : levelFor(mean) }
    })
    .filter((g) => g.rows.length > 0)

  const all = groups.flatMap((g) => g.rows.map((r) => r.score))
  const overall = all.length ? all.reduce((s, n) => s + n, 0) / all.length : null
  return { groups, overall, overallLevel: overall == null ? null : levelFor(overall) }
}

// A4 result slip. Rendered into <body>, visible only when printing.
function ResultsPrintSheet({ student, schoolName, term, report, printedOn }) {
  return (
    <div className="sr-print-root">
      <style>{printCss}</style>
      <div className="rs-sheet">
        <div className="rs-head">
          <img className="rs-logo" src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
          <div>
            <div className="rs-school">{schoolName || 'PDT Shule'}</div>
            <div className="rs-title">Student Result Slip</div>
            <div className="rs-meta">{termLabel(term)}</div>
          </div>
        </div>

        <div className="rs-details">
          <div className="rs-detail"><span className="rs-key">Name</span><span className="rs-val">{student.full_name}</span></div>
          <div className="rs-detail"><span className="rs-key">Admission No.</span><span className="rs-val">{student.admission_number}</span></div>
          <div className="rs-detail"><span className="rs-key">Class</span><span className="rs-val">{student.classes?.name ?? '—'}</span></div>
          <div className="rs-detail"><span className="rs-key">Stream</span><span className="rs-val">{student.streams?.name ?? '—'}</span></div>
        </div>

        {report.groups.map((g) => (
          <div key={g.id} className="rs-block">
            <h3 className="rs-block-title">{g.name}</h3>
            <table className="rs-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th className="c">Score</th>
                  <th className="c">Level</th>
                  <th>Remark</th>
                </tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.subject}>
                    <td>{r.subject}</td>
                    <td className="c">{r.score}</td>
                    <td className="c">{r.level?.level ?? '—'}</td>
                    <td>{r.level?.remark ?? ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Mean</td>
                  <td className="c">{g.mean == null ? '—' : g.mean.toFixed(1)}</td>
                  <td className="c">{g.meanLevel?.level ?? '—'}</td>
                  <td>{g.meanLevel?.remark ?? ''}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ))}

        {report.overall != null && (
          <div className="rs-summary">
            <span>Term average</span>
            <span>
              <strong>{report.overall.toFixed(1)}</strong>
              {report.overallLevel ? ` · ${report.overallLevel.level} (${report.overallLevel.remark})` : ''}
            </span>
          </div>
        )}

        <div className="rs-sign">
          <div className="rs-sign-line">Class Teacher's Signature</div>
          <div className="rs-sign-line">Head Teacher's Signature &amp; Stamp</div>
        </div>

        <div className="rs-foot">Printed {fmtLong(printedOn)} · Generated by PDT Shule</div>
      </div>
    </div>
  )
}

function StudentResults({ data, schoolName }) {
  const terms = useMemo(() => sortTerms(data.terms ?? []), [data.terms])
  const defaultTerm = terms.find((t) => t.is_current) ?? terms[0]
  const [picked, setPicked] = useState('')
  const [printing, setPrinting] = useState(false)

  const termId = picked || defaultTerm?.id || ''
  const term = terms.find((t) => t.id === termId)
  const report = useMemo(
    () => buildTermReport(term, data.assessments ?? [], data.marks ?? []),
    [term, data.assessments, data.marks]
  )

  useEffect(() => {
    const clear = () => setPrinting(false)
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  function startPrint() {
    setPrinting(true)
    window.setTimeout(() => window.print(), 80)
  }

  if (terms.length === 0) {
    return <div className="ui-card sp-card sp-empty"><p className="sp-muted">No terms have been set up yet.</p></div>
  }

  return (
    <>
      <div className="sr-top">
        <select className="sr-select" value={termId} onChange={(e) => setPicked(e.target.value)} aria-label="Choose a term">
          {terms.map((t) => (
            <option key={t.id} value={t.id}>{termLabel(t)}</option>
          ))}
        </select>

        {report.groups.length > 0 && (
          <button type="button" className="primary sr-print-btn" onClick={startPrint}>
            <Printer size={16} aria-hidden="true" /> Print result slip
          </button>
        )}
      </div>

      {report.groups.length === 0 ? (
        <div className="ui-card sp-card sp-empty">
          <p className="sp-muted">No results have been released for this term yet. Your school will publish them when they are ready.</p>
        </div>
      ) : (
        <>
          {report.overall != null && (
            <div className="ui-card sr-overall">
              <span className="sr-overall-icon" aria-hidden="true"><Award size={20} /></span>
              <div>
                <div className="sr-label">Term average</div>
                <div className="sr-big">
                  {report.overall.toFixed(1)}
                  {report.overallLevel && (
                    <span style={{ fontSize: 14, color: report.overallLevel.color, marginLeft: 10 }}>
                      {report.overallLevel.level} · {report.overallLevel.remark}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {report.groups.map((g) => (
            <section key={g.id} className="ui-card sr-card">
              <div className="sr-card-head">
                <h2 className="sr-card-title">{g.name}</h2>
                {g.mean != null && (
                  <span className="sr-card-mean">
                    Mean <strong style={{ color: 'var(--text)' }}>{g.mean.toFixed(1)}</strong>
                    {g.meanLevel ? ` · ${g.meanLevel.level}` : ''}
                  </span>
                )}
              </div>
              <table className="sr-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th className="sr-num">Score</th>
                    <th className="sr-num">Level</th>
                    <th className="sr-remark-h">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((r) => (
                    <tr key={r.subject}>
                      <td style={{ fontWeight: 600 }}>{r.subject}</td>
                      <td className="sr-num"><strong>{r.score}</strong></td>
                      <td className="sr-num">
                        {r.level && <span className="sr-level" style={{ color: r.level.color }}>{r.level.level}</span>}
                      </td>
                      <td className="sr-remark">{r.level?.remark ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </>
      )}

      {printing && createPortal(
        <ResultsPrintSheet
          student={data.student}
          schoolName={schoolName}
          term={term}
          report={report}
          printedOn={new Date()}
        />,
        document.body
      )}
    </>
  )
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

function PasswordForm({ onSaved }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('Use at least 8 characters.')
    if (password !== confirm) return setError('The two passwords do not match.')

    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({
      password,
      data: { must_change_password: false },
    })
    setBusy(false)

    if (err) return setError(err.message)
    setPassword('')
    setConfirm('')
    onSaved?.()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label className="sp-field-label" htmlFor="sp-new">New password</label>
      <input id="sp-new" type="password" className="sp-input" value={password}
        onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" disabled={busy} />

      <label className="sp-field-label" htmlFor="sp-confirm">Confirm new password</label>
      <input id="sp-confirm" type="password" className="sp-input" value={confirm}
        onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" disabled={busy} />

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
        <div style={{ marginBottom: 20 }}><StudentBrand /></div>
        <h1 className="sp-setup-title">Choose your password</h1>
        <p className="sp-muted" style={{ marginBottom: 20 }}>
          Your school's starting password can only be used once. Choose your own now.
        </p>
        <PasswordForm />
      </div>
      <div style={{ maxWidth: 420, margin: '0 auto' }}><StudentFooter /></div>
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
  const inTermIds = new Set(data.assessments.filter((a) => a.term_id === current?.id).map((a) => a.id))
  const releasedThisTerm = data.marks.filter((m) => inTermIds.has(m.assessment_id)).length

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
          <div className="sp-label">Results released</div>
          <div className="sp-value">{releasedThisTerm}</div>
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

function Attendance({ data }) {
  const records = data.attendance
  const counts = useMemo(() => {
    const c = { present: 0, late: 0, absent: 0, excused: 0 }
    for (const r of records) if (c[r.status] !== undefined) c[r.status]++
    return c
  }, [records])

  const total = records.length
  const rate = total ? Math.round(((counts.present + counts.late) / total) * 100) : null

  return (
    <>
      <div className="sp-tiles">
        <div className="ui-card sp-tile">
          <span className="sp-tile-icon" aria-hidden="true"><TrendingUp size={16} /></span>
          <div className="sp-label">Attendance rate</div>
          <div className="sp-value">{rate == null ? '—' : `${rate}%`}</div>
        </div>
        <div className="ui-card sp-tile"><div className="sp-label">Present</div><div className="sp-value" style={{ color: 'var(--success)' }}>{counts.present}</div></div>
        <div className="ui-card sp-tile"><div className="sp-label">Late</div><div className="sp-value" style={{ color: 'var(--warning)' }}>{counts.late}</div></div>
        <div className="ui-card sp-tile"><div className="sp-label">Absent</div><div className="sp-value" style={{ color: 'var(--danger)' }}>{counts.absent}</div></div>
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
    return <div className="ui-card sp-card sp-empty"><p className="sp-muted">No notices yet.</p></div>
  }
  return data.notices.map((n) => (
    <article key={n.id} className="ui-card sp-card sp-notice">
      <h2 className="sp-notice-title">{n.title}</h2>
      <div className="sp-notice-date">{fmtDateTime(n.created_at)}</div>
      <p className="sp-notice-body">{n.body}</p>
    </article>
  ))
}

function SettingsTab({ data, schoolName, onSignOut, signingOut }) {
  const s = data.student
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  const [saved, setSaved] = useState(false)
  const [showPolicy, setShowPolicy] = useState(false)
  const [showAbout, setShowAbout] = useState(false)

  return (
    <>
      <div className="ui-card sp-card">
        <h2 className="sp-card-title" style={{ marginBottom: 10 }}>My details</h2>
        <div className="sp-row-kv"><span className="sp-muted">Full name</span><strong>{s.full_name}</strong></div>
        <div className="sp-row-kv"><span className="sp-muted">School</span><strong>{schoolName || '—'}</strong></div>
        <div className="sp-row-kv"><span className="sp-muted">Admission number</span><strong>{s.admission_number}</strong></div>
        <div className="sp-row-kv"><span className="sp-muted">Class</span><strong>{s.classes?.name ?? '—'}</strong></div>
        <div className="sp-row-kv"><span className="sp-muted">Stream</span><strong>{s.streams?.name ?? '—'}</strong></div>
      </div>

      <div className="ui-card sp-card">
        <h2 className="sp-card-title" style={{ marginBottom: 12 }}>Appearance</h2>
        <div className="sp-switch-row">
          <div>
            <div className="sp-row-title">Dark mode</div>
            <div className="sp-muted">{dark ? 'On' : 'Off'} · saved on this device</div>
          </div>
          <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode"
            onClick={toggle} className={`sp-switch ${dark ? 'is-on' : ''}`}>
            <span className="sp-knob" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="ui-card sp-card">
        <h2 className="sp-card-title" style={{ marginBottom: 6 }}>Change password</h2>
        <p className="sp-muted" style={{ marginBottom: 16 }}>Use at least 8 characters. Choose something only you know.</p>
        {saved && <p className="sp-banner is-success" role="status">Password changed.</p>}
        <PasswordForm onSaved={() => setSaved(true)} />
      </div>

      <div className="ui-card sp-card">
        <button type="button" className="sp-disclosure" aria-expanded={showPolicy} onClick={() => setShowPolicy((v) => !v)}>
          <span>Privacy policy</span>
          {showPolicy ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>
        {showPolicy && <div className="sp-policy"><PrivacyPolicy /></div>}
      </div>

      <div className="ui-card sp-card">
        <button type="button" className="sp-disclosure" aria-expanded={showAbout} onClick={() => setShowAbout((v) => !v)}>
          <span>About {APP_NAME}</span>
          {showAbout ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>
        {showAbout && (
          <div className="sp-about">
            <div className="sp-row-kv"><span className="sp-muted">Version</span><strong>{APP_VERSION}</strong></div>
            <div className="sp-row-kv"><span className="sp-muted">Developed by</span><strong>{DEVELOPER}</strong></div>
            <div className="sp-row-kv"><span className="sp-muted">Support</span><strong>{SUPPORT_EMAIL || 'Your school administrator'}</strong></div>
          </div>
        )}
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
  const [schoolName, setSchoolName] = useState('')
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

      const [termRes, asmRes, markRes, attRes, noticeRes, relRes, schoolRes] = await Promise.all([
        supabase.from('terms').select('id, name, is_current, academic_years(name)'),
        supabase.from('assessments').select('id, name, term_id, max_score, deadline').eq('school_id', student.school_id),
        supabase.from('marks').select('assessment_id, subject_id, score, subjects(name)').eq('student_id', student.id),
        supabase.from('attendance').select('date, status, notes').eq('student_id', student.id).order('date', { ascending: false }),
        supabase.from('announcements').select('id, title, body, audience, created_at').order('created_at', { ascending: false }).limit(50),
        supabase.from('report_releases').select('assessment_id').eq('student_id', student.id),
        supabase.from('schools').select('name').eq('id', student.school_id).maybeSingle(),
      ])

      if (!active) return

      const firstError = [termRes, asmRes, markRes, attRes, noticeRes, relRes].find((r) => r.error)?.error
      if (firstError) {
        setLoadError(firstError.message)
        setLoading(false)
        return
      }

      // Only results the school has released for printing are shown
      const released = new Set((relRes.data ?? []).map((r) => r.assessment_id))

      setSchoolName(schoolRes?.data?.name ?? '')
      setData({
        student,
        terms: termRes.data ?? [],
        assessments: (asmRes.data ?? []).filter((a) => released.has(a.id)),
        marks: (markRes.data ?? []).filter((m) => released.has(m.assessment_id)),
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
        <div className="sp-topbar"><StudentBrand size="sm" /></div>

        {loading && <PortalSkeleton />}

        {!loading && data?.student && <Hero student={data.student} />}

        {!loading && data?.student && (
          <nav className="sp-tabs" aria-label="Portal sections">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tab === t.key
              return (
                <button key={t.key} type="button" className={`sp-tab ${active ? 'is-active' : ''}`}
                  aria-pressed={active} onClick={() => setTab(t.key)}>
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
            <button type="button" onClick={() => setReloadKey((k) => k + 1)}
              style={{ marginLeft: 8, padding: '4px 10px', fontSize: 12, borderRadius: 999 }}>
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
            {tab === 'results' && <StudentResults data={data} schoolName={schoolName} />}
            {tab === 'attendance' && <Attendance data={data} />}
            {tab === 'notices' && <Notices data={data} />}
            {tab === 'settings' && (
              <SettingsTab data={data} schoolName={schoolName} onSignOut={handleSignOut} signingOut={signingOut} />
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