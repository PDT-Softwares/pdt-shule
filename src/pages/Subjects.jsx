import { useState } from 'react'
import { Plus, Pencil, Trash2, BookOpen, Check, X } from 'lucide-react'
import { useSubjects } from '../hooks/useSubjects'
import { useSchool } from '../contexts/SchoolContext'
import { ALL_SUBJECTS } from '../lib/kenyaConstants'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const pageCss = `
  .sub-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  .sub-title {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .sub-sub {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--text-muted);
  }

  .sub-add {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 140px auto;
    gap: 12px;
    align-items: end;
    padding: 16px;
    margin-bottom: 20px;
  }
  .sub-caption {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  .sub-input {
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
  .sub-input:focus {
    outline: none;
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .sub-input:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .sub-add-btn {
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
  .sub-hint {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--text-muted);
  }

  .sub-banner {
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
  .sub-code {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-muted);
  }
  .sub-actions {
    display: flex;
    gap: 4px;
  }
  .sub-edit-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .sub-edit-row .sub-input {
    height: 36px;
    font-size: 14px;
  }

  .sub-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .sub-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: sub-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes sub-shimmer {
    100% { transform: translateX(100%); }
  }

  .sub-empty {
    text-align: center;
    padding: 40px 20px;
  }

  @media (max-width: 640px) {
    .sub-add {
      grid-template-columns: 1fr;
    }
    .sub-add-btn {
      width: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sub-skel::after { animation: none; }
  }
`

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="sub-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function TableSkeleton({ rows = 5 }) {
  return (
    <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }} role="status" aria-busy="true" aria-label="Loading subjects">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Code</th>
            <th style={{ width: 120 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td><Skel w={160} h={14} /></td>
              <td><Skel w={56} h={22} r={6} /></td>
              <td><Skel w={80} h={26} r={6} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CardsSkeleton({ count = 3 }) {
  return (
    <div className="cards-mobile" role="status" aria-busy="true" aria-label="Loading subjects">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
          <Skel w="50%" h={14} />
          <Skel w="30%" h={11} style={{ marginTop: 8 }} />
        </div>
      ))}
    </div>
  )
}

// Builds a short code from the subject name, e.g. "Business Studies" -> "BS"
function makeCode(name) {
  return name
    .split(' ')
    .filter((w) => w && !['and', 'of', 'in'].includes(w.toLowerCase()))
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 4)
}

