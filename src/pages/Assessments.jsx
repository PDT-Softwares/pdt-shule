import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Trash2, ClipboardList } from 'lucide-react'
import { useAssessments } from '../hooks/useAssessments'
import { useTerms } from '../hooks/useTerms'
import { useSchool } from '../contexts/SchoolContext'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY_FORM = { term_id: '', name: '', weight: '100', max_score: '100' }

const pageCss = `
  .asm-header { margin-bottom: 20px; }
  .asm-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .asm-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }

  .asm-section { padding: 20px; margin-bottom: 20px; }
  .asm-section-title {
    margin: 0 0 16px; font-size: 16px; font-weight: 700;
    display: flex; align-items: center; gap: 8px;
  }
  .asm-caption {
    display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700;
    letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted);
  }
  .asm-form {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1.2fr) 110px 110px auto;
    gap: 12px; align-items: end;
  }
  .asm-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box;
  }
  .asm-input:focus {
    outline: none; border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .asm-input:disabled { opacity: 0.6; cursor: not-allowed; }
  .asm-submit {
    height: 46px; padding: 0 18px; border-radius: 10px;
    display: inline-flex; align-items: center; justify-content: center;
    gap: 6px; white-space: nowrap; box-sizing: border-box;
  }
  .asm-hint { margin: 12px 0 0; font-size: 12px; color: var(--text-muted); }

  .asm-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; line-height: 1.5;
    background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); word-break: break-word;
  }
  .asm-notice {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600;
    background: var(--success-soft); color: var(--success);
    border: 1px solid rgba(34, 197, 94, 0.3);
  }

  .asm-empty { text-align: center; padding: 36px 16px; }
  .asm-muted { margin: 0; font-size: 13px; color: var(--text-muted); }
  .asm-weight {
    display: inline-flex; align-items: center; padding: 3px 10px;
    border-radius: 999px; font-size: 12px; font-weight: 700;
    background: var(--surface-2); border: 1px solid var(--border);
    color: var(--text-muted);
  }

  .asm-skel {
    position: relative; overflow: hidden;
    background: var(--surface-2); border-radius: 6px; flex-shrink: 0;
  }
  .asm-skel::after {
    content: ""; position: absolute; inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: asm-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes asm-shimmer { 100% { transform: translateX(100%); } }

  @media (max-width: 1000px) {
    .asm-form { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 100px 100px; }
    .asm-submit { grid-column: 1 / -1; width: 100%; }
  }
  @media (max-width: 640px) {
    .asm-title { font-size: 22px; }
    .asm-section { padding: 16px; }
    .asm-form { grid-template-columns: 1fr; }
  }
  @media (prefers-reduced-motion: reduce) {
    .asm-skel::after { animation: none; }
  }
`

