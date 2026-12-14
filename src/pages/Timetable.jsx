import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Sparkles, X, Loader2, Settings as SettingsIcon, Printer, User, BookOpen } from 'lucide-react'
import { useTimetable } from '../hooks/useTimetable'
import { useClasses } from '../hooks/useClasses'
import { useSubjects } from '../hooks/useSubjects'
import { useTerms } from '../hooks/useTerms'
import { useSchool } from '../contexts/SchoolContext'
import { supabase } from '../lib/supabase'
import { callGemini } from '../lib/gemini'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const WEEK_DAYS = [
  { value: 1, label: 'Mon', long: 'Monday' },
  { value: 2, label: 'Tue', long: 'Tuesday' },
  { value: 3, label: 'Wed', long: 'Wednesday' },
  { value: 4, label: 'Thu', long: 'Thursday' },
  { value: 5, label: 'Fri', long: 'Friday' },
]

const SCHOOL_LEVELS = [
  { value: 'primary', label: 'Primary' },
  { value: 'junior_secondary', label: 'Junior Secondary' },
  { value: 'senior_secondary', label: 'Senior Secondary' },
]

const pageCss = `
  .tt-page { padding-bottom: 40px; }

  .tt-header {
    display: flex; justify-content: space-between; align-items: flex-end;
    gap: 16px; flex-wrap: wrap; margin-bottom: 20px;
  }
  .tt-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .tt-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .tt-actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .tt-btn {
    display: inline-flex; align-items: center; justify-content: center;
    gap: 6px; border-radius: 999px; white-space: nowrap;
  }

  .tt-filters {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px; align-items: end; padding: 16px; margin-bottom: 16px;
  }
  .tt-caption {
    display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700;
    letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted);
  }
  .tt-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box;
  }
  .tt-input:focus {
    outline: none; border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .tt-input:disabled { opacity: 0.6; cursor: not-allowed; }

  .tt-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; line-height: 1.5; border: 1px solid;
    word-break: break-word;
  }
  .tt-banner.is-error { background: var(--danger-soft); color: var(--danger); border-color: rgba(239, 68, 68, 0.3); }
  .tt-banner.is-warning { background: var(--warning-soft); color: var(--warning); border-color: rgba(245, 158, 11, 0.35); }
  .tt-banner.is-info { background: var(--surface-2); color: var(--text); border-color: var(--border); }

  .tt-section { padding: 20px; margin-bottom: 20px; }
  .tt-section-head {
    display: flex; justify-content: space-between; align-items: center;
    gap: 12px; flex-wrap: wrap; margin-bottom: 14px;
  }
  .tt-section-title {
    margin: 0; font-size: 16px; font-weight: 700;
    display: flex; align-items: center; gap: 8px;
  }
  .tt-section-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }

  .tt-table-wrap {
    overflow-x: auto; border: 1px solid var(--border); border-radius: 12px;
    -webkit-overflow-scrolling: touch;
  }
  .tt-table {
    width: 100%; min-width: 760px; border-collapse: separate;
    border-spacing: 0; table-layout: fixed;
  }
  .tt-table th, .tt-table td {
    border-bottom: 1px solid var(--border); border-right: 1px solid var(--border);
    padding: 8px; text-align: center; vertical-align: middle; font-size: 13px;
  }
  .tt-table tr > *:last-child { border-right: none; }
  .tt-table tbody tr:last-child > * { border-bottom: none; }

  .tt-corner, .tt-day {
    text-align: left; width: 96px; font-weight: 700;
    background: var(--surface-2); color: var(--text);
  }
  .tt-period-head { background: var(--surface-2); }
  .tt-period-num { font-weight: 700; font-size: 12px; }
  .tt-period-time { font-size: 10px; color: var(--text-muted); margin-top: 2px; }
  .tt-break-head, .tt-break-cell {
    background: repeating-linear-gradient(45deg, var(--surface-2), var(--surface-2) 6px, var(--surface) 6px, var(--surface) 12px);
  }
  .tt-break-head {
    font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
    color: var(--text-muted); text-transform: uppercase;
  }

  .tt-cell {
    width: 100%; min-height: 60px; padding: 6px;
    display: flex; align-items: center; justify-content: center;
    border: 1px dashed var(--border); border-radius: 10px;
    background: var(--surface); color: var(--text); box-shadow: none;
  }
  .tt-cell.has-slot {
    border-style: solid; border-color: transparent; background: var(--primary-soft);
  }
  .tt-cell.is-static { cursor: default; }
  button.tt-cell { cursor: pointer; }
  button.tt-cell:hover:not(:disabled) {
    transform: none; border-color: var(--primary);
  }

  .tt-slot { display: flex; flex-direction: column; gap: 2px; min-width: 0; width: 100%; }
  .tt-subject {
    font-weight: 700; font-size: 12px; line-height: 1.3;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .tt-meta { font-size: 10px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tt-empty { font-size: 12px; color: var(--text-muted); }

  .tt-mobile { display: none; }
  .tt-day-card { padding: 14px; margin-bottom: 10px; }
  .tt-day-title { margin: 0 0 10px; font-size: 14px; font-weight: 700; }
  .tt-day-list {
    list-style: none; margin: 0; padding: 0;
    display: flex; flex-direction: column; gap: 6px;
  }
  .tt-row-btn, .tt-row-static {
    width: 100%; min-height: 48px; padding: 10px 12px;
    display: flex; align-items: center; gap: 10px;
    border-radius: 10px; border: 1px solid var(--border);
    background: var(--surface); color: var(--text);
    text-align: left; box-shadow: none; box-sizing: border-box;
  }
  .tt-row-btn { cursor: pointer; }
  .tt-row-btn:hover:not(:disabled) { transform: none; border-color: var(--primary); }
  .tt-row-btn.has-slot, .tt-row-static.has-slot {
    background: var(--primary-soft); border-color: transparent;
  }
  .tt-slot-time { font-size: 11px; color: var(--text-muted); white-space: nowrap; min-width: 84px; }
  .tt-slot-body { flex: 1; min-width: 0; }
  .tt-day-break {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.05em; color: var(--text-muted); text-align: center;
    padding: 6px; border-radius: 8px; background: var(--surface-2);
  }

  .tt-skel-grid {
    display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px;
  }
  .tt-skel {
    position: relative; overflow: hidden;
    background: var(--surface-2); border-radius: 8px;
  }
  .tt-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: tt-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes tt-shimmer { 100% { transform: translateX(100%); } }

  .tt-backdrop {
    position: fixed; inset: 0; z-index: 1000;
    background: rgba(2, 6, 23, 0.6);
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .tt-sheet {
    width: 100%; max-width: 480px; max-height: 90vh;
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 16px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }
  .tt-sheet.is-wide { max-width: 560px; }
  .tt-sheet-head {
    flex-shrink: 0; display: flex; justify-content: space-between; align-items: flex-start;
    gap: 12px; padding: 18px 24px; border-bottom: 1px solid var(--border);
  }
  .tt-sheet-title { margin: 0; font-size: 18px; font-weight: 700; }
  .tt-sheet-body { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 24px; }
  .tt-sheet-foot {
    flex-shrink: 0; display: flex; gap: 8px; justify-content: flex-end;
    flex-wrap: wrap; padding: 14px 24px; border-top: 1px solid var(--border);
  }
  .tt-close {
    padding: 6px; background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); box-shadow: none;
  }
  .tt-close:hover:not(:disabled) { transform: none; color: var(--text); }
  .tt-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
  .tt-field-label { font-size: 13px; font-weight: 600; }
  .tt-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .tt-group {
    padding: 14px; border-radius: 12px; background: var(--surface-2);
    border: 1px solid var(--border); margin-bottom: 14px;
  }
  .tt-group-title { margin: 0 0 10px; font-size: 13px; font-weight: 700; }
  .tt-subjects {
    max-height: 280px; overflow-y: auto; border: 1px solid var(--border);
    border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 2px;
  }
  .tt-subject-option {
    display: flex; align-items: center; gap: 10px; padding: 8px 10px;
    border-radius: 8px; font-size: 14px; cursor: pointer;
  }
  .tt-subject-option:hover { background: var(--surface-2); }

  .tt-print-root { display: none; }

  @media (max-width: 820px) {
    .tt-desktop { display: none !important; }
    .tt-mobile { display: block; }
  }
  @media (max-width: 640px) {
    .tt-title { font-size: 22px; }
    .tt-filters { grid-template-columns: 1fr; }
    .tt-grid2 { grid-template-columns: 1fr; }
    .tt-backdrop { align-items: flex-end; padding: 0; }
    .tt-sheet, .tt-sheet.is-wide {
      max-width: 100%; max-height: 92vh;
      border-radius: 16px 16px 0 0; border-bottom: none;
    }
    .tt-sheet-head, .tt-sheet-foot { padding-left: 16px; padding-right: 16px; }
    .tt-sheet-body { padding: 16px; }
    .tt-sheet-foot button { flex: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .tt-skel::after { animation: none; }
  }

  @media print {
    @page { size: A4 landscape; margin: 10mm; }
    html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
    body * { visibility: hidden !important; }
    .tt-print-root, .tt-print-root * { visibility: visible !important; }
    .tt-print-root {
      display: block !important; position: absolute; left: 0; top: 0; width: 100%;
      background: #fff; color: #000; font-size: 11px;
    }
    .tt-print-root .tt-print-school { font-size: 15px; font-weight: 700; }
    .tt-print-root .tt-print-title { font-size: 13px; font-weight: 700; margin-top: 2px; }
    .tt-print-root .tt-print-meta { font-size: 11px; margin-top: 2px; }
    .tt-print-root table {
      width: 100%; border-collapse: collapse; table-layout: fixed; margin-top: 10px;
    }
    .tt-print-root th, .tt-print-root td {
      border: 1px solid #000; padding: 4px; color: #000; text-align: center; vertical-align: middle;
    }
    .tt-print-root th {
      background: #e5e5e5 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact;
    }
    .tt-print-root .tt-day { text-align: left; background: #f2f2f2 !important; }
    .tt-print-root .tt-break-head, .tt-print-root .tt-break-cell { background: #f2f2f2 !important; }
    .tt-print-root .tt-cell { border: none; background: none !important; padding: 0; min-height: 0; }
    .tt-print-root .tt-subject { white-space: normal; font-size: 11px; }
    .tt-print-root .tt-meta { white-space: normal; font-size: 9px; }
    .tt-print-root .tt-print-sign { display: flex; gap: 40px; margin-top: 28px; }
    .tt-print-root .tt-print-sign div {
      flex: 1; border-top: 1px solid #000; padding-top: 4px; font-size: 11px;
      border-left: none; border-right: none; border-bottom: none;
    }
  }
`