export default function Subjects() {
  const { subjects, loading, error, addSubject, updateSubject, deleteSubject } = useSubjects({ scope: 'all' })
  const { currentRole } = useSchool()
  const isAdmin = currentRole === 'admin'

  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [editing, setEditing] = useState(null) // { id, name, code }
  const [confirmDelete, setConfirmDelete] = useState(null)

  const showListSkeleton = loading && subjects.length === 0

  function handleNameChange(value) {
    setName(value)
    setCode(makeCode(value))
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!name.trim() || !isAdmin) return
    setBusy(true)
    setFormError('')
    try {
      await addSubject({ name: name.trim(), code: code.trim() })
      setName('')
      setCode('')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(s) {
    setEditing({ id: s.id, name: s.name, code: s.code ?? '' })
    setFormError('')
  }

  function cancelEdit() {
    setEditing(null)
    setFormError('')
  }

  async function handleSaveEdit() {
    if (!editing?.name?.trim() || !isAdmin) return
    setBusy(true)
    setFormError('')
    try {
      await updateSubject(editing.id, {
        name: editing.name.trim(),
        code: editing.code?.trim() || null,
      })
      setEditing(null)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!isAdmin || !confirmDelete) return
    setBusy(true)
    setFormError('')
    try {
      await deleteSubject(confirmDelete.id)
      setConfirmDelete(null)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Enter saves and Escape cancels while editing
  function handleEditKey(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSaveEdit()
    }
    if (e.key === 'Escape') cancelEdit()
  }

  function renderEditControls() {
    return (
      <div className="sub-edit-row">
        <button
          type="button"
          onClick={handleSaveEdit}
          disabled={busy}
          className="primary"
          aria-label="Save changes"
          style={{ padding: '6px 10px' }}
        >
          <Check size={14} />
        </button>
        <button
          type="button"
          onClick={cancelEdit}
          disabled={busy}
          aria-label="Cancel editing"
          style={{ padding: '6px 10px' }}
        >
          <X size={14} />
        </button>
      </div>
    )
  }

  function renderRowActions(s) {
    if (!isAdmin) return null
    return (
      <div className="sub-actions">
        <button
          type="button"
          onClick={() => startEdit(s)}
          disabled={busy}
          aria-label={`Edit ${s.name}`}
          title="Edit"
          style={{ padding: '6px 8px' }}
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className="danger"
          onClick={() => setConfirmDelete(s)}
          disabled={busy}
          aria-label={`Delete ${s.name}`}
          title="Delete"
          style={{ padding: '6px 8px' }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    )
  }

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="sub-header">
        <div>
          <h1 className="sub-title">Subjects</h1>
          <p className="sub-sub">
            {showListSkeleton
              ? <Skel w={200} h={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} />
              : `${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'} offered at your school`}
          </p>
        </div>
      </header>

      {error && <p className="sub-banner" role="alert">{error}</p>}
      {formError && <p className="sub-banner" role="alert">{formError}</p>}

      {isAdmin && (
        <form onSubmit={handleAdd} className="ui-card sub-add">
          <div style={{ minWidth: 0 }}>
            <label htmlFor="sub-name" className="sub-caption">Subject name</label>
            <select
              id="sub-name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              required
              disabled={busy}
              className="sub-input"
            >
              <option value="">Select a subject</option>
              {ALL_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: 0 }}>
            <label htmlFor="sub-code" className="sub-caption">Code</label>
            <input
              id="sub-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="MAT"
              disabled={busy}
              className="sub-input"
              autoComplete="off"
            />
          </div>

          <button type="submit" className="primary sub-add-btn" disabled={busy || !name}>
            <Plus size={16} /> {busy ? 'Adding…' : 'Add subject'}
          </button>
        </form>
      )}

      {showListSkeleton && (
        <>
          <TableSkeleton />
          <CardsSkeleton />
        </>
      )}

      {!loading && subjects.length === 0 && (
        <div className="ui-card sub-empty">
          <BookOpen size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>
            No subjects yet.{isAdmin ? ' Add your first one above.' : ''}
          </p>
        </div>
      )}

      {subjects.length > 0 && (
        <>
          {/* Desktop table */}
          <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  {isAdmin && <th style={{ width: 120 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => {
                  const isEditing = editing?.id === s.id
                  return (
                    <tr key={s.id}>
                      {isEditing ? (
                        <>
                          <td>
                            <select
                              value={editing.name}
                              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                              onKeyDown={handleEditKey}
                              className="sub-input"
                              style={{ height: 36, fontSize: 14, maxWidth: 260 }}
                              autoFocus
                            >
                              {ALL_SUBJECTS.map((sub) => (
                                <option key={sub} value={sub}>{sub}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              value={editing.code}
                              onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase().slice(0, 6) })}
                              onKeyDown={handleEditKey}
                              className="sub-input"
                              style={{ height: 36, fontSize: 14, width: 100 }}
                            />
                          </td>
                          <td>{renderEditControls()}</td>
                        </>
                      ) : (
                        <>
                          <td style={{ fontWeight: 600 }}>{s.name}</td>
                          <td>
                            <span className="sub-code">{s.code ?? '—'}</span>
                          </td>
                          {isAdmin && <td>{renderRowActions(s)}</td>}
                        </>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="cards-mobile">
            {subjects.map((s) => {
              const isEditing = editing?.id === s.id
              return (
                <div key={s.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <select
                        value={editing.name}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                        onKeyDown={handleEditKey}
                        className="sub-input"
                        autoFocus
                      >
                        {ALL_SUBJECTS.map((sub) => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                      <input
                        value={editing.code}
                        onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase().slice(0, 6) })}
                        onKeyDown={handleEditKey}
                        placeholder="Code"
                        className="sub-input"
                      />
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" onClick={handleSaveEdit} disabled={busy} className="primary" style={{ flex: 1 }}>
                          Save
                        </button>
                        <button type="button" onClick={cancelEdit} disabled={busy} style={{ flex: 1 }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 15, fontWeight: 700 }}>{s.name}</div>
                          <div style={{ marginTop: 6 }}>
                            <span className="sub-code">{s.code ?? '—'}</span>
                          </div>
                        </div>
                        {isAdmin && renderRowActions(s)}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title="Delete subject?"
        message={`"${confirmDelete?.name ?? ''}" will be removed. Marks recorded against it may also be deleted. This cannot be undone.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <PageFooter />
    </div>
  )
}
