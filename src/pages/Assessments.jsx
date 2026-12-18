import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Pencil, ClipboardList, X, CalendarClock, PenLine } from 'lucide-react'
import { useAssessments } from '../hooks/useAssessments'
import { useTerms } from '../hooks/useTerms'
import { useSchool } from '../contexts/SchoolContext'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY_FORM = { term_id: '', name: '', weight: '100', max_score: '100', deadline: '' }

const css = `
  .asm-header { margin-bottom: 20px; }
  .asm-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .asm-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }

  .asm-section { padding: 20px; margin-bottom: 20px; }
  .asm-section-title { margin: 0 0 16px; font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
  .asm-caption {
    display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700;
    letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted);
  }
  .asm-form {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.1fr) 100px 100px minmax(0, 1fr) auto;
    gap: 12px; align-items: end;
  }
  .asm-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    font-size: 16px; box-sizing: border-box;
  }
  .asm-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .asm-input:disabled { opacity: 0.6; cursor: not-allowed; }
  .asm-submit {
    height: 46px; padding: 0 18px; border-radius: 10px;
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    white-space: nowrap; box-sizing: border-box;
  }
  .asm-hint { margin: 12px 0 0; font-size: 12px; color: var(--text-muted); line-height: 1.5; }

  .asm-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; line-height: 1.5;
    background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); word-break: break-word;
  }
  .asm-notice {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; background: var(--success-soft);
    color: var(--success); border: 1px solid rgba(34, 197, 94, 0.3);
  }

  .asm-empty { text-align: center; padding: 36px 16px; }
  .asm-muted { margin: 0; font-size: 13px; color: var(--text-muted); }
  .asm-weight {
    display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px;
    font-size: 12px; font-weight: 700; background: var(--surface-2); border: 1px solid var(--border);
    color: var(--text-muted);
  }
  .asm-overdue { color: var(--danger); font-weight: 700; }
  .asm-none { color: var(--text-muted); font-size: 12px; }
  .asm-row-actions { display: flex; gap: 4px; justify-content: flex-end; flex-wrap: wrap; }
  .asm-marks-btn { display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 6px 12px; font-size: 12px; }

  .asm-backdrop {
    position: fixed; inset: 0; z-index: 1000; background: rgba(10, 12, 18, 0.6);
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .asm-sheet {
    width: 100%; max-width: 420px; max-height: 90vh; display: flex; flex-direction: column; overflow: hidden;
    background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }
  .asm-sheet-head {
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    padding: 18px 24px; border-bottom: 1px solid var(--border);
  }
  .asm-sheet-title { margin: 0; font-size: 18px; font-weight: 700; }
  .asm-sheet-body { padding: 20px 24px; overflow-y: auto; }
  .asm-sheet-foot { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; padding: 14px 24px; border-top: 1px solid var(--border); }
  .asm-close { padding: 6px; background: transparent; border: none; cursor: pointer; color: var(--text-muted); box-shadow: none; }
  .asm-close:hover:not(:disabled) { transform: none; color: var(--text); }
  .asm-range { font-size: 12px; color: var(--text-muted); margin: 6px 0 0; line-height: 1.5; }

  .asm-skel { position: relative; overflow: hidden; background: var(--surface-2); border-radius: 6px; flex-shrink: 0; }
  .asm-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 50%, transparent 100%);
    animation: asm-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes asm-shimmer { 100% { transform: translateX(100%); } }

  @media (max-width: 1100px) {
    .asm-form { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 100px 100px; }
    .asm-deadline-field { grid-column: span 2; }
    .asm-submit { grid-column: 1 / -1; width: 100%; }
  }
  @media (max-width: 640px) {
    .asm-title { font-size: 22px; }
    .asm-section { padding: 16px; }
    .asm-form { grid-template-columns: 1fr; }
    .asm-deadline-field { grid-column: auto; }
    .asm-backdrop { align-items: flex-end; padding: 0; }
    .asm-sheet { max-width: 100%; border-radius: 16px 16px 0 0; border-bottom: none; }
    .asm-sheet-foot button { flex: 1; }
  }
  @media (prefers-reduced-motion: reduce) { .asm-skel::after { animation: none; } }
`

function fmtDate(value) {
  if (!value) return ''
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-KE', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function termLabel(t) {
  return `${t?.academic_years?.name ?? '—'} — ${t?.name ?? '—'}`
}