function formatTime(totalMinutes) {
  let h = Math.floor(totalMinutes / 60) % 24
  const m = totalMinutes % 60
  const ampm = h >= 12 ? 'PM' : 'AM'
  if (h === 0) h = 12
  else if (h > 12) h -= 12
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`
}

function parseTime(str) {
  const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!match) return 500
  let h = parseInt(match[1])
  const m = parseInt(match[2])
  const ampm = match[3].toUpperCase()
  if (ampm === 'PM' && h < 12) h += 12
  if (ampm === 'AM' && h === 12) h = 0
  return h * 60 + m
}

function buildColumns(settings) {
  const columns = []
  const totalPeriods = Number(settings.periods_per_day)
  const lessonMinutes = Number(settings.lesson_minutes)
  const teaAfter = Number(settings.health_break_after)
  const lunchAfter = Number(settings.lunch_break_after)
  let currentMinutes = parseTime(settings.start_time || '8:20 AM')

  for (let p = 1; p <= totalPeriods; p++) {
    columns.push({
      type: 'lesson',
      period: p,
      startTime: formatTime(currentMinutes),
      endTime: formatTime(currentMinutes + lessonMinutes),
    })
    currentMinutes += lessonMinutes

    if (p === teaAfter) {
      columns.push({
        type: 'break',
        label: 'Tea break',
        startTime: formatTime(currentMinutes),
        endTime: formatTime(currentMinutes + Number(settings.health_break_minutes)),
      })
      currentMinutes += Number(settings.health_break_minutes)
    }

    if (p === lunchAfter) {
      columns.push({
        type: 'break',
        label: 'Lunch break',
        startTime: formatTime(currentMinutes),
        endTime: formatTime(currentMinutes + Number(settings.lunch_break_minutes)),
      })
      currentMinutes += Number(settings.lunch_break_minutes)
    }
  }
  return columns
}

function dayLabel(value) {
  return WEEK_DAYS.find((d) => d.value === value)?.long ?? ''
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="tt-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function TimetableSkeleton() {
  return (
    <section className="ui-card tt-section" role="status" aria-busy="true" aria-label="Loading timetable">
      <Skel w={200} h={16} />
      <Skel w={320} h={12} style={{ marginTop: 8 }} />
      <div className="tt-skel-grid" style={{ marginTop: 18 }}>
        {Array.from({ length: 30 }).map((_, i) => (
          <Skel key={i} h={56} r={10} />
        ))}
      </div>
    </section>
  )
}

function Field({ label, htmlFor, children }) {
  return (
    <div className="tt-field">
      <label htmlFor={htmlFor} className="tt-field-label">{label}</label>
      {children}
    </div>
  )
}

function CellContent({ slot, showMeta, emptyLabel }) {
  if (!slot) return <span className="tt-empty">{emptyLabel}</span>
  return (
    <span className="tt-slot">
      <span className="tt-subject">{slot.subjects?.name ?? 'Subject'}</span>
      {showMeta && (
        <span className="tt-meta">
          {slot.classes?.name}
          {slot.streams?.name ? ` · ${slot.streams.name}` : ''}
        </span>
      )}
    </span>
  )
}

// Desktop grid. Pass onCellClick to make cells editable; omit it for read-only and print.
function TimetableGrid({ columns, getCell, onCellClick, showMeta, emptyLabel, responsive = true }) {
  return (
    <div className={`tt-table-wrap ${responsive ? 'tt-desktop' : ''}`}>
      <table className="tt-table">
        <thead>
          <tr>
            <th className="tt-corner">Day</th>
            {columns.map((col, idx) =>
              col.type === 'break' ? (
                <th key={`b-${idx}`} className="tt-break-head">{col.label}</th>
              ) : (
                <th key={`l-${idx}`} className="tt-period-head">
                  <div className="tt-period-num">Period {col.period}</div>
                  <div className="tt-period-time">{col.startTime} – {col.endTime}</div>
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {WEEK_DAYS.map((d) => (
            <tr key={d.value}>
              <th scope="row" className="tt-day">{d.long}</th>
              {columns.map((col, idx) => {
                if (col.type === 'break') {
                  return <td key={`b-${idx}`} className="tt-break-cell" aria-hidden="true" />
                }
                const slot = getCell(d.value, col.period)
                const label = `${d.long}, period ${col.period}: ${slot?.subjects?.name ?? 'empty'}`
                return (
                  <td key={`l-${idx}`}>
                    {onCellClick ? (
                      <button
                        type="button"
                        className={`tt-cell ${slot ? 'has-slot' : ''}`}
                        onClick={() => onCellClick(d.value, col.period)}
                        aria-label={label}
                      >
                        <CellContent slot={slot} showMeta={showMeta} emptyLabel={emptyLabel} />
                      </button>
                    ) : (
                      <div className={`tt-cell is-static ${slot ? 'has-slot' : ''}`} aria-label={label}>
                        <CellContent slot={slot} showMeta={showMeta} emptyLabel={emptyLabel} />
                      </div>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Phone layout: one card per day, listed top to bottom
function TimetableList({ columns, getCell, onCellClick, showMeta, emptyLabel }) {
  return (
    <div className="tt-mobile">
      {WEEK_DAYS.map((d) => (
        <section key={d.value} className="ui-card tt-day-card">
          <h3 className="tt-day-title">{d.long}</h3>
          <ul className="tt-day-list">
            {columns.map((col, idx) => {
              if (col.type === 'break') {
                return (
                  <li key={`b-${idx}`} className="tt-day-break">
                    {col.label} · {col.startTime} – {col.endTime}
                  </li>
                )
              }
              const slot = getCell(d.value, col.period)
              const inner = (
                <>
                  <span className="tt-slot-time">P{col.period} · {col.startTime}</span>
                  <span className="tt-slot-body">
                    <CellContent slot={slot} showMeta={showMeta} emptyLabel={emptyLabel} />
                  </span>
                </>
              )
              return (
                <li key={`l-${idx}`}>
                  {onCellClick ? (
                    <button
                      type="button"
                      className={`tt-row-btn ${slot ? 'has-slot' : ''}`}
                      onClick={() => onCellClick(d.value, col.period)}
                    >
                      {inner}
                    </button>
                  ) : (
                    <div className={`tt-row-static ${slot ? 'has-slot' : ''}`}>{inner}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

export default function Timetable() {
  const { classes, allClasses } = useClasses()
  const { subjects } = useSubjects()
  const { terms } = useTerms()
  const { currentSchool, currentRole, currentSchoolMembership } = useSchool()
  const { loading, error, loadSlots, upsertSlot, deleteSlot, bulkUpsert } = useTimetable()

  const [classId, setClassId] = useState('')
  const [streamId, setStreamId] = useState('')
  const [termId, setTermId] = useState('')
  const [streams, setStreams] = useState([])
  const [slots, setSlots] = useState([])
  const [mySlots, setMySlots] = useState([])
  const [teacherSubjects, setTeacherSubjects] = useState([])
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const [settings, setSettings] = useState(null)
  const [settingsReady, setSettingsReady] = useState(false)
  const [settingsLoadError, setSettingsLoadError] = useState('')
  const [settingsBusy, setSettingsBusy] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsForm, setSettingsForm] = useState(null)
  const [settingsError, setSettingsError] = useState('')

  const [showAIModal, setShowAIModal] = useState(false)
  const [aiSubjects, setAiSubjects] = useState([])
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState('')

  const [confirmClear, setConfirmClear] = useState(null)
  const [printing, setPrinting] = useState(null)

  const schoolId = currentSchool?.school?.id
  const selectedClass = classes.find((c) => c.id === classId)
  const selectedStream = streams.find((s) => s.id === streamId)
  const selectedTerm = terms.find((t) => t.id === termId)

  const isAdmin = currentRole === 'admin'
  const isClassTeacher = currentRole === 'classteacher'
  const isSubjectTeacher = currentRole === 'teacher'

  const teacherClass = classes.find((c) => c.id === currentSchoolMembership?.class_id)
  const teacherStream = streams.find((s) => s.id === currentSchoolMembership?.stream_id)

  // Class teacher: lock to their own class and stream
  useEffect(() => {
    if (isClassTeacher && currentSchoolMembership) {
      setClassId(currentSchoolMembership.class_id || '')
      setStreamId(currentSchoolMembership.stream_id || '')
    }
  }, [isClassTeacher, currentSchoolMembership])

  // Subjects this teacher is assigned to
  useEffect(() => {
    async function load() {
      if (!currentSchoolMembership?.user_id || !schoolId) return
      const { data } = await supabase
        .from('teacher_subject_assignments')
        .select('subject_id, subjects(id, name)')
        .eq('teacher_id', currentSchoolMembership.user_id)
        .eq('school_id', schoolId)

      const uniqueSubjects = {}
      for (const d of data ?? []) {
        if (d.subjects?.id) uniqueSubjects[d.subjects.id] = d.subjects
      }
      setTeacherSubjects(Object.values(uniqueSubjects))
    }
    load()
  }, [currentSchoolMembership, schoolId])

  // School timetable settings. Created with defaults the first time.
  useEffect(() => {
    if (!schoolId) return
    let cancelled = false
    setSettingsReady(false)

    async function load() {
      try {
        let { data, error: readErr } = await supabase
          .from('school_timetable_settings')
          .select('*')
          .eq('school_id', schoolId)
          .maybeSingle()
        if (readErr) throw readErr

        if (!data) {
          const { data: created, error: insertErr } = await supabase
            .from('school_timetable_settings')
            .insert({ school_id: schoolId })
            .select()
            .single()
          if (insertErr) throw insertErr
          data = created
        }

        if (!cancelled) {
          setSettings(data)
          setSettingsLoadError('')
        }
      } catch (err) {
        console.error('Timetable settings error', err)
        if (!cancelled) setSettingsLoadError(err.message || 'Could not load timetable settings.')
      } finally {
        if (!cancelled) setSettingsReady(true)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [schoolId])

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

  // Clear the print sheet once the print dialog closes
  useEffect(() => {
    const clear = () => setPrinting(null)
    window.addEventListener('afterprint', clear)
    return () => window.removeEventListener('afterprint', clear)
  }, [])

  const columns = useMemo(() => (settings ? buildColumns(settings) : []), [settings])

  // Class timetable slots
  useEffect(() => {
    if (!classId || !termId) return
    async function run() {
      try {
        const data = await loadSlots({ classId, streamId, termId })
        setSlots(data)
      } catch (err) {
        console.error('Failed to load slots', err)
      }
    }
    run()
  }, [classId, streamId, termId, loadSlots])

  // This teacher's own slots across all classes
  useEffect(() => {
    if (!currentSchoolMembership?.user_id || !schoolId || !termId) return
    async function run() {
      const { data } = await supabase
        .from('timetable_slots')
        .select('*, subjects(id, name), classes(id, name), streams(id, name)')
        .eq('school_id', schoolId)
        .eq('term_id', termId)
        .eq('teacher_id', currentSchoolMembership.user_id)
      setMySlots(data ?? [])
    }
    run()
  }, [currentSchoolMembership, schoolId, termId])

  function slotAt(day, period) {
    return slots.find((s) => s.day_of_week === day && s.period === period)
  }

  function mySlotAt(day, period) {
    return mySlots.find((s) => s.day_of_week === day && s.period === period)
  }

  async function refreshMySlots() {
    const { data: myData } = await supabase
      .from('timetable_slots')
      .select('*, subjects(id, name), classes(id, name), streams(id, name)')
      .eq('school_id', schoolId)
      .eq('term_id', termId)
      .eq('teacher_id', currentSchoolMembership.user_id)
    setMySlots(myData ?? [])
  }

  function openEditor(day, period, isMySlot = false) {
    if (!isAdmin && !isClassTeacher && !isMySlot) return
    if (!isAdmin && isMySlot && !isClassTeacher) return

    const existing = isMySlot ? mySlotAt(day, period) : slotAt(day, period)

    setEditing({
      day,
      period,
      existing,
      isMySlot,
      subject_id: existing?.subject_id ?? '',
      class_id: existing?.class_id ?? (isClassTeacher ? currentSchoolMembership?.class_id : ''),
      stream_id: existing?.stream_id ?? (isClassTeacher ? currentSchoolMembership?.stream_id : ''),
    })
    setFormError('')
  }

  function closeEditor() {
    setEditing(null)
    setFormError('')
  }

  async function handleSave() {
    if (!editing.subject_id) {
      setFormError('Pick a subject.')
      return
    }
    if (!editing.class_id) {
      setFormError('Pick a class.')
      return
    }

    setBusy(true)
    setFormError('')
    try {
      await upsertSlot({
        class_id: editing.class_id,
        stream_id: editing.stream_id || null,
        subject_id: editing.subject_id,
        term_id: termId,
        day_of_week: Number(editing.day),
        period: Number(editing.period),
        teacher_id: isClassTeacher ? currentSchoolMembership.user_id : null,
      })
      const data = await loadSlots({ classId, streamId, termId })
      setSlots(data)
      if (isClassTeacher) await refreshMySlots()
      closeEditor()
    } catch (err) {
      setFormError(err.message)
    }
    setBusy(false)
  }

  async function handleClear() {
    if (!editing.existing) {
      closeEditor()
      return
    }
    if (!confirmClear) {
      setConfirmClear({
        classId: editing.class_id,
        streamId: editing.stream_id,
        day: editing.day,
        period: editing.period,
      })
    }
  }

  async function confirmHandleClear() {
    if (!confirmClear) return
    setBusy(true)
    try {
      await deleteSlot({
        classId: confirmClear.classId,
        streamId: confirmClear.streamId,
        termId,
        day: confirmClear.day,
        period: confirmClear.period,
      })
      const data = await loadSlots({ classId, streamId, termId })
      setSlots(data)
      if (isClassTeacher) await refreshMySlots()
      setConfirmClear(null)
      closeEditor()
    } catch (err) {
      setFormError(err.message)
    }
    setBusy(false)
  }

  function openSettings() {
    if (!isAdmin || !settings) return
    setSettingsForm({ ...settings })
    setShowSettings(true)
    setSettingsError('')
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!isAdmin) return
    setSettingsBusy(true)
    setSettingsError('')
    try {
      if (Number(settingsForm.health_break_minutes) < 5) throw new Error('Tea break must be at least 5 minutes.')
      if (Number(settingsForm.lunch_break_minutes) < 15) throw new Error('Lunch break must be at least 15 minutes.')
      if (Number(settingsForm.health_break_after) >= Number(settingsForm.periods_per_day)) throw new Error('Tea break cannot be after the last period.')
      if (Number(settingsForm.lunch_break_after) >= Number(settingsForm.periods_per_day)) throw new Error('Lunch break cannot be after the last period.')
      if (Number(settingsForm.lunch_break_after) <= Number(settingsForm.health_break_after)) throw new Error('Lunch break must come after tea break.')

      const { error: err } = await supabase
        .from('school_timetable_settings')
        .update({
          level: settingsForm.level,
          start_time: settingsForm.start_time,
          lesson_minutes: Number(settingsForm.lesson_minutes),
          periods_per_day: Number(settingsForm.periods_per_day),
          health_break_after: Number(settingsForm.health_break_after),
          health_break_minutes: Number(settingsForm.health_break_minutes),
          lunch_break_after: Number(settingsForm.lunch_break_after),
          lunch_break_minutes: Number(settingsForm.lunch_break_minutes),
        })
        .eq('id', settings.id)
      if (err) throw new Error(err.message)

      setSettings({ ...settings, ...settingsForm })
      setShowSettings(false)
    } catch (err) {
      setSettingsError(err.message)
    }
    setSettingsBusy(false)
  }

  async function handleGenerateWithAI() {
    if (!isAdmin) return
    if (aiSubjects.length === 0) {
      setAiError('Pick at least one subject.')
      return
    }
    setAiBusy(true)
    setAiError('')

    try {
      const subjectList = aiSubjects
        .map((id) => subjects.find((s) => s.id === id))
        .filter(Boolean)
        .map((s) => s.name)
      const lessonColumns = columns.filter((c) => c.type === 'lesson')
      const totalSlots = WEEK_DAYS.length * lessonColumns.length
      const streamName = selectedStream?.name || null

      const prompt = `You are generating a Kenyan school timetable.

CONTEXT:
- Class: ${selectedClass?.name || 'a class'}
- Stream: ${streamName ? `Stream ${streamName}` : 'No stream'}
- Start: ${settings.start_time}
- Lesson length: ${settings.lesson_minutes} minutes
- Periods: ${settings.periods_per_day}
- Tea Break: after period ${settings.health_break_after} (${settings.health_break_minutes} min)
- Lunch Break: after period ${settings.lunch_break_after} (${settings.lunch_break_minutes} min)

SUBJECTS:
${subjectList.map((s) => `- ${s}`).join('\n')}

RULES:
1. Fill exactly ${totalSlots} lesson slots.
2. Distribute subjects evenly.
3. No subject more than 2x per day.
4. No consecutive same subject.

Return ONLY valid JSON array of ${totalSlots} objects:
[{ "day": 1, "period": 1, "subject": "Mathematics" }, ...]

Only JSON.`

      const text = await callGemini(prompt)
      let clean = text.trim()
      if (clean.startsWith('```')) clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
      const startIdx = clean.indexOf('[')
      const endIdx = clean.lastIndexOf(']')
      if (startIdx === -1 || endIdx === -1) throw new Error('AI returned invalid format')
      const parsed = JSON.parse(clean.slice(startIdx, endIdx + 1))
      if (!Array.isArray(parsed)) throw new Error('AI returned non-array')

      const subjectIdByName = {}
      for (const id of aiSubjects) {
        const s = subjects.find((x) => x.id === id)
        if (s) subjectIdByName[s.name.toLowerCase()] = id
      }

      const generatedSlots = parsed
        .filter((item) => item.subject)
        .map((item) => {
          const subjectId = subjectIdByName[String(item.subject).toLowerCase().trim()]
          if (!subjectId) return null
          return {
            class_id: classId,
            stream_id: streamId || null,
            term_id: termId,
            day_of_week: Number(item.day),
            period: Number(item.period),
            subject_id: subjectId,
          }
        })
        .filter(Boolean)

      if (generatedSlots.length === 0) throw new Error('AI did not generate valid slots')

      await bulkUpsert(generatedSlots)
      const data = await loadSlots({ classId, streamId, termId })
      setSlots(data)
      setShowAIModal(false)
      setAiSubjects([])
    } catch (err) {
      setAiError(err.message)
    }
    setAiBusy(false)
  }

  function startPrint(kind) {
    setPrinting(kind)
    // Give React a moment to draw the print sheet before the dialog opens
    window.setTimeout(() => window.print(), 60)
  }

  const canShow = isAdmin ? !!(classId && termId && settings) : !!(termId && settings)
  const showSkeleton = !!schoolId && !settingsReady
  const classLabel = isAdmin
    ? [selectedClass?.name, selectedStream?.name].filter(Boolean).join(' — ')
    : [teacherClass?.name, teacherStream?.name].filter(Boolean).join(' — ')
  const termLabel = [selectedTerm?.academic_years?.name, selectedTerm?.name].filter(Boolean).join(' — ')

  const printConfig =
    printing === 'mine'
      ? {
          title: 'My teaching schedule',
          getCell: mySlotAt,
          showMeta: true,
          signatures: false,
        }
      : printing === 'class'
        ? {
            title: `${classLabel || 'Class'} timetable`,
            getCell: slotAt,
            showMeta: false,
            signatures: true,
          }
        : null

  const headerSubtitle = isAdmin
    ? 'Build and print class timetables.'
    : 'Your teaching schedule for the selected term.'

  return (
    <div className="anim-in tt-page">
      <style>{pageCss}</style>

      <header className="tt-header">
        <div>
          <h1 className="tt-title">{isAdmin ? 'Timetable' : 'My timetable'}</h1>
          <p className="tt-sub">{headerSubtitle}</p>
        </div>

        {settings && (
          <div className="tt-actions">
            {isAdmin && (
              <>
                <button type="button" onClick={openSettings} className="tt-btn">
                  <SettingsIcon size={16} /> Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAIModal(true)
                    setAiSubjects([])
                    setAiError('')
                  }}
                  className="primary tt-btn"
                >
                  <Sparkles size={16} /> AI generate
                </button>
                {canShow && (
                  <button type="button" onClick={() => startPrint('class')} className="tt-btn">
                    <Printer size={16} /> Print timetable
                  </button>
                )}
              </>
            )}

            {isClassTeacher && canShow && (
              <>
                <button type="button" onClick={() => startPrint('mine')} className="tt-btn">
                  <Printer size={16} /> Print my schedule
                </button>
                <button type="button" onClick={() => startPrint('class')} className="tt-btn">
                  <Printer size={16} /> Print class timetable
                </button>
              </>
            )}

            {isSubjectTeacher && canShow && (
              <button type="button" onClick={() => startPrint('mine')} className="tt-btn">
                <Printer size={16} /> Print
              </button>
            )}
          </div>
        )}
      </header>

      <section className="ui-card tt-filters">
        {isAdmin && (
          <Field label="Class" htmlFor="tt-class">
            <select
              id="tt-class"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value)
                setStreamId('')
              }}
              className="tt-input"
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
        )}

        {isAdmin && classId && streams.length > 0 && (
          <Field label="Stream" htmlFor="tt-stream">
            <select
              id="tt-stream"
              value={streamId}
              onChange={(e) => setStreamId(e.target.value)}
              className="tt-input"
            >
              <option value="">All streams</option>
              {streams.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
        )}

        {isClassTeacher && (
          <Field label="Class" htmlFor="tt-class-ro">
            <input
              id="tt-class-ro"
              value={teacherClass ? (classLabel || teacherClass.name) : 'Not assigned'}
              disabled
              className="tt-input"
            />
          </Field>
        )}

        <Field label="Term" htmlFor="tt-term">
          <select id="tt-term" value={termId} onChange={(e) => setTermId(e.target.value)} className="tt-input">
            <option value="">Select a term</option>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.academic_years?.name ? `${t.academic_years.name} — ` : ''}{t.name}{t.is_current ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </Field>
      </section>

      {error && <p className="tt-banner is-error" role="alert">{error}</p>}
      {settingsLoadError && <p className="tt-banner is-error" role="alert">{settingsLoadError}</p>}
      {isClassTeacher && !teacherClass && (
        <p className="tt-banner is-warning" role="alert">
          You are not assigned to a class yet. Ask the administrator to assign one.
        </p>
      )}

      {showSkeleton && <TimetableSkeleton />}

      {!showSkeleton && !canShow && !settingsLoadError && (
        <section className="ui-card" style={{ textAlign: 'center', padding: 40 }}>
          <p className="muted" style={{ margin: 0 }}>
            {isAdmin ? 'Choose a class and term to view its timetable.' : 'Choose a term to view your schedule.'}
          </p>
        </section>
      )}

      {!showSkeleton && canShow && loading && <TimetableSkeleton />}

      {!showSkeleton && canShow && !loading && (
        <>
          {/* Class teacher: my teaching schedule (editable) */}
          {isClassTeacher && (
            <section className="ui-card tt-section">
              <div className="tt-section-head">
                <div>
                  <h2 className="tt-section-title"><User size={18} /> My teaching schedule</h2>
                  <p className="tt-section-sub">Tap a slot to assign one of your subjects. Only your subjects are listed.</p>
                </div>
              </div>
              <TimetableGrid
                columns={columns}
                getCell={mySlotAt}
                onCellClick={(d, p) => openEditor(d, p, true)}
                showMeta
                emptyLabel="+ Add"
              />
              <TimetableList
                columns={columns}
                getCell={mySlotAt}
                onCellClick={(d, p) => openEditor(d, p, true)}
                showMeta
                emptyLabel="Tap to assign"
              />
            </section>
          )}

          {/* Subject teacher: my schedule (read only) */}
          {isSubjectTeacher && (
            <section className="ui-card tt-section">
              <div className="tt-section-head">
                <div>
                  <h2 className="tt-section-title"><User size={18} /> My teaching schedule</h2>
                  <p className="tt-section-sub">Your weekly teaching schedule. View only.</p>
                </div>
              </div>
              <TimetableGrid columns={columns} getCell={mySlotAt} showMeta emptyLabel="—" />
              <TimetableList columns={columns} getCell={mySlotAt} showMeta emptyLabel="Free" />
            </section>
          )}

          {/* Class teacher: class timetable (read only) */}
          {isClassTeacher && teacherClass && (
            <section className="ui-card tt-section">
              <div className="tt-section-head">
                <div>
                  <h2 className="tt-section-title"><BookOpen size={18} /> Class timetable — {classLabel}</h2>
                  <p className="tt-section-sub">Every subject taught to this class this term.</p>
                </div>
              </div>
              <TimetableGrid columns={columns} getCell={slotAt} emptyLabel="—" />
              <TimetableList columns={columns} getCell={slotAt} emptyLabel="Free" />
            </section>
          )}

          {/* Admin: class timetable (editable) */}
          {isAdmin && (
            <section className="ui-card tt-section">
              <div className="tt-section-head">
                <div>
                  <h2 className="tt-section-title"><BookOpen size={18} /> Class timetable — {classLabel}</h2>
                  <p className="tt-section-sub">Tap a slot to assign a subject.</p>
                </div>
              </div>
              <TimetableGrid
                columns={columns}
                getCell={slotAt}
                onCellClick={(d, p) => openEditor(d, p)}
                emptyLabel="+ Add"
              />
              <TimetableList
                columns={columns}
                getCell={slotAt}
                onCellClick={(d, p) => openEditor(d, p)}
                emptyLabel="Tap to assign"
              />
            </section>
          )}
        </>
      )}

      {/* Print sheet: rendered into <body> so the app layout never hides it */}
      {printConfig &&
        canShow &&
        createPortal(
          <div className="tt-print-root">
            <div className="tt-print-school">{currentSchool?.school?.name}</div>
            <div className="tt-print-title">{printConfig.title}</div>
            <div className="tt-print-meta">
              {termLabel}
              {classLabel && printing === 'class' ? ` · ${classLabel}` : ''}
            </div>
            <TimetableGrid
              columns={columns}
              getCell={printConfig.getCell}
              showMeta={printConfig.showMeta}
              emptyLabel="—"
              responsive={false}
            />
            {printConfig.signatures && (
              <div className="tt-print-sign">
                <div>Class teacher's signature</div>
                <div>Head teacher's signature</div>
              </div>
            )}
          </div>,
          document.body
        )}

      {/* Settings (admin) */}
      {showSettings && settingsForm && isAdmin &&
        createPortal(
          <div className="tt-backdrop" role="dialog" aria-modal="true" aria-labelledby="tt-settings-title">
            <form className="tt-sheet is-wide" onSubmit={handleSaveSettings}>
              <div className="tt-sheet-head">
                <div>
                  <h2 id="tt-settings-title" className="tt-sheet-title">Timetable settings</h2>
                  <p className="tt-section-sub" style={{ margin: '4px 0 0' }}>
                    Used to build the period grid for every class.
                  </p>
                </div>
                <button type="button" className="tt-close" onClick={() => setShowSettings(false)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>

              <div className="tt-sheet-body">
                <Field label="School level" htmlFor="tt-level">
                  <select
                    id="tt-level"
                    value={settingsForm.level}
                    onChange={(e) => setSettingsForm({ ...settingsForm, level: e.target.value })}
                    className="tt-input"
                  >
                    {SCHOOL_LEVELS.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                </Field>

                <div className="tt-grid2">
                  <Field label="Start time" htmlFor="tt-start">
                    <input
                      id="tt-start"
                      value={settingsForm.start_time}
                      onChange={(e) => setSettingsForm({ ...settingsForm, start_time: e.target.value })}
                      placeholder="8:20 AM"
                      className="tt-input"
                    />
                  </Field>
                  <Field label="Lesson length (min)" htmlFor="tt-lesson">
                    <input
                      id="tt-lesson"
                      type="number"
                      min={30}
                      inputMode="numeric"
                      value={settingsForm.lesson_minutes}
                      onChange={(e) => setSettingsForm({ ...settingsForm, lesson_minutes: e.target.value })}
                      className="tt-input"
                    />
                  </Field>
                </div>

                <Field label="Periods per day" htmlFor="tt-periods">
                  <input
                    id="tt-periods"
                    type="number"
                    min={4}
                    max={12}
                    inputMode="numeric"
                    value={settingsForm.periods_per_day}
                    onChange={(e) => setSettingsForm({ ...settingsForm, periods_per_day: e.target.value })}
                    className="tt-input"
                  />
                </Field>

                <div className="tt-group">
                  <h3 className="tt-group-title">Tea break</h3>
                  <div className="tt-grid2">
                    <Field label="After period" htmlFor="tt-tea-after">
                      <input
                        id="tt-tea-after"
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={settingsForm.health_break_after}
                        onChange={(e) => setSettingsForm({ ...settingsForm, health_break_after: e.target.value })}
                        className="tt-input"
                      />
                    </Field>
                    <Field label="Duration (min)" htmlFor="tt-tea-min">
                      <input
                        id="tt-tea-min"
                        type="number"
                        min={5}
                        inputMode="numeric"
                        value={settingsForm.health_break_minutes}
                        onChange={(e) => setSettingsForm({ ...settingsForm, health_break_minutes: e.target.value })}
                        className="tt-input"
                      />
                    </Field>
                  </div>
                </div>

                <div className="tt-group">
                  <h3 className="tt-group-title">Lunch break</h3>
                  <div className="tt-grid2">
                    <Field label="After period" htmlFor="tt-lunch-after">
                      <input
                        id="tt-lunch-after"
                        type="number"
                        min={2}
                        inputMode="numeric"
                        value={settingsForm.lunch_break_after}
                        onChange={(e) => setSettingsForm({ ...settingsForm, lunch_break_after: e.target.value })}
                        className="tt-input"
                      />
                    </Field>
                    <Field label="Duration (min)" htmlFor="tt-lunch-min">
                      <input
                        id="tt-lunch-min"
                        type="number"
                        min={15}
                        inputMode="numeric"
                        value={settingsForm.lunch_break_minutes}
                        onChange={(e) => setSettingsForm({ ...settingsForm, lunch_break_minutes: e.target.value })}
                        className="tt-input"
                      />
                    </Field>
                  </div>
                </div>

                {settingsError && <p className="tt-banner is-error" role="alert">{settingsError}</p>}
              </div>

              <div className="tt-sheet-foot">
                <button type="button" onClick={() => setShowSettings(false)} disabled={settingsBusy}>
                  Cancel
                </button>
                <button type="submit" className="primary" disabled={settingsBusy} style={{ minWidth: 140 }}>
                  {settingsBusy ? 'Saving…' : 'Save settings'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Edit slot (admin, or class teacher for their own schedule) */}
      {editing &&
        createPortal(
          <div className="tt-backdrop" role="dialog" aria-modal="true" aria-labelledby="tt-edit-title">
            <div className="tt-sheet">
              <div className="tt-sheet-head">
                <div>
                  <h2 id="tt-edit-title" className="tt-sheet-title">
                    {editing.existing ? 'Edit slot' : 'Assign subject'}
                  </h2>
                  <p className="tt-section-sub" style={{ margin: '4px 0 0' }}>
                    {dayLabel(editing.day)} · Period {editing.period}
                  </p>
                </div>
                <button type="button" className="tt-close" onClick={closeEditor} aria-label="Close">
                  <X size={18} />
                </button>
              </div>

              <div className="tt-sheet-body">
                <Field label="Class" htmlFor="tt-e-class">
                  <select
                    id="tt-e-class"
                    value={editing.class_id || ''}
                    onChange={(e) => setEditing({ ...editing, class_id: e.target.value, stream_id: '' })}
                    className="tt-input"
                  >
                    <option value="">Select a class</option>
                    {(allClasses ?? classes).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </Field>

                {editing.class_id && (
                  <Field label="Stream" htmlFor="tt-e-stream">
                    <select
                      id="tt-e-stream"
                      value={editing.stream_id || ''}
                      onChange={(e) => setEditing({ ...editing, stream_id: e.target.value || null })}
                      className="tt-input"
                    >
                      <option value="">All streams</option>
                      {streams
                        .filter((s) => s.class_id === editing.class_id)
                        .map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                  </Field>
                )}

                <Field label="Subject" htmlFor="tt-e-subject">
                  <select
                    id="tt-e-subject"
                    value={editing.subject_id || ''}
                    onChange={(e) => setEditing({ ...editing, subject_id: e.target.value })}
                    className="tt-input"
                  >
                    <option value="">Select a subject</option>
                    {(isAdmin ? subjects : teacherSubjects).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </Field>

                {formError && <p className="tt-banner is-error" role="alert">{formError}</p>}
              </div>

              <div className="tt-sheet-foot">
                {editing.existing && (
                  <button type="button" className="danger" onClick={handleClear} disabled={busy}>
                    Clear slot
                  </button>
                )}
                <button type="button" onClick={closeEditor} disabled={busy}>Cancel</button>
                <button type="button" className="primary" onClick={handleSave} disabled={busy} style={{ minWidth: 110 }}>
                  {busy ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* AI generate (admin) */}
      {showAIModal && isAdmin && settings &&
        createPortal(
          <div className="tt-backdrop" role="dialog" aria-modal="true" aria-labelledby="tt-ai-title">
            <div className="tt-sheet is-wide">
              <div className="tt-sheet-head">
                <div>
                  <h2 id="tt-ai-title" className="tt-sheet-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={18} /> AI auto-generate
                  </h2>
                  <p className="tt-section-sub" style={{ margin: '4px 0 0' }}>
                    For <strong>{classLabel || 'the selected class'}</strong> · {settings.start_time} start · {settings.periods_per_day} periods · {settings.lesson_minutes} min lessons
                  </p>
                </div>
                <button type="button" className="tt-close" onClick={() => setShowAIModal(false)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>

              <div className="tt-sheet-body">
                <p className="tt-field-label" style={{ marginBottom: 8 }}>Choose the subjects to include</p>
                <div className="tt-subjects">
                  {subjects.map((s) => (
                    <label key={s.id} className="tt-subject-option">
                      <input
                        type="checkbox"
                        checked={aiSubjects.includes(s.id)}
                        onChange={() => {
                          if (aiSubjects.includes(s.id)) setAiSubjects(aiSubjects.filter((id) => id !== s.id))
                          else setAiSubjects([...aiSubjects, s.id])
                        }}
                      />
                      {s.name}
                    </label>
                  ))}
                </div>
                <p className="tt-section-sub" style={{ marginTop: 10 }}>
                  {aiSubjects.length} selected. Existing slots for this class will be replaced where the AI assigns a subject.
                </p>

                {aiError && <p className="tt-banner is-error" role="alert" style={{ marginTop: 14, marginBottom: 0 }}>{aiError}</p>}
              </div>

              <div className="tt-sheet-foot">
                <button type="button" onClick={() => setShowAIModal(false)} disabled={aiBusy}>Cancel</button>
                <button
                  type="button"
                  onClick={handleGenerateWithAI}
                  className="primary"
                  disabled={aiBusy || aiSubjects.length === 0}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 140, justifyContent: 'center' }}
                >
                  {aiBusy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                  {aiBusy ? 'Generating…' : 'Generate'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {createPortal(
        <ConfirmModal
          open={!!confirmClear}
          title="Clear this slot?"
          message="The subject will be removed from this period. You can assign a subject again at any time."
          confirmLabel="Clear"
          busy={busy}
          onConfirm={confirmHandleClear}
          onCancel={() => setConfirmClear(null)}
        />,
        document.body
      )}

      <PageFooter />
    </div>
  )
}