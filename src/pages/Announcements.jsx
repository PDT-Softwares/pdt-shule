import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, Megaphone, Calendar, ChevronDown, ChevronUp } from 'lucide-react'
import { useAnnouncements } from '../hooks/useAnnouncements'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const BODY_LIMIT = 2000
const PREVIEW_CHARS = 180

const AUDIENCES = [
  { value: 'all', label: 'Everyone', badge: 'badge-primary', hint: 'Visible to all staff, teachers and students.' },
  { value: 'teachers', label: 'Teachers', badge: 'badge-success', hint: 'Visible to teachers and class teachers.' },
  { value: 'students', label: 'Students', badge: 'badge-warning', hint: 'Visible to students.' },
  { value: 'staff', label: 'Staff', badge: 'badge-muted', hint: 'Visible to administrators and staff only.' },
]

const EMPTY_FORM = { title: '', body: '', audience: 'all' }

const pageCss = `
  .an-header {
    display: flex; justify-content: space-between; align-items: flex-end;
    gap: 16px; flex-wrap: wrap; margin-bottom: 20px;
  }
  .an-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .an-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }

  .an-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; line-height: 1.5;
    background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); word-break: break-word;
  }

  .an-list { display: flex; flex-direction: column; gap: 12px; }
  .an-card { padding: 18px 20px; }
  .an-card-head {
    display: flex; justify-content: space-between; align-items: flex-start;
    gap: 12px; margin-bottom: 8px;
  }
  .an-card-title { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.3; word-break: break-word; }
  .an-meta {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    margin-top: 4px; font-size: 12px; color: var(--text-muted);
  }
  .an-actions { display: flex; gap: 4px; flex-shrink: 0; }
  .an-body {
    margin: 8px 0 0; white-space: pre-wrap; font-size: 14px;
    line-height: 1.6; word-break: break-word; color: var(--text);
  }
  .an-more {
    margin-top: 8px; display: inline-flex; align-items: center; gap: 4px;
    padding: 4px 8px; font-size: 12px; font-weight: 600; border-radius: 999px;
    background: transparent; border: 1px solid var(--border); color: var(--text-muted);
    cursor: pointer; box-shadow: none;
  }
  .an-more:hover:not(:disabled) { transform: none; color: var(--text); }
  .an-footer { margin-top: 12px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  .an-empty { text-align: center; padding: 40px 20px; }
  .an-muted { margin: 0; font-size: 13px; color: var(--text-muted); }

  .an-skel {
    position: relative; overflow: hidden;
    background: var(--surface-2); border-radius: 6px; flex-shrink: 0;
  }
  .an-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: an-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes an-shimmer { 100% { transform: translateX(100%); } }

  .an-backdrop {
    position: fixed; inset: 0; z-index: 1000;
    background: rgba(2, 6, 23, 0.6);
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .an-sheet {
    width: 100%; max-width: 560px; max-height: 90vh;
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 16px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }
  .an-sheet-head {
    flex-shrink: 0; display: flex; justify-content: space-between; align-items: center;
    padding: 18px 24px; border-bottom: 1px solid var(--border);
  }
  .an-sheet-title { margin: 0; font-size: 18px; font-weight: 700; }
  .an-sheet-body { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 24px; }
  .an-sheet-foot {
    flex-shrink: 0; display: flex; gap: 8px; justify-content: flex-end;
    padding: 14px 24px; border-top: 1px solid var(--border);
  }
  .an-close {
    padding: 6px; background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); box-shadow: none;
  }
  .an-close:hover:not(:disabled) { transform: none; color: var(--text); }

  .an-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
  .an-label { font-size: 13px; font-weight: 600; display: flex; justify-content: space-between; gap: 8px; }
  .an-count { font-size: 12px; font-weight: 500; color: var(--text-muted); }
  .an-count.is-near { color: var(--warning); }
  .an-count.is-over { color: var(--danger); }
  .an-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box;
  }
  .an-textarea {
    width: 100%; min-height: 140px; padding: 12px 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; line-height: 1.5;
    font-family: inherit; resize: vertical; box-sizing: border-box;
  }
  .an-input:focus, .an-textarea:focus {
    outline: none; border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .an-input:disabled, .an-textarea:disabled { opacity: 0.6; cursor: not-allowed; }
  .an-hint { font-size: 12px; color: var(--text-muted); margin: 0; }
  .an-field-error { font-size: 12px; color: var(--danger); margin: 0; font-weight: 600; }

  .an-audience { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .an-audience button {
    padding: 10px 12px; border-radius: 10px; font-size: 13px; font-weight: 600;
    text-align: left; border: 1px solid var(--border); background: var(--surface);
    color: var(--text); box-shadow: none; cursor: pointer;
  }
  .an-audience button:hover:not(:disabled) { transform: none; border-color: var(--primary); }
  .an-audience button.is-active { border-color: var(--primary); background: var(--primary-soft); }
  .an-audience button:disabled { opacity: 0.6; cursor: not-allowed; }

  @media (max-width: 640px) {
    .an-title { font-size: 22px; }
    .an-card { padding: 16px; }
    .an-card-title { font-size: 16px; }
    .an-backdrop { align-items: flex-end; padding: 0; }
    .an-sheet {
      max-width: 100%; max-height: 92vh;
      border-radius: 16px 16px 0 0; border-bottom: none;
    }
    .an-sheet-head, .an-sheet-foot { padding-left: 16px; padding-right: 16px; }
    .an-sheet-body { padding: 16px; }
    .an-sheet-foot button { flex: 1; }
    .an-audience { grid-template-columns: 1fr; }
  }
  @media (prefers-reduced-motion: reduce) {
    .an-skel::after { animation: none; }
  }
`

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function audienceOf(value) {
  return AUDIENCES.find((a) => a.value === value) ?? { value, label: value, badge: 'badge-muted', hint: '' }
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="an-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function ListSkeleton({ count = 3 }) {
  return (
    <div className="an-list" role="status" aria-busy="true" aria-label="Loading announcements">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-card an-card">
          <Skel w="55%" h={17} />
          <Skel w="30%" h={11} style={{ marginTop: 8 }} />
          <Skel w="100%" h={12} style={{ marginTop: 14 }} />
          <Skel w="90%" h={12} style={{ marginTop: 8 }} />
          <Skel w={80} h={20} r={999} style={{ marginTop: 14 }} />
        </div>
      ))}
    </div>
  )
}