// Returns an error message if the deadline falls outside the term, otherwise ''
function deadlineProblem(deadline, term) {
  if (!deadline) return ''
  if (term?.start_date && deadline < term.start_date) {
    return `The deadline cannot be before the term starts (${fmtDate(term.start_date)}).`
  }
  if (term?.end_date && deadline > term.end_date) {
    return `The deadline cannot be after the term ends (${fmtDate(term.end_date)}).`
  }
  return ''
}

function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Skel({ w = '100%', h = 14, style }) {
  return <div className="asm-skel" style={{ width: w, height: h, borderRadius: 6, ...style }} />
}

export default function Assessments() {
  const { assessments: allAssessments, loading, error, addAssessment, updateAssessment, deleteAssessment } = useAssessments()
  const { terms: allTerms, loading: termsLoading, error: termsError } = useTerms()
  const { currentSchool, currentRole, currentSchoolMembership } = useSchool()
  const navigate = useNavigate()

  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'
  const canEnterMarks = ['admin', 'classteacher', 'teacher'].includes(currentRole)

  const assessments = useMemo(
    () => allAssessments.filter((a) => (a.school_id ?? schoolId) === schoolId),
    [allAssessments, schoolId]
  )
  const terms = useMemo(
    () => allTerms.filter((t) => (t.school_id ?? schoolId) === schoolId),
    [allTerms, schoolId]
  )
  const termById = useMemo(() => new Map(terms.map((t) => [t.id, t])), [terms])

  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(null)
  const [editError, setEditError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const firstLoad = loading && allAssessments.length === 0 && !!schoolId
  const selectedTerm = termById.get(form.term_id)
  const formDeadlineError = deadlineProblem(form.deadline, selectedTerm)
  const today = todayISO()

  // Opens the Marks page with this term and assessment already chosen
  function enterMarks(a) {
    const params = new URLSearchParams({ term: a.term_id, assessment: a.id })
    navigate(`/app/marks?${params.toString()}`)
  }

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

  async function handleAdd(e) {
    e.preventDefault()
    if (!isAdmin) return

    const name = form.name.trim()
    const weight = Number(form.weight)
    const maxScore = Number(form.max_score)

    if (!form.term_id) return setFormError('Please choose a term.')
    if (!name) return setFormError('Please enter a name for the assessment.')
    if (Number.isNaN(weight) || weight < 0 || weight > 100) return setFormError('Weight must be between 0 and 100.')
    if (Number.isNaN(maxScore) || maxScore <= 0) return setFormError('Max score must be greater than 0.')
    if (formDeadlineError) return setFormError(formDeadlineError)

    const duplicate = assessments.some(
      (a) => a.term_id === form.term_id && a.name.toLowerCase() === name.toLowerCase()
    )
    if (duplicate) return setFormError(`This term already has an assessment called "${name}".`)

    setNotice('')
    const ok = await run(() =>
      addAssessment({
        term_id: form.term_id,
        name,
        weight,
        max_score: maxScore,
        deadline: form.deadline || null,
      })
    )
    if (ok) {
      setNotice(`"${name}" added. Teachers can now enter marks for it.`)
      setForm((f) => ({ ...f, name: '' }))
    }
  }

  function openEdit(a) {
    setEditing({
      id: a.id,
      name: a.name,
      term_id: a.term_id,
      deadline: a.deadline ? String(a.deadline).slice(0, 10) : '',
    })
    setEditError('')
  }

  async function handleSaveEdit(e) {
    e.preventDefault()
    if (!editing) return
    const problem = deadlineProblem(editing.deadline, termById.get(editing.term_id))
    if (problem) {
      setEditError(problem)
      return
    }

    setBusy(true)
    setEditError('')
    try {
      await updateAssessment(editing.id, { deadline: editing.deadline || null })
      setEditing(null)
    } catch (err) {
      setEditError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!isAdmin || !confirmDelete) return
    const ok = await run(() => deleteAssessment(confirmDelete.id))
    if (ok) setConfirmDelete(null)
  }

  if (firstLoad) {
    return (
      <div className="anim-in" style={{ paddingBottom: 40 }}>
        <style>{css}</style>
        <header className="asm-header">
          <h1 className="asm-title">Assessment periods</h1>
          <p className="asm-sub">Loading assessments…</p>
        </header>
        <div className="ui-card asm-section" role="status" aria-busy="true">
          <Skel w={180} h={16} />
          <Skel h={14} style={{ marginTop: 16 }} />
          <Skel h={14} style={{ marginTop: 10 }} />
          <Skel h={14} style={{ marginTop: 10 }} />
        </div>
        <PageFooter />
      </div>
    )
  }

  const termOptionsDisabled = termsLoading || terms.length === 0

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{css}</style>

      <header className="asm-header">
        <h1 className="asm-title">Assessment periods</h1>
        <p className="asm-sub">
          {`${assessments.length} ${assessments.length === 1 ? 'period' : 'periods'} set up. Periods are created here, and marks are entered from each row.`}
        </p>
      </header>

      {error && <p className="asm-banner" role="alert">{error}</p>}
      {termsError && <p className="asm-banner" role="alert">{termsError}</p>}
      {formError && <p className="asm-banner" role="alert">{formError}</p>}
      {notice && !formError && <p className="asm-notice" role="status">{notice}</p>}

      {isAdmin && (
        <section className="ui-card asm-section">
          <h2 className="asm-section-title">
            <ClipboardList size={18} aria-hidden="true" /> Set up an assessment period
          </h2>

          <form onSubmit={handleAdd} className="asm-form" noValidate>
            <div style={{ minWidth: 0 }}>
              <label htmlFor="asm-term" className="asm-caption">Term</label>
              <select
                id="asm-term"
                className="asm-input"
                value={form.term_id}
                onChange={(e) => setForm({ ...form, term_id: e.target.value, deadline: '' })}
                disabled={busy || termOptionsDisabled}
              >
                <option value="">
                  {termsLoading ? 'Loading terms…' : terms.length === 0 ? 'No terms available' : 'Select a term'}
                </option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>{termLabel(t)}</option>
                ))}
              </select>
            </div>

            <div style={{ minWidth: 0 }}>
              <label htmlFor="asm-name" className="asm-caption">Name</label>
              <input
                id="asm-name"
                className="asm-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Opener"
                disabled={busy}
                autoComplete="off"
              />
            </div>

            <div style={{ minWidth: 0 }}>
              <label htmlFor="asm-weight" className="asm-caption">Weight (%)</label>
              <input
                id="asm-weight"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                className="asm-input"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                disabled={busy}
              />
            </div>

            <div style={{ minWidth: 0 }}>
              <label htmlFor="asm-max" className="asm-caption">Max score</label>
              <input
                id="asm-max"
                type="number"
                inputMode="decimal"
                min={1}
                className="asm-input"
                value={form.max_score}
                onChange={(e) => setForm({ ...form, max_score: e.target.value })}
                disabled={busy}
              />
            </div>

            <div className="asm-deadline-field" style={{ minWidth: 0 }}>
              <label htmlFor="asm-deadline" className="asm-caption">Deadline</label>
              <input
                id="asm-deadline"
                type="date"
                className="asm-input"
                value={form.deadline}
                min={selectedTerm?.start_date ?? undefined}
                max={selectedTerm?.end_date ?? undefined}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                disabled={busy || !form.term_id}
                aria-invalid={!!formDeadlineError}
              />
            </div>

            <button
              type="submit"
              className="primary asm-submit"
              disabled={busy || !form.term_id || !form.name.trim() || !!formDeadlineError}
            >
              <Plus size={16} aria-hidden="true" /> {busy ? 'Saving…' : 'Add period'}
            </button>
          </form>

          {formDeadlineError
            ? <p className="asm-banner" role="alert" style={{ margin: '12px 0 0' }}>{formDeadlineError}</p>
            : <p className="asm-hint">
                Weight is how much this period counts toward the term. Max score is the highest mark a student can get.
                {selectedTerm?.start_date && selectedTerm?.end_date
                  ? ` Deadlines must fall between ${fmtDate(selectedTerm.start_date)} and ${fmtDate(selectedTerm.end_date)}.`
                  : ''}
              </p>}
        </section>
      )}

      <section className="ui-card asm-section" style={{ padding: 0, overflow: 'hidden' }}>
        {!loading && assessments.length === 0 && (
          <div className="asm-empty">
            <CalendarClock size={28} className="muted" style={{ marginBottom: 8 }} aria-hidden="true" />
            <p className="asm-muted">
              No assessment periods yet.{isAdmin ? ' Set up the first one above.' : ' Ask an administrator to set one up.'}
            </p>
          </div>
        )}

        {assessments.length > 0 && (
          <>
            <div className="table-desktop">
              <table>
                <thead>
                  <tr>
                    <th>Term</th>
                    <th>Period</th>
                    <th>Deadline</th>
                    <th style={{ textAlign: 'center' }}>Weight</th>
                    <th style={{ textAlign: 'center' }}>Max score</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((a) => {
                    const dl = a.deadline ? String(a.deadline).slice(0, 10) : ''
                    const overdue = dl && dl < today
                    return (
                      <tr key={a.id}>
                        <td>{termLabel(a.terms)}</td>
                        <td><strong>{a.name}</strong></td>
                        <td className={overdue ? 'asm-overdue' : ''}>
                          {dl ? fmtDate(dl) : <span className="asm-none">No deadline</span>}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="asm-weight">{a.weight}%</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>{a.max_score}</td>
                        <td>
                          <div className="asm-row-actions">
                            {canEnterMarks && (
                              <button type="button" className="primary asm-marks-btn" onClick={() => enterMarks(a)}>
                                <PenLine size={13} aria-hidden="true" /> Enter marks
                              </button>
                            )}
                            {isAdmin && (
                              <>
                                <button type="button" onClick={() => openEdit(a)} disabled={busy} aria-label={`Edit deadline for ${a.name}`} title="Edit deadline" style={{ padding: '6px 8px' }}>
                                  <Pencil size={14} aria-hidden="true" />
                                </button>
                                <button type="button" className="danger" onClick={() => setConfirmDelete(a)} disabled={busy} aria-label={`Delete ${a.name}`} title="Delete" style={{ padding: '6px 8px' }}>
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="cards-mobile" style={{ padding: 12 }}>
              {assessments.map((a) => {
                const dl = a.deadline ? String(a.deadline).slice(0, 10) : ''
                const overdue = dl && dl < today
                return (
                  <div key={a.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{a.name}</div>
                    <div className="asm-muted" style={{ marginTop: 2 }}>{termLabel(a.terms)}</div>
                    <div className={overdue ? 'asm-overdue' : ''} style={{ fontSize: 13, marginTop: 6 }}>
                      {dl ? `Deadline ${fmtDate(dl)}` : <span className="asm-none">No deadline</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className="asm-weight">{a.weight}% weight</span>
                      <span className="asm-muted">Max {a.max_score}</span>
                    </div>
                    <div className="asm-row-actions" style={{ marginTop: 12, justifyContent: 'flex-start' }}>
                      {canEnterMarks && (
                        <button type="button" className="primary asm-marks-btn" onClick={() => enterMarks(a)}>
                          <PenLine size={13} aria-hidden="true" /> Enter marks
                        </button>
                      )}
                      {isAdmin && (
                        <>
                          <button type="button" onClick={() => openEdit(a)} disabled={busy} aria-label={`Edit deadline for ${a.name}`} style={{ padding: '6px 8px' }}>
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          <button type="button" className="danger" onClick={() => setConfirmDelete(a)} disabled={busy} aria-label={`Delete ${a.name}`} style={{ padding: '6px 8px' }}>
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>

      {editing && createPortal(
        <div className="asm-backdrop" role="dialog" aria-modal="true" aria-labelledby="asm-edit-title">
          <form className="asm-sheet" onSubmit={handleSaveEdit} noValidate>
            <div className="asm-sheet-head">
              <div>
                <h2 id="asm-edit-title" className="asm-sheet-title">Edit deadline</h2>
                <p className="asm-muted" style={{ marginTop: 4 }}>{editing.name}</p>
              </div>
              <button type="button" className="asm-close" onClick={() => setEditing(null)} disabled={busy} aria-label="Close">
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="asm-sheet-body">
              <label htmlFor="asm-edit-deadline" className="asm-caption">Deadline</label>
              <input
                id="asm-edit-deadline"
                type="date"
                className="asm-input"
                value={editing.deadline}
                min={termById.get(editing.term_id)?.start_date ?? undefined}
                max={termById.get(editing.term_id)?.end_date ?? undefined}
                onChange={(e) => setEditing({ ...editing, deadline: e.target.value })}
                disabled={busy}
              />
              {termById.get(editing.term_id)?.start_date && termById.get(editing.term_id)?.end_date && (
                <p className="asm-range">
                  Must fall between {fmtDate(termById.get(editing.term_id).start_date)} and {fmtDate(termById.get(editing.term_id).end_date)}.
                </p>
              )}
              {editError && <p className="asm-banner" role="alert" style={{ margin: '14px 0 0' }}>{editError}</p>}
            </div>

            <div className="asm-sheet-foot">
              <button type="button" onClick={() => setEditing({ ...editing, deadline: '' })} disabled={busy}>
                Remove deadline
              </button>
              <button type="button" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
              <button type="submit" className="primary" disabled={busy} style={{ minWidth: 110 }}>
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {createPortal(
        <ConfirmModal
          open={!!confirmDelete}
          title="Delete assessment period?"
          message={`"${confirmDelete?.name ?? ''}" will be deleted, and all marks recorded under it will be removed too. This cannot be undone.`}
          confirmLabel="Delete"
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />,
        document.body
      )}

      <PageFooter />
    </div>
  )
}