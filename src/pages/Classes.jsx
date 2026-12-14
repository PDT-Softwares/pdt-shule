import { Fragment, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight, Plus, Pencil, Trash2, X, GraduationCap } from 'lucide-react'
import { useClasses } from '../hooks/useClasses'
import { supabase } from '../lib/supabase'
import { useSchool } from '../contexts/SchoolContext'
import { ALL_CLASSES } from '../lib/kenyaConstants'
import EditableSelect from '../components/EditableSelect'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const PRESET_STREAMS = [
  'East', 'West', 'North', 'South',
  'Blue', 'Red', 'Green', 'Yellow',
  'A', 'B', 'C', 'D',
  'Alpha', 'Beta', 'Gamma', 'Delta',
]

const pageCss = `
  .cls-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  .cls-title {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .cls-sub {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--text-muted);
  }

  .cls-add {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    align-items: end;
    padding: 16px;
    margin-bottom: 20px;
  }
  .cls-caption {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  .cls-input {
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
  .cls-input:focus {
    outline: none;
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .cls-input:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .cls-add-btn {
    height: 46px;
    min-width: 140px;
    padding: 0 18px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-sizing: border-box;
    white-space: nowrap;
  }

  .cls-banner {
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
  .cls-level {
    display: inline-flex;
    align-items: center;
    font-size: 12px;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--text-muted);
    border: 1px solid var(--border);
    white-space: nowrap;
  }
  .cls-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-muted);
    box-shadow: none;
  }
  .cls-toggle:hover:not(:disabled) {
    transform: none;
    color: var(--text);
  }
  .cls-toggle.is-open {
    border-color: var(--primary);
    color: var(--primary);
  }
  .cls-toggle svg {
    transition: transform 0.2s ease;
  }
  .cls-toggle.is-open svg {
    transform: rotate(90deg);
  }
  .cls-panel {
    padding: 16px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 12px;
  }
  .cls-panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .cls-panel-title {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
  }
  .cls-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .cls-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px 6px 12px;
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--border);
    font-size: 13px;
    font-weight: 600;
  }
  .cls-chip-btn {
    background: transparent;
    border: none;
    padding: 2px;
    cursor: pointer;
    color: var(--text-muted);
    display: flex;
    box-shadow: none;
  }
  .cls-chip-btn:hover:not(:disabled) {
    background: transparent;
    transform: none;
    color: var(--text);
  }
  .cls-chip-btn.is-danger:hover:not(:disabled) {
    color: var(--danger);
  }
  .cls-muted {
    margin: 0;
    font-size: 13px;
    color: var(--text-muted);
  }

  .cls-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .cls-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: cls-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes cls-shimmer {
    100% { transform: translateX(100%); }
  }

  .cls-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(2, 6, 23, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 1000;
  }
  .cls-sheet {
    width: 100%;
    max-width: 420px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }
  .cls-sheet-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 18px 24px;
    border-bottom: 1px solid var(--border);
  }
  .cls-sheet-body {
    padding: 20px 24px;
    overflow-y: auto;
  }
  .cls-sheet-foot {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    padding: 14px 24px;
    border-top: 1px solid var(--border);
  }

  @media (max-width: 640px) {
    .cls-add {
      grid-template-columns: 1fr;
    }
    .cls-add-btn {
      width: 100%;
    }
    .cls-backdrop {
      align-items: flex-end;
      padding: 0;
    }
    .cls-sheet {
      max-width: 100%;
      border-radius: 16px 16px 0 0;
      border-bottom: none;
    }
    .cls-sheet-head,
    .cls-sheet-foot {
      padding-left: 16px;
      padding-right: 16px;
    }
    .cls-sheet-body {
      padding: 16px;
    }
    .cls-sheet-foot button {
      flex: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cls-skel::after { animation: none; }
    .cls-toggle svg { transition: none; }
  }
`

async function fetchStreams(schoolId) {
  const { data, error } = await supabase
    .from('streams')
    .select('*')
    .eq('school_id', schoolId)
    .order('name', { ascending: true })
  if (error) throw error
  return data ?? []
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="cls-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function TableSkeleton({ rows = 4 }) {
  return (
    <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }} role="status" aria-busy="true" aria-label="Loading classes">
      <table>
        <thead>
          <tr>
            <th>Class</th>
            <th>Level</th>
            <th>Streams</th>
            <th style={{ width: 150 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td><Skel w={120} h={14} /></td>
              <td><Skel w={70} h={18} r={999} /></td>
              <td><Skel w={90} h={24} r={999} /></td>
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
    <div className="cards-mobile" role="status" aria-busy="true" aria-label="Loading classes">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Skel w="45%" h={14} />
            <Skel w="30%" h={11} />
          </div>
          <Skel w={110} h={28} r={999} style={{ marginTop: 12 }} />
        </div>
      ))}
    </div>
  )
}

