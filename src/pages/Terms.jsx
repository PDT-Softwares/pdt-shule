import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Trash2, CheckCircle, Calendar, Clock, GraduationCap } from 'lucide-react'
import { useTerms } from '../hooks/useTerms'
import { useSchool } from '../contexts/SchoolContext'
import { TERM_NAMES, CURRENT_YEAR } from '../lib/kenyaConstants'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const pageCss = `
  .trm-header {
    margin-bottom: 20px;
  }
  .trm-title {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .trm-sub {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--text-muted);
    line-height: 1.5;
  }

  .trm-summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
    margin-bottom: 20px;
  }
  .trm-stat {
    padding: 16px;
  }
  .trm-caption {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  .trm-stat-value {
    font-size: 18px;
    font-weight: 700;
    line-height: 1.3;
  }
  .trm-stat-sub {
    margin-top: 2px;
    font-size: 12px;
    color: var(--text-muted);
  }

  .trm-section {
    padding: 20px;
    margin-bottom: 20px;
  }
  .trm-section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }
  .trm-section-title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .trm-form {
    display: grid;
    grid-template-columns: repeat(var(--fields), minmax(0, 1fr)) auto;
    gap: 12px;
    align-items: end;
    margin-bottom: 20px;
  }
  .trm-input {
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 16px;
    box-sizing: border-box;
  }
  .trm-input:focus {
    outline: none;
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .trm-input:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .trm-submit {
    height: 46px;
    padding: 0 18px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
    box-sizing: border-box;
  }

  .trm-banner {
    margin: 0 0 16px;
    padding: 12px 14px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.5;
    background: var(--danger-soft);
    color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3);
    word-break: break-word;
  }

  .trm-years {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 12px;
  }
  .trm-year {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface);
  }
  .trm-year.is-current {
    border-color: var(--primary);
    background: var(--primary-soft);
  }
  .trm-year-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .trm-year-name {
    font-size: 18px;
    font-weight: 800;
  }
  .trm-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-muted);
  }
  .trm-row-actions {
    display: flex;
    gap: 6px;
    margin-top: 4px;
    flex-wrap: wrap;
  }
  .trm-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 10px;
    font-size: 12px;
    border-radius: 999px;
  }
  .trm-btn-icon {
    padding: 6px 8px;
  }

  .trm-muted {
    margin: 0;
    font-size: 13px;
    color: var(--text-muted);
  }
  .trm-empty {
    text-align: center;
    padding: 28px 16px;
  }

  .trm-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .trm-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: trm-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes trm-shimmer {
    100% { transform: translateX(100%); }
  }

  @media (max-width: 900px) {
    .trm-form {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .trm-submit {
      grid-column: 1 / -1;
      width: 100%;
    }
  }
  @media (max-width: 640px) {
    .trm-title {
      font-size: 22px;
    }
    .trm-form {
      grid-template-columns: 1fr;
    }
    .trm-section {
      padding: 16px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .trm-skel::after { animation: none; }
  }
`