function AnnouncementCard({ a, busy, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const aud = audienceOf(a.audience)
  const body = a.body ?? ''
  const long = body.length > PREVIEW_CHARS
  const shown = !long || expanded ? body : `${body.slice(0, PREVIEW_CHARS).trimEnd()}…`

  return (
    <article className="ui-card an-card">
      <div className="an-card-head">
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3 className="an-card-title">{a.title}</h3>
          <div className="an-meta">
            <Calendar size={12} />
            <span>{formatDate(a.created_at)}</span>
            <span aria-hidden="true">·</span>
            <span className={`badge ${aud.badge}`} style={{ fontSize: 11 }}>{aud.label}</span>
          </div>
        </div>
        <div className="an-actions">
          <button
            type="button"
            onClick={() => onEdit(a)}
            disabled={busy}
            aria-label={`Edit ${a.title}`}
            title="Edit"
            style={{ padding: '6px 8px' }}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="danger"
            onClick={() => onDelete(a)}
            disabled={busy}
            aria-label={`Delete ${a.title}`}
            title="Delete"
            style={{ padding: '6px 8px' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <p className="an-body">{shown}</p>

      {long && (
        <button type="button" className="an-more" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </article>
  )
}

export default function Announcements() {
  const { announcements, loading, error, addAnnouncement, updateAnnouncement, deleteAnnouncement } = useAnnouncements()

  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({})
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [pageError, setPageError] = useState('')

  const firstLoad = loading && announcements.length === 0

  const initial = useMemo(() => (editingId ? null : EMPTY_FORM), [editingId])

  const titleError = touched.title && !form?.title?.trim() ? 'Please enter a title.' : ''
  const bodyError = touched.body && !form?.body?.trim() ? 'Please write the announcement.' : ''
  const bodyCount = form?.body?.length ?? 0
  const countClass = bodyCount > BODY_LIMIT ? 'is-over' : bodyCount > BODY_LIMIT * 0.9 ? 'is-near' : ''

  const isDirty = useMemo(() => {
    if (!form) return false
    if (editingId) {
      const original = announcements.find((a) => a.id === editingId)
      if (!original) return true
      return original.title !== form.title || original.body !== form.body || original.audience !== form.audience
    }
    return form.title.trim() !== '' || form.body.trim() !== ''
  }, [form, editingId, announcements])

  function openNew() {
    setForm({ ...EMPTY_FORM })
    setEditingId(null)
    setFormError('')
    setTouched({})
  }

  function openEdit(a) {
    setForm({ title: a.title ?? '', body: a.body ?? '', audience: a.audience ?? 'all' })
    setEditingId(a.id)
    setFormError('')
    setTouched({})
  }

  function requestClose() {
    if (isDirty && !window.confirm('Discard your changes?')) return
    setForm(null)
    setEditingId(null)
    setFormError('')
    setTouched({})
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setTouched({ title: true, body: true })

    const title = form.title.trim()
    const body = form.body.trim()
    if (!title || !body) return
    if (body.length > BODY_LIMIT) {
      setFormError(`The announcement is too long. Keep it under ${BODY_LIMIT} characters.`)
      return
    }

    setBusy(true)
    setFormError('')
    try {
      const payload = { title, body, audience: form.audience }
      if (editingId) await updateAnnouncement(editingId, payload)
      else await addAnnouncement(payload)
      setForm(null)
      setEditingId(null)
      setTouched({})
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return
    setBusy(true)
    setPageError('')
    try {
      await deleteAnnouncement(confirmDelete.id)
      setConfirmDelete(null)
    } catch (err) {
      setPageError(err.message)
      setConfirmDelete(null)
    } finally {
      setBusy(false)
    }
  }

  // Closing with Escape, but only when nothing is in progress
  function handleKeyDown(e) {
    if (e.key === 'Escape' && !busy) requestClose()
  }

  const formModal = form
    ? createPortal(
        <div className="an-backdrop" role="dialog" aria-modal="true" aria-labelledby="an-form-title" onKeyDown={handleKeyDown}>
          <form className="an-sheet" onSubmit={handleSubmit} noValidate>
            <div className="an-sheet-head">
              <h2 id="an-form-title" className="an-sheet-title">
                {editingId ? 'Edit announcement' : 'New announcement'}
              </h2>
              <button type="button" className="an-close" onClick={requestClose} disabled={busy} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="an-sheet-body">
              <div className="an-field">
                <label htmlFor="an-title" className="an-label">Title</label>
                <input
                  id="an-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, title: true }))}
                  placeholder="e.g. Mid-term break"
                  disabled={busy}
                  className="an-input"
                  autoComplete="off"
                  aria-invalid={!!titleError}
                />
                {titleError && <p className="an-field-error">{titleError}</p>}
              </div>

              <div className="an-field">
                <label htmlFor="an-body" className="an-label">
                  <span>Message</span>
                  <span className={`an-count ${countClass}`}>{bodyCount} / {BODY_LIMIT}</span>
                </label>
                <textarea
                  id="an-body"
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, body: true }))}
                  placeholder="Write the announcement here…"
                  disabled={busy}
                  className="an-textarea"
                  aria-invalid={!!bodyError}
                />
                {bodyError && <p className="an-field-error">{bodyError}</p>}
              </div>

              <div className="an-field">
                <span className="an-label">Who should see this</span>
                <div className="an-audience" role="radiogroup" aria-label="Audience">
                  {AUDIENCES.map((a) => {
                    const active = form.audience === a.value
                    return (
                      <button
                        key={a.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={busy}
                        onClick={() => setForm({ ...form, audience: a.value })}
                        className={active ? 'is-active' : ''}
                      >
                        <div>{a.label}</div>
                        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', marginTop: 2 }}>
                          {a.hint}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {formError && <p className="an-banner" role="alert" style={{ margin: 0 }}>{formError}</p>}
            </div>

            <div className="an-sheet-foot">
              <button type="button" onClick={requestClose} disabled={busy}>Cancel</button>
              <button type="submit" className="primary" disabled={busy} style={{ minWidth: 130 }}>
                {busy ? 'Saving…' : editingId ? 'Save changes' : 'Post announcement'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )
    : null

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="an-header">
        <div>
          <h1 className="an-title">Announcements</h1>
          <p className="an-sub">
            {firstLoad
              ? <span className="an-skel" style={{ display: 'inline-block', width: 180, height: 12, verticalAlign: 'middle' }} />
              : `${announcements.length} ${announcements.length === 1 ? 'announcement' : 'announcements'} posted`}
          </p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={openNew}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 999 }}
        >
          <Plus size={16} /> New announcement
        </button>
      </header>

      {error && <p className="an-banner" role="alert">{error}</p>}
      {pageError && <p className="an-banner" role="alert">{pageError}</p>}

      {firstLoad && <ListSkeleton />}

      {!firstLoad && !loading && announcements.length === 0 && (
        <section className="ui-card an-empty">
          <Megaphone size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="an-muted">No announcements yet. Post the first one with the button above.</p>
        </section>
      )}

      {announcements.length > 0 && (
        <div className="an-list">
          {announcements.map((a) => (
            <AnnouncementCard
              key={a.id}
              a={a}
              busy={busy}
              onEdit={openEdit}
              onDelete={(item) => setConfirmDelete({ id: item.id, title: item.title })}
            />
          ))}
        </div>
      )}

      {formModal}

      {createPortal(
        <ConfirmModal
          open={!!confirmDelete}
          title="Delete announcement?"
          message={`"${confirmDelete?.title ?? ''}" will be removed for everyone it was shared with. This cannot be undone.`}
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