export default function Classes() {
  const { currentSchool, currentRole } = useSchool()
  const { classes, loading, error, addClass, updateClass, deleteClass } = useClasses()

  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'

  const [streams, setStreams] = useState([])
  const [streamsLoading, setStreamsLoading] = useState(false)

  const [newClassName, setNewClassName] = useState('')
  const [editing, setEditing] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [pageError, setPageError] = useState('')

  const [streamForm, setStreamForm] = useState(null)
  const [editingStreamId, setEditingStreamId] = useState(null)
  const [streamError, setStreamError] = useState('')

  const [confirmClass, setConfirmClass] = useState(null)
  const [confirmStream, setConfirmStream] = useState(null)

  useEffect(() => {
    if (!schoolId) return
    let cancelled = false
    setStreams([])
    setStreamsLoading(true)
    setExpandedId(null)
    setEditing(null)

    fetchStreams(schoolId)
      .then((data) => {
        if (!cancelled) setStreams(data)
      })
      .catch((err) => {
        if (!cancelled) setPageError(err.message)
      })
      .finally(() => {
        if (!cancelled) setStreamsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [schoolId])

  async function refreshStreams() {
    if (!schoolId) return
    try {
      setStreams(await fetchStreams(schoolId))
    } catch (err) {
      setPageError(err.message)
    }
  }

  const streamsByClass = useMemo(() => {
    const map = {}
    for (const s of streams) {
      if (!map[s.class_id]) map[s.class_id] = []
      map[s.class_id].push(s)
    }
    return map
  }, [streams])

  const availableClasses = useMemo(
    () => ALL_CLASSES.filter((c) => !classes.some((x) => x.name === c)),
    [classes]
  )

  async function handleAddClass(e) {
    e.preventDefault()
    if (!newClassName || !isAdmin) return
    setBusy(true)
    setFormError('')
    try {
      const level = ALL_CLASSES.indexOf(newClassName) + 1
      await addClass({ name: newClassName, level })
      setNewClassName('')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveEditClass() {
    if (!editing?.name || !isAdmin) return
    setBusy(true)
    setFormError('')
    try {
      const level = ALL_CLASSES.indexOf(editing.name) + 1
      await updateClass(editing.id, { name: editing.name, level })
      setEditing(null)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteClass() {
    if (!isAdmin || !confirmClass) return
    setBusy(true)
    setFormError('')
    try {
      await deleteClass(confirmClass.id)
      if (expandedId === confirmClass.id) setExpandedId(null)
      setConfirmClass(null)
      await refreshStreams()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function openNewStream(classId) {
    if (!isAdmin) return
    setStreamForm({ class_id: classId, name: '' })
    setEditingStreamId(null)
    setStreamError('')
  }

  function openEditStream(s) {
    if (!isAdmin) return
    setStreamForm({ class_id: s.class_id, name: s.name })
    setEditingStreamId(s.id)
    setStreamError('')
  }

  function closeStreamForm() {
    setStreamForm(null)
    setEditingStreamId(null)
    setStreamError('')
  }

  async function handleSaveStream(e) {
    e.preventDefault()
    if (!isAdmin || !streamForm) return

    const trimmed = streamForm.name.trim()
    if (!trimmed) {
      setStreamError('Please enter a stream name.')
      return
    }

    const duplicate = streams.some(
      (s) =>
        s.class_id === streamForm.class_id &&
        s.id !== editingStreamId &&
        s.name.toLowerCase() === trimmed.toLowerCase()
    )
    if (duplicate) {
      setStreamError('This class already has a stream with that name.')
      return
    }

    setBusy(true)
    setStreamError('')
    try {
      if (editingStreamId) {
        const { error: err } = await supabase
          .from('streams')
          .update({ name: trimmed })
          .eq('id', editingStreamId)
          .eq('school_id', schoolId)
        if (err) throw err
      } else {
        const { error: err } = await supabase.from('streams').insert({
          school_id: schoolId,
          class_id: streamForm.class_id,
          name: trimmed,
        })
        if (err) throw err
      }
      closeStreamForm()
      await refreshStreams()
    } catch (err) {
      setStreamError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteStream() {
    if (!isAdmin || !confirmStream) return
    setBusy(true)
    setPageError('')
    try {
      const { error: err } = await supabase
        .from('streams')
        .delete()
        .eq('id', confirmStream.id)
        .eq('school_id', schoolId)
      if (err) throw err
      setConfirmStream(null)
      await refreshStreams()
    } catch (err) {
      setPageError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function renderStreamToggle(c, count) {
    const isOpen = expandedId === c.id
    return (
      <button
        type="button"
        onClick={() => setExpandedId(isOpen ? null : c.id)}
        className={`cls-toggle ${isOpen ? 'is-open' : ''}`}
        aria-expanded={isOpen}
      >
        <ChevronRight size={14} />
        {streamsLoading && count === 0 ? '…' : `${count} stream${count === 1 ? '' : 's'}`}
      </button>
    )
  }

  function renderStreamPanel(c, list) {
    return (
      <div className="cls-panel">
        <div className="cls-panel-head">
          <h3 className="cls-panel-title">Streams in {c.name}</h3>
          {isAdmin && (
            <button
              type="button"
              className="primary"
              onClick={() => openNewStream(c.id)}
              style={{ padding: '6px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, borderRadius: 999 }}
            >
              <Plus size={14} /> Add stream
            </button>
          )}
        </div>

        {streamsLoading && list.length === 0 && <p className="cls-muted">Loading streams…</p>}

        {!streamsLoading && list.length === 0 && (
          <p className="cls-muted">
            No streams yet.{isAdmin ? ' Add one to group students, for example A, B, East or West.' : ''}
          </p>
        )}

        {list.length > 0 && (
          <div className="cls-chips">
            {list.map((s) => (
              <span key={s.id} className="cls-chip">
                {s.name}
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      className="cls-chip-btn"
                      onClick={() => openEditStream(s)}
                      aria-label={`Edit stream ${s.name}`}
                      title="Edit stream"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      className="cls-chip-btn is-danger"
                      onClick={() => setConfirmStream(s)}
                      aria-label={`Delete stream ${s.name}`}
                      title="Delete stream"
                    >
                      <Trash2 size={12} />
                    </button>
                  </>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    )
  }

  function renderTableActions(c) {
    if (editing?.id === c.id) {
      return (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" onClick={handleSaveEditClass} disabled={busy} className="primary" style={{ padding: '6px 12px', borderRadius: 999 }}>
            Save
          </button>
          <button type="button" onClick={() => setEditing(null)} disabled={busy} style={{ padding: '6px 12px', borderRadius: 999 }}>
            Cancel
          </button>
        </div>
      )
    }
    if (!isAdmin) return null
    return (
      <div style={{ display: 'flex', gap: 4 }}>
        <button
          type="button"
          onClick={() => setEditing({ id: c.id, name: c.name })}
          disabled={busy}
          aria-label={`Edit ${c.name}`}
          title="Edit class"
          style={{ padding: '6px 8px' }}
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className="danger"
          onClick={() => setConfirmClass({ id: c.id, name: c.name })}
          disabled={busy}
          aria-label={`Delete ${c.name}`}
          title="Delete class"
          style={{ padding: '6px 8px' }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    )
  }

  const showListSkeleton = loading && classes.length === 0 && !!schoolId

  const streamModal = streamForm && isAdmin ? (
    <div className="cls-backdrop" role="dialog" aria-modal="true" aria-labelledby="cls-stream-title">
      <form className="cls-sheet" onSubmit={handleSaveStream}>
        <div className="cls-sheet-head">
          <h2 id="cls-stream-title" style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            {editingStreamId ? 'Edit stream' : 'Add stream'}
          </h2>
          <button
            type="button"
            onClick={closeStreamForm}
            disabled={busy}
            aria-label="Close"
            style={{ padding: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="cls-sheet-body">
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
            Stream name
            <EditableSelect
              value={streamForm.name}
              onChange={(v) => setStreamForm({ ...streamForm, name: v })}
              options={PRESET_STREAMS}
              placeholder="e.g. A, East, Blue"
              required
            />
          </label>
          <p className="cls-muted" style={{ marginTop: 10 }}>
            Pick a common name or type your own.
          </p>
          {streamError && <p className="cls-banner" style={{ marginTop: 14, marginBottom: 0 }}>{streamError}</p>}
        </div>

        <div className="cls-sheet-foot">
          <button type="button" onClick={closeStreamForm} disabled={busy} style={{ borderRadius: 999 }}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={busy} style={{ borderRadius: 999, minWidth: 120 }}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  ) : null

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="cls-header">
        <div>
          <h1 className="cls-title">Classes & streams</h1>
          <p className="cls-sub">
            {showListSkeleton
              ? <Skel w={180} h={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} />
              : `${classes.length} ${classes.length === 1 ? 'class' : 'classes'} · ${streams.length} ${streams.length === 1 ? 'stream' : 'streams'}`}
          </p>
        </div>
      </header>

      {pageError && <p className="cls-banner" role="alert">{pageError}</p>}
      {error && <p className="cls-banner" role="alert">{error}</p>}

      {isAdmin && (
        <form onSubmit={handleAddClass} className="ui-card cls-add">
          <div style={{ minWidth: 0 }}>
            <label htmlFor="cls-new-class" className="cls-caption">Add a class</label>
            <select
              id="cls-new-class"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              required
              disabled={availableClasses.length === 0 || busy}
              className="cls-input"
            >
              <option value="">
                {availableClasses.length === 0 ? 'All classes have been added' : 'Select a class'}
              </option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="primary cls-add-btn"
            disabled={busy || !newClassName}
          >
            <Plus size={16} /> {busy ? 'Adding…' : 'Add class'}
          </button>
        </form>
      )}

      {formError && <p className="cls-banner" role="alert">{formError}</p>}

      {showListSkeleton && (
        <>
          <TableSkeleton />
          <CardsSkeleton />
        </>
      )}

      {!loading && classes.length === 0 && (
        <div className="ui-card" style={{ textAlign: 'center', padding: 40 }}>
          <GraduationCap size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>
            No classes yet.{isAdmin ? ' Add your first one above.' : ''}
          </p>
        </div>
      )}

      {classes.length > 0 && (
        <>
          <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Level</th>
                  <th>Streams</th>
                  <th style={{ width: 150 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => {
                  const list = streamsByClass[c.id] ?? []
                  const isEditing = editing?.id === c.id
                  const isOpen = expandedId === c.id
                  return (
                    <Fragment key={c.id}>
                      <tr>
                        <td>
                          {isEditing ? (
                            <select
                              value={editing.name}
                              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                              className="cls-input"
                              style={{ maxWidth: 220 }}
                            >
                              {ALL_CLASSES.map((cl) => (
                                <option key={cl} value={cl}>{cl}</option>
                              ))}
                            </select>
                          ) : (
                            <strong>{c.name}</strong>
                          )}
                        </td>
                        <td><span className="cls-level">Level {c.level ?? '—'}</span></td>
                        <td>{renderStreamToggle(c, list.length)}</td>
                        <td>{renderTableActions(c)}</td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={4} style={{ padding: '0 16px 16px' }}>
                            {renderStreamPanel(c, list)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="cards-mobile">
            {classes.map((c) => {
              const list = streamsByClass[c.id] ?? []
              const isEditing = editing?.id === c.id
              const isOpen = expandedId === c.id
              return (
                <div key={c.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {isEditing ? (
                        <select
                          value={editing.name}
                          onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                          className="cls-input"
                        >
                          {ALL_CLASSES.map((cl) => (
                            <option key={cl} value={cl}>{cl}</option>
                          ))}
                        </select>
                      ) : (
                        <>
                          <div style={{ fontSize: 15, fontWeight: 700 }}>{c.name}</div>
                          <div className="cls-muted" style={{ marginTop: 2 }}>
                            Level {c.level ?? '—'} · {list.length} {list.length === 1 ? 'stream' : 'streams'}
                          </div>
                        </>
                      )}
                    </div>
                    {!isEditing && isAdmin && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => setEditing({ id: c.id, name: c.name })}
                          disabled={busy}
                          aria-label={`Edit ${c.name}`}
                          style={{ padding: '6px 8px' }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => setConfirmClass({ id: c.id, name: c.name })}
                          disabled={busy}
                          aria-label={`Delete ${c.name}`}
                          style={{ padding: '6px 8px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                      <button type="button" onClick={handleSaveEditClass} disabled={busy} className="primary" style={{ flex: 1 }}>
                        Save
                      </button>
                      <button type="button" onClick={() => setEditing(null)} disabled={busy} style={{ flex: 1 }}>
                        Cancel
                      </button>
                    </div>
                  )}

                  {!isEditing && (
                    <div style={{ marginTop: 12 }}>
                      {renderStreamToggle(c, list.length)}
                      {isOpen && <div style={{ marginTop: 10 }}>{renderStreamPanel(c, list)}</div>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      {streamModal && createPortal(streamModal, document.body)}

      <ConfirmModal
        open={!!confirmClass}
        title="Delete class?"
        message={`"${confirmClass?.name ?? ''}" and its streams will be removed. Students assigned to it will be unassigned.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDeleteClass}
        onCancel={() => setConfirmClass(null)}
      />

      <ConfirmModal
        open={!!confirmStream}
        title="Delete stream?"
        message={`"${confirmStream?.name ?? ''}" will be removed. Students assigned to it will be unassigned.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDeleteStream}
        onCancel={() => setConfirmStream(null)}
      />

      <PageFooter />
    </div>
  )
}