function fmtDate(value) {
  if (!value) return '—'
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function dateRange(start, end) {
  return `${fmtDate(start)} → ${fmtDate(end)}`
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="trm-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function YearsSkeleton() {
  return (
    <div className="trm-years" role="status" aria-busy="true" aria-label="Loading academic years">
      {[0, 1, 2].map((i) => (
        <div key={i} className="trm-year">
          <Skel w="45%" h={18} />
          <Skel w="75%" h={12} />
          <Skel w="30%" h={12} />
        </div>
      ))}
    </div>
  )
}

function TermsSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading terms">
      <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th>Year</th>
              <th>Term</th>
              <th>Dates</th>
              <th>Status</th>
              <th style={{ width: 150 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3].map((i) => (
              <tr key={i}>
                <td><Skel w={70} h={12} /></td>
                <td><Skel w={90} h={14} /></td>
                <td><Skel w={180} h={12} /></td>
                <td><Skel w={70} h={18} r={999} /></td>
                <td><Skel w={110} h={26} r={999} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cards-mobile">
        {[0, 1].map((i) => (
          <div key={i} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
            <Skel w="40%" h={14} />
            <Skel w="60%" h={11} style={{ marginTop: 8 }} />
            <Skel w="75%" h={11} style={{ marginTop: 6 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Terms() {
  const {
    years: allYears,
    terms: allTerms,
    loading,
    error,
    addYear,
    deleteYear,
    addTerm,
    deleteTerm,
    setCurrentYear,
    setCurrentTerm,
  } = useTerms()

  const { currentSchool, currentRole } = useSchool()
  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'

  // Only show rows that belong to the selected school
  const years = useMemo(
    () => allYears.filter((y) => (y.school_id ?? schoolId) === schoolId),
    [allYears, schoolId]
  )
  const terms = useMemo(
    () => allTerms.filter((t) => (t.school_id ?? schoolId) === schoolId),
    [allTerms, schoolId]
  )

  const currentYear = years.find((y) => y.is_current)
  const currentTerm = terms.find((t) => t.is_current)

  const termsByYear = useMemo(() => {
    const map = {}
    for (const t of terms) {
      if (!map[t.academic_year_id]) map[t.academic_year_id] = []
      map[t.academic_year_id].push(t)
    }
    return map
  }, [terms])

  const [yearForm, setYearForm] = useState({ name: String(CURRENT_YEAR), start_date: '', end_date: '' })
  const [termForm, setTermForm] = useState({ academic_year_id: '', name: '', start_date: '', end_date: '' })
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmYear, setConfirmYear] = useState(null)
  const [confirmTerm, setConfirmTerm] = useState(null)

  const yearOptions = []
  for (let y = CURRENT_YEAR + 5; y >= CURRENT_YEAR - 10; y--) yearOptions.push(String(y))

  const firstLoad = loading && allYears.length === 0 && !!schoolId

  // Runs an action with shared busy and error handling. Returns true on success.
  async function run(action) {
    setBusy(true)
    setFormError('')
    try {
      await action()
      return true
    } catch (err) {
      setFormError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  function rangeError(start, end) {
    if (start && end && end < start) return 'The end date cannot be before the start date.'
    return ''
  }

  async function handleAddYear(e) {
    e.preventDefault()
    if (!isAdmin || !yearForm.name) return

    const dateProblem = rangeError(yearForm.start_date, yearForm.end_date)
    if (dateProblem) {
      setFormError(dateProblem)
      return
    }
    if (years.some((y) => y.name === yearForm.name)) {
      setFormError(`${yearForm.name} has already been added.`)
      return
    }

    const ok = await run(() =>
      addYear({
        name: yearForm.name,
        start_date: yearForm.start_date,
        end_date: yearForm.end_date,
      })
    )
    if (ok) setYearForm({ name: String(CURRENT_YEAR), start_date: '', end_date: '' })
  }

  async function handleAddTerm(e) {
    e.preventDefault()
    if (!isAdmin || !termForm.name || !termForm.academic_year_id) return

    const dateProblem = rangeError(termForm.start_date, termForm.end_date)
    if (dateProblem) {
      setFormError(dateProblem)
      return
    }
    const existing = termsByYear[termForm.academic_year_id] ?? []
    if (existing.some((t) => t.name === termForm.name)) {
      setFormError(`This year already has ${termForm.name}.`)
      return
    }

    const ok = await run(() =>
      addTerm({
        academic_year_id: termForm.academic_year_id,
        name: termForm.name,
        start_date: termForm.start_date,
        end_date: termForm.end_date,
      })
    )
    if (ok) setTermForm({ academic_year_id: '', name: '', start_date: '', end_date: '' })
  }

  async function handleDeleteYear() {
    if (!confirmYear) return
    const ok = await run(() => deleteYear(confirmYear.id))
    if (ok) setConfirmYear(null)
  }

  async function handleDeleteTerm() {
    if (!confirmTerm) return
    const ok = await run(() => deleteTerm(confirmTerm.id))
    if (ok) setConfirmTerm(null)
  }

  function renderYearCard(y) {
    const count = (termsByYear[y.id] ?? []).length
    return (
      <div key={y.id} className={`trm-year ${y.is_current ? 'is-current' : ''}`}>
        <div className="trm-year-head">
          <span className="trm-year-name">{y.name}</span>
          {y.is_current && <span className="badge badge-success">Current</span>}
        </div>
        <div className="trm-meta">
          <Calendar size={13} />
          {dateRange(y.start_date, y.end_date)}
        </div>
        <div className="trm-meta">
          {count} {count === 1 ? 'term' : 'terms'}
        </div>
        {isAdmin && (
          <div className="trm-row-actions">
            {!y.is_current && (
              <button
                type="button"
                onClick={() => run(() => setCurrentYear(y.id))}
                disabled={busy}
                className="trm-btn"
              >
                <CheckCircle size={13} /> Set current
              </button>
            )}
            <button
              type="button"
              className="danger trm-btn trm-btn-icon"
              onClick={() => setConfirmYear(y)}
              disabled={busy}
              aria-label={`Delete ${y.name}`}
              title="Delete year"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
    )
  }

  function renderTermActions(t) {
    if (!isAdmin) return null
    return (
      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {!t.is_current && (
          <button
            type="button"
            onClick={() => run(() => setCurrentTerm(t.id))}
            disabled={busy}
            className="trm-btn"
          >
            Set current
          </button>
        )}
        <button
          type="button"
          className="danger trm-btn trm-btn-icon"
          onClick={() => setConfirmTerm(t)}
          disabled={busy}
          aria-label={`Delete ${t.name}`}
          title="Delete term"
        >
          <Trash2 size={13} />
        </button>
      </div>
    )
  }

  return (
    <div style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="trm-header">
        <h1 className="trm-title">Academic calendar</h1>
        <p className="trm-sub">
          Define academic years and terms. Set one year and one term as current.
        </p>
      </header>

      <div className="trm-summary">
        <div className="ui-card trm-stat">
          <span className="trm-caption">Current year</span>
          {firstLoad ? <Skel w="60%" h={18} /> : (
            <div className="trm-stat-value">{currentYear?.name ?? 'Not set'}</div>
          )}
        </div>
        <div className="ui-card trm-stat">
          <span className="trm-caption">Current term</span>
          {firstLoad ? <Skel w="60%" h={18} /> : (
            <>
              <div className="trm-stat-value">{currentTerm?.name ?? 'Not set'}</div>
              {currentTerm && (
                <div className="trm-stat-sub">{currentTerm.academic_years?.name ?? ''}</div>
              )}
            </>
          )}
        </div>
        <div className="ui-card trm-stat">
          <span className="trm-caption">Years</span>
          {firstLoad ? <Skel w="30%" h={18} /> : (
            <div className="trm-stat-value">{years.length}</div>
          )}
        </div>
        <div className="ui-card trm-stat">
          <span className="trm-caption">Terms</span>
          {firstLoad ? <Skel w="30%" h={18} /> : (
            <div className="trm-stat-value">{terms.length}</div>
          )}
        </div>
      </div>

      {error && <p className="trm-banner" role="alert">{error}</p>}
      {formError && <p className="trm-banner" role="alert">{formError}</p>}

      {/* Academic years */}
      <section className="ui-card trm-section">
        <div className="trm-section-head">
          <h2 className="trm-section-title">
            <Calendar size={18} /> Academic years
          </h2>
        </div>

        {isAdmin && (
          <form onSubmit={handleAddYear} className="trm-form" style={{ '--fields': 3 }}>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-year-name" className="trm-caption">Year</label>
              <select
                id="trm-year-name"
                value={yearForm.name}
                onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })}
                required
                disabled={busy}
                className="trm-input"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-year-start" className="trm-caption">Start date</label>
              <input
                id="trm-year-start"
                type="date"
                value={yearForm.start_date}
                onChange={(e) => setYearForm({ ...yearForm, start_date: e.target.value })}
                disabled={busy}
                className="trm-input"
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-year-end" className="trm-caption">End date</label>
              <input
                id="trm-year-end"
                type="date"
                value={yearForm.end_date}
                onChange={(e) => setYearForm({ ...yearForm, end_date: e.target.value })}
                disabled={busy}
                className="trm-input"
              />
            </div>
            <button type="submit" className="primary trm-submit" disabled={busy || !yearForm.name}>
              <Plus size={16} /> {busy ? 'Adding…' : 'Add year'}
            </button>
          </form>
        )}

        {firstLoad && <YearsSkeleton />}

        {!firstLoad && years.length === 0 && (
          <div className="trm-empty">
            <Calendar size={28} className="muted" style={{ marginBottom: 8 }} />
            <p className="trm-muted">
              No academic years yet.{isAdmin ? ' Add the current year above to get started.' : ''}
            </p>
          </div>
        )}

        {years.length > 0 && (
          <div className="trm-years">
            {[...years].sort((a, b) => Number(b.name) - Number(a.name)).map(renderYearCard)}
          </div>
        )}
      </section>

      {/* Terms */}
      <section className="ui-card trm-section">
        <div className="trm-section-head">
          <h2 className="trm-section-title">
            <Clock size={18} /> Terms
          </h2>
        </div>

        {years.length === 0 && !firstLoad && (
          <div className="trm-empty">
            <GraduationCap size={28} className="muted" style={{ marginBottom: 8 }} />
            <p className="trm-muted">Add an academic year first, then its terms can be set up here.</p>
          </div>
        )}

        {years.length > 0 && isAdmin && (
          <form onSubmit={handleAddTerm} className="trm-form" style={{ '--fields': 4 }}>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-term-year" className="trm-caption">Year</label>
              <select
                id="trm-term-year"
                value={termForm.academic_year_id}
                onChange={(e) => setTermForm({ ...termForm, academic_year_id: e.target.value })}
                required
                disabled={busy}
                className="trm-input"
              >
                <option value="">Select a year</option>
                {years.map((y) => (
                  <option key={y.id} value={y.id}>{y.name}</option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-term-name" className="trm-caption">Term</label>
              <select
                id="trm-term-name"
                value={termForm.name}
                onChange={(e) => setTermForm({ ...termForm, name: e.target.value })}
                required
                disabled={busy}
                className="trm-input"
              >
                <option value="">Select a term</option>
                {TERM_NAMES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-term-start" className="trm-caption">Start date</label>
              <input
                id="trm-term-start"
                type="date"
                value={termForm.start_date}
                onChange={(e) => setTermForm({ ...termForm, start_date: e.target.value })}
                disabled={busy}
                className="trm-input"
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="trm-term-end" className="trm-caption">End date</label>
              <input
                id="trm-term-end"
                type="date"
                value={termForm.end_date}
                onChange={(e) => setTermForm({ ...termForm, end_date: e.target.value })}
                disabled={busy}
                className="trm-input"
              />
            </div>
            <button
              type="submit"
              className="primary trm-submit"
              disabled={busy || !termForm.name || !termForm.academic_year_id}
            >
              <Plus size={16} /> {busy ? 'Adding…' : 'Add term'}
            </button>
          </form>
        )}

        {firstLoad && <TermsSkeleton />}

        {!firstLoad && years.length > 0 && terms.length === 0 && (
          <div className="trm-empty">
            <p className="trm-muted">No terms yet.{isAdmin ? ' Add the first term above.' : ''}</p>
          </div>
        )}

        {terms.length > 0 && (
          <>
            <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
              <table>
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Term</th>
                    <th>Dates</th>
                    <th>Status</th>
                    {isAdmin && <th style={{ width: 170, textAlign: 'right' }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {terms.map((t) => (
                    <tr key={t.id}>
                      <td>{t.academic_years?.name ?? '—'}</td>
                      <td><strong>{t.name}</strong></td>
                      <td>{dateRange(t.start_date, t.end_date)}</td>
                      <td>
                        {t.is_current
                          ? <span className="badge badge-success">Current</span>
                          : <span className="muted" style={{ fontSize: 12 }}>—</span>}
                      </td>
                      {isAdmin && <td>{renderTermActions(t)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cards-mobile">
              {terms.map((t) => (
                <div key={t.id} className="ui-card" style={{ padding: 16, marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{t.name}</div>
                      <div className="trm-muted" style={{ marginTop: 2 }}>{t.academic_years?.name ?? '—'}</div>
                      <div className="trm-muted" style={{ marginTop: 6 }}>{dateRange(t.start_date, t.end_date)}</div>
                      {t.is_current && (
                        <span className="badge badge-success" style={{ marginTop: 8 }}>Current</span>
                      )}
                    </div>
                  </div>
                  {isAdmin && <div style={{ marginTop: 12 }}>{renderTermActions(t)}</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {createPortal(
        <ConfirmModal
          open={!!confirmYear}
          title="Delete academic year?"
          message={`"${confirmYear?.name ?? ''}" and all of its terms will be deleted. This cannot be undone.`}
          confirmLabel="Delete"
          busy={busy}
          onConfirm={handleDeleteYear}
          onCancel={() => setConfirmYear(null)}
        />,
        document.body
      )}

      {createPortal(
        <ConfirmModal
          open={!!confirmTerm}
          title="Delete term?"
          message={`"${confirmTerm?.name ?? ''}" will be deleted. Marks linked to it may also be removed.`}
          confirmLabel="Delete"
          busy={busy}
          onConfirm={handleDeleteTerm}
          onCancel={() => setConfirmTerm(null)}
        />,
        document.body
      )}

      <PageFooter />
    </div>
  )
}