function termLabel(t) {
  return `${t?.academic_years?.name ?? '—'} — ${t?.name ?? '—'}`
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="asm-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

// Shown on first load only. Its shape matches the real page: form, table on desktop, cards on mobile.
function AssessmentsSkeleton({ isAdmin }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading assessments">
      {isAdmin && (
        <section className="ui-card asm-section">
          <Skel w={180} h={16} style={{ marginBottom: 16 }} />
          <div className="asm-form">
            <Skel h={46} r={10} />
            <Skel h={46} r={10} />
            <Skel h={46} r={10} />
            <Skel h={46} r={10} />
            <Skel h={46} r={10} />
          </div>
        </section>
      )}

      <section className="ui-card asm-section" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-desktop">
          <table>
            <thead>
              <tr>
                <th>Term</th>
                <th>Assessment</th>
                <th style={{ textAlign: 'center' }}>Weight</th>
                <th style={{ textAlign: 'center' }}>Max score</th>
                {isAdmin && <th style={{ width: 80 }} />}
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3].map((i) => (
                <tr key={i}>
                  <td><Skel w={170} h={12} /></td>
                  <td><Skel w={120} h={14} /></td>
                  <td style={{ textAlign: 'center' }}><Skel w={56} h={18} r={999} style={{ margin: '0 auto' }} /></td>
                  <td style={{ textAlign: 'center' }}><Skel w={48} h={14} style={{ margin: '0 auto' }} /></td>
                  {isAdmin && <td><Skel w={34} h={26} r={6} style={{ marginLeft: 'auto' }} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="cards-mobile" style={{ padding: 12 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
              <Skel w="50%" h={14} />
              <Skel w="70%" h={11} style={{ marginTop: 8 }} />
              <Skel w="35%" h={11} style={{ marginTop: 6 }} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default function Assessments() {
  const { assessments: allAssessments, loading, error, addAssessment, deleteAssessment } = useAssessments()
  const { terms: allTerms, loading: termsLoading, error: termsError } = useTerms()
  const { currentSchool, currentRole } = useSchool()

  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'

  const assessments = useMemo(
    () => allAssessments.filter((a) => (a.school_id ?? schoolId) === schoolId),
    [allAssessments, schoolId]
  )
  const terms = useMemo(
    () => allTerms.filter((t) => (t.school_id ?? schoolId) === schoolId),
    [allTerms, schoolId]
  )

  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  // Skeleton until the school is known and the first assessments and terms have arrived.
  // Later refreshes keep the content on screen.
  const firstLoad = !!schoolId && (loading || termsLoading) && allAssessments.length === 0 && allTerms.length === 0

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

    if (!form.term_id) {
      setFormError('Please choose a term.')
      return
    }
    if (!name) {
      setFormError('Please enter a name for the assessment.')
      return
    }
    if (Number.isNaN(weight) || weight < 0 || weight > 100) {
      setFormError('Weight must be between 0 and 100.')
      return
    }
    if (Number.isNaN(maxScore) || maxScore <= 0) {
      setFormError('Max score must be greater than 0.')
      return
    }
    const duplicate = assessments.some(
      (a) => a.term_id === form.term_id && a.name.toLowerCase() === name.toLowerCase()
    )
    if (duplicate) {
      setFormError(`This term already has an assessment called "${name}".`)
      return
    }

    setNotice('')
    const ok = await run(() =>
      addAssessment({ term_id: form.term_id, name, weight, max_score: maxScore })
    )
    if (ok) {
      setNotice(`"${name}" added.`)
      setForm((f) => ({ ...f, name: '' }))
    }
  }

  async function handleDelete() {
    if (!isAdmin || !confirmDelete) return
    const ok = await run(() => deleteAssessment(confirmDelete.id))
    if (ok) setConfirmDelete(null)
  }

  function renderRowActions(a) {
    if (!isAdmin) return null
    return (
      <button
        type="button"
        className="danger"
        onClick={() => setConfirmDelete(a)}
        disabled={busy}
        aria-label={`Delete ${a.name}`}
        title="Delete"
        style={{ padding: '6px 8px' }}
      >
        <Trash2 size={14} />
      </button>
    )
  }

  const termOptionsDisabled = termsLoading || terms.length === 0

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="asm-header">
        <h1 className="asm-title">Assessment periods</h1>
        <p className="asm-sub">
          {firstLoad ? (
            <Skel w={220} h={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} />
          ) : (
            `${assessments.length} ${assessments.length === 1 ? 'assessment' : 'assessments'} defined. Exams and tests for each term, such as Opener, Mid-Term, and End-Term.`
          )}
        </p>
      </header>

      {error && <p className="asm-banner" role="alert">{error}</p>}
      {termsError && <p className="asm-banner" role="alert">{termsError}</p>}
      {formError && <p className="asm-banner" role="alert">{formError}</p>}
      {notice && !formError && <p className="asm-notice" role="status">{notice}</p>}

      {firstLoad ? (
        <AssessmentsSkeleton isAdmin={isAdmin} />
      ) : (
        <>
          {isAdmin && (
            <section className="ui-card asm-section">
              <h2 className="asm-section-title">
                <ClipboardList size={18} /> Add an assessment
              </h2>

              <form onSubmit={handleAdd} className="asm-form">
                <div style={{ minWidth: 0 }}>
                  <label htmlFor="asm-term" className="asm-caption">Term</label>
                  <select
                    id="asm-term"
                    value={form.term_id}
                    onChange={(e) => setForm({ ...form, term_id: e.target.value })}
                    required
                    disabled={busy || termOptionsDisabled}
                    className="asm-input"
                  >
                    <option value="">
                      {termsLoading
                        ? 'Loading terms…'
                        : terms.length === 0
                          ? 'No terms available'
                          : 'Select a term'}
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
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Opener"
                    required
                    disabled={busy}
                    className="asm-input"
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
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                    disabled={busy}
                    className="asm-input"
                  />
                </div>

                <div style={{ minWidth: 0 }}>
                  <label htmlFor="asm-max" className="asm-caption">Max score</label>
                  <input
                    id="asm-max"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    value={form.max_score}
                    onChange={(e) => setForm({ ...form, max_score: e.target.value })}
                    disabled={busy}
                    className="asm-input"
                  />
                </div>

                <button
                  type="submit"
                  className="primary asm-submit"
                  disabled={busy || !form.term_id || !form.name.trim()}
                >
                  <Plus size={16} /> {busy ? 'Adding…' : 'Add assessment'}
                </button>
              </form>

              <p className="asm-hint">
                Weight is how much this assessment counts toward the term. Max score is the highest mark a student can get.
              </p>
            </section>
          )}

          <section className="ui-card asm-section" style={{ padding: 0, overflow: 'hidden' }}>
            {!loading && assessments.length === 0 && (
              <div className="asm-empty">
                <ClipboardList size={28} className="muted" style={{ marginBottom: 8 }} />
                <p className="asm-muted">
                  No assessments defined yet.{isAdmin ? ' Add the first one above.' : ''}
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
                        <th>Assessment</th>
                        <th style={{ textAlign: 'center' }}>Weight</th>
                        <th style={{ textAlign: 'center' }}>Max score</th>
                        {isAdmin && <th style={{ width: 80, textAlign: 'right' }}>Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {assessments.map((a) => (
                        <tr key={a.id}>
                          <td>{termLabel(a.terms)}</td>
                          <td><strong>{a.name}</strong></td>
                          <td style={{ textAlign: 'center' }}>
                            <span className="asm-weight">{a.weight}%</span>
                          </td>
                          <td style={{ textAlign: 'center' }}>{a.max_score}</td>
                          {isAdmin && <td style={{ textAlign: 'right' }}>{renderRowActions(a)}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="cards-mobile" style={{ padding: 12 }}>
                  {assessments.map((a) => (
                    <div key={a.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 15, fontWeight: 700 }}>{a.name}</div>
                          <div className="asm-muted" style={{ marginTop: 2 }}>{termLabel(a.terms)}</div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
                            <span className="asm-weight">{a.weight}% weight</span>
                            <span className="asm-muted">Max {a.max_score}</span>
                          </div>
                        </div>
                        {renderRowActions(a)}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}

      {createPortal(
        <ConfirmModal
          open={!!confirmDelete}
          title="Delete assessment?"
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