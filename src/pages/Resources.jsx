import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, FolderOpen, BookOpen, ExternalLink } from 'lucide-react'
import { useResources } from '../hooks/useResources'
import { useSubjects } from '../hooks/useSubjects'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY_FORM = { title: '', description: '', url: '', subject_id: '' }
const DESCRIPTION_LIMIT = 500

const pageCss = `
  .rs-header {
    display: flex; justify-content: space-between; align-items: flex-end;
    gap: 16px; flex-wrap: wrap; margin-bottom: 20px;
  }
  .rs-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .rs-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }

  .rs-filter {
    display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 16px;
  }
  .rs-select {
    height: 42px; padding: 0 14px; border-radius: 999px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; min-width: 220px; box-sizing: border-box;
  }
  .rs-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }

  .rs-banner {
    margin: 0 0 16px; padding: 12px 14px; border-radius: 10px;
    font-size: 13px; font-weight: 600; line-height: 1.5;
    background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); word-break: break-word;
  }

  .rs-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px;
  }
  .rs-card { padding: 18px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .rs-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .rs-card-title { margin: 0; font-size: 16px; font-weight: 700; line-height: 1.3; word-break: break-word; }
  .rs-desc {
    margin: 0; font-size: 13px; color: var(--text-muted); line-height: 1.5;
    word-break: break-word; white-space: pre-wrap;
  }
  .rs-actions { display: flex; gap: 4px; flex-shrink: 0; }
  .rs-link {
    margin-top: auto; display: inline-flex; align-items: center; gap: 6px;
    font-size: 13px; font-weight: 600; color: var(--primary-hover);
    text-decoration: none; word-break: break-all;
  }
  .rs-link:hover { text-decoration: underline; }
  .rs-nolink { margin-top: auto; font-size: 12px; color: var(--text-muted); }

  .rs-empty { text-align: center; padding: 40px 20px; }
  .rs-muted { margin: 0; font-size: 13px; color: var(--text-muted); }

  .rs-skel {
    position: relative; overflow: hidden;
    background: var(--surface-2); border-radius: 6px; flex-shrink: 0;
  }
  .rs-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: rs-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes rs-shimmer { 100% { transform: translateX(100%); } }

  .rs-backdrop {
    position: fixed; inset: 0; z-index: 1000;
    background: rgba(2, 6, 23, 0.6);
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .rs-sheet {
    width: 100%; max-width: 520px; max-height: 90vh;
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 16px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }
  .rs-sheet-head {
    flex-shrink: 0; display: flex; justify-content: space-between; align-items: center;
    padding: 18px 24px; border-bottom: 1px solid var(--border);
  }
  .rs-sheet-title { margin: 0; font-size: 18px; font-weight: 700; }
  .rs-sheet-body { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 24px; }
  .rs-sheet-foot {
    flex-shrink: 0; display: flex; gap: 8px; justify-content: flex-end;
    padding: 14px 24px; border-top: 1px solid var(--border);
  }
  .rs-close {
    padding: 6px; background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); box-shadow: none;
  }
  .rs-close:hover:not(:disabled) { transform: none; color: var(--text); }

  .rs-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
  .rs-label { font-size: 13px; font-weight: 600; display: flex; justify-content: space-between; gap: 8px; }
  .rs-count { font-size: 12px; font-weight: 500; color: var(--text-muted); }
  .rs-count.is-over { color: var(--danger); }
  .rs-input, .rs-textarea {
    width: 100%; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box; font-family: inherit;
  }
  .rs-input { height: 46px; }
  .rs-textarea { min-height: 110px; padding-top: 12px; padding-bottom: 12px; resize: vertical; line-height: 1.5; }
  .rs-input:focus, .rs-textarea:focus, .rs-select-form:focus {
    outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .rs-input:disabled, .rs-textarea:disabled, .rs-select-form:disabled { opacity: 0.6; cursor: not-allowed; }
  .rs-select-form {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box;
  }
  .rs-hint { font-size: 12px; color: var(--text-muted); margin: 0; }
  .rs-field-error { font-size: 12px; color: var(--danger); margin: 0; font-weight: 600; }

  @media (max-width: 640px) {
    .rs-title { font-size: 22px; }
    .rs-grid { grid-template-columns: 1fr; }
    .rs-select { min-width: 0; width: 100%; }
    .rs-backdrop { align-items: flex-end; padding: 0; }
    .rs-sheet {
      max-width: 100%; max-height: 92vh;
      border-radius: 16px 16px 0 0; border-bottom: none;
    }
    .rs-sheet-head, .rs-sheet-foot { padding-left: 16px; padding-right: 16px; }
    .rs-sheet-body { padding: 16px; }
    .rs-sheet-foot button { flex: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .rs-skel::after { animation: none; }
  }
`

// Only web addresses are accepted, so links can't point to scripts or files on the device
function cleanUrl(value) {
  const raw = (value ?? '').trim()
  if (!raw) return { ok: true, value: '' }
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
  try {
    const u = new URL(withScheme)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false }
    return { ok: true, value: u.toString() }
  } catch {
    return { ok: false }
  }
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="rs-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function GridSkeleton({ count = 4 }) {
  return (
    <div className="rs-grid" role="status" aria-busy="true" aria-label="Loading resources">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-card rs-card">
          <Skel w="60%" h={16} />
          <Skel w={90} h={20} r={999} />
          <Skel w="100%" h={12} style={{ marginTop: 8 }} />
          <Skel w="80%" h={12} />
          <Skel w="45%" h={13} style={{ marginTop: 'auto' }} />
        </div>
      ))}
    </div>
  )
}

export default function Resources() {
  const { resources, loading, error, addResource, updateResource, deleteResource } = useResources()
  const { subjects } = useSubjects()

  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({})
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [pageError, setPageError] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')

  const firstLoad = loading && resources.length === 0

  const visible = useMemo(
    () => (subjectFilter ? resources.filter((r) => r.subject_id === subjectFilter) : resources),
    [resources, subjectFilter]
  )

  const subjectsInUse = useMemo(() => {
    const map = new Map()
    for (const r of resources) {
      if (r.subject_id && r.subjects?.name) map.set(r.subject_id, r.subjects.name)
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [resources])

  const titleError = touched.title && !form?.title?.trim() ? 'Please enter a title.' : ''
  const urlCheck = form ? cleanUrl(form.url) : { ok: true }
  const urlError = touched.url && !urlCheck.ok ? 'Enter a valid web address, for example https://example.com' : ''
  const descCount = form?.description?.length ?? 0

  const isDirty = useMemo(() => {
    if (!form) return false
    if (editingId) {
      const original = resources.find((r) => r.id === editingId)
      if (!original) return true
      return (
        original.title !== form.title ||
        (original.description ?? '') !== form.description ||
        (original.url ?? '') !== form.url ||
        (original.subject_id ?? '') !== form.subject_id
      )
    }
    return form.title.trim() !== '' || form.description.trim() !== '' || form.url.trim() !== ''
  }, [form, editingId, resources])

  function openNew() {
    setForm({ ...EMPTY_FORM })
    setEditingId(null)
    setFormError('')
    setTouched({})
  }

  function openEdit(r) {
    setForm({
      title: r.title ?? '',
      description: r.description ?? '',
      url: r.url ?? '',
      subject_id: r.subject_id ?? '',
    })
    setEditingId(r.id)
    setFormError('')
    setTouched({})
  }

  function requestClose() {
    if (busy) return
    if (isDirty && !window.confirm('Discard your changes?')) return
    setForm(null)
    setEditingId(null)
    setFormError('')
    setTouched({})
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setTouched({ title: true, url: true })

    const title = form.title.trim()
    const url = cleanUrl(form.url)
    if (!title) return
    if (!url.ok) return
    if (form.description.length > DESCRIPTION_LIMIT) {
      setFormError(`The description is too long. Keep it under ${DESCRIPTION_LIMIT} characters.`)
      return
    }

    const payload = {
      title,
      description: form.description.trim(),
      url: url.value,
      subject_id: form.subject_id || null,
    }

    setBusy(true)
    setFormError('')
    try {
      if (editingId) await updateResource(editingId, payload)
      else await addResource(payload)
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
      await deleteResource(confirmDelete.id)
      setConfirmDelete(null)
    } catch (err) {
      setPageError(err.message)
      setConfirmDelete(null)
    } finally {
      setBusy(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') requestClose()
  }

  const formModal = form
    ? createPortal(
        <div className="rs-backdrop" role="dialog" aria-modal="true" aria-labelledby="rs-form-title" onKeyDown={handleKeyDown}>
          <form className="rs-sheet" onSubmit={handleSubmit} noValidate>
            <div className="rs-sheet-head">
              <h2 id="rs-form-title" className="rs-sheet-title">
                {editingId ? 'Edit resource' : 'Add resource'}
              </h2>
              <button type="button" className="rs-close" onClick={requestClose} disabled={busy} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="rs-sheet-body">
              <div className="rs-field">
                <label htmlFor="rs-title" className="rs-label">Title</label>
                <input
                  id="rs-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, title: true }))}
                  placeholder="e.g. Algebra revision notes"
                  disabled={busy}
                  className="rs-input"
                  aria-invalid={!!titleError}
                  autoComplete="off"
                />
                {titleError && <p className="rs-field-error">{titleError}</p>}
              </div>

              <div className="rs-field">
                <label htmlFor="rs-subject" className="rs-label">Subject</label>
                <select
                  id="rs-subject"
                  value={form.subject_id}
                  onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                  disabled={busy}
                  className="rs-select-form"
                >
                  <option value="">None</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="rs-field">
                <label htmlFor="rs-url" className="rs-label">Link</label>
                <input
                  id="rs-url"
                  type="url"
                  inputMode="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  onBlur={() => setTouched((t) => ({ ...t, url: true }))}
                  placeholder="https://"
                  disabled={busy}
                  className="rs-input"
                  aria-invalid={!!urlError}
                  autoComplete="off"
                />
                {urlError
                  ? <p className="rs-field-error">{urlError}</p>
                  : <p className="rs-hint">Optional. Use a full web address.</p>}
              </div>

              <div className="rs-field">
                <label htmlFor="rs-desc" className="rs-label">
                  <span>Description</span>
                  <span className={`rs-count ${descCount > DESCRIPTION_LIMIT ? 'is-over' : ''}`}>
                    {descCount} / {DESCRIPTION_LIMIT}
                  </span>
                </label>
                <textarea
                  id="rs-desc"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What is this resource about?"
                  disabled={busy}
                  className="rs-textarea"
                />
              </div>

              {formError && <p className="rs-banner" role="alert" style={{ margin: 0 }}>{formError}</p>}
            </div>

            <div className="rs-sheet-foot">
              <button type="button" onClick={requestClose} disabled={busy}>Cancel</button>
              <button type="submit" className="primary" disabled={busy} style={{ minWidth: 120 }}>
                {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add resource'}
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

      <header className="rs-header">
        <div>
          <h1 className="rs-title">Resources</h1>
          <p className="rs-sub">
            {firstLoad
              ? <span className="rs-skel" style={{ display: 'inline-block', width: 180, height: 12, verticalAlign: 'middle' }} />
              : `${resources.length} ${resources.length === 1 ? 'resource' : 'resources'} shared with your school`}
          </p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={openNew}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 999 }}
        >
          <Plus size={16} /> Add resource
        </button>
      </header>

      {error && <p className="rs-banner" role="alert">{error}</p>}
      {pageError && <p className="rs-banner" role="alert">{pageError}</p>}

      {firstLoad && <GridSkeleton />}

      {!firstLoad && !loading && resources.length === 0 && (
        <section className="ui-card rs-empty">
          <FolderOpen size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="rs-muted">No resources yet. Add the first one with the button above.</p>
        </section>
      )}

      {resources.length > 0 && (
        <>
          {subjectsInUse.length > 1 && (
            <div className="rs-filter">
              <label htmlFor="rs-filter-subject" className="rs-hint" style={{ margin: 0 }}>Show subject</label>
              <select
                id="rs-filter-subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="rs-select"
              >
                <option value="">All subjects</option>
                {subjectsInUse.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </div>
          )}

          {visible.length === 0 ? (
            <section className="ui-card rs-empty">
              <p className="rs-muted">No resources for this subject yet.</p>
            </section>
          ) : (
            <div className="rs-grid">
              {visible.map((r) => (
                <article key={r.id} className="ui-card rs-card">
                  <div className="rs-card-head">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h3 className="rs-card-title">{r.title}</h3>
                      {r.subjects?.name && (
                        <span className="badge badge-primary" style={{ marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <BookOpen size={11} /> {r.subjects.name}
                        </span>
                      )}
                    </div>
                    <div className="rs-actions">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        disabled={busy}
                        aria-label={`Edit ${r.title}`}
                        title="Edit"
                        style={{ padding: '6px 8px' }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => setConfirmDelete({ id: r.id, title: r.title })}
                        disabled={busy}
                        aria-label={`Delete ${r.title}`}
                        title="Delete"
                        style={{ padding: '6px 8px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {r.description && <p className="rs-desc">{r.description}</p>}

                  {r.url ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rs-link"
                    >
                      <ExternalLink size={14} /> Open link
                    </a>
                  ) : (
                    <span className="rs-nolink">No link attached</span>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {formModal}

      {createPortal(
        <ConfirmModal
          open={!!confirmDelete}
          title="Delete resource?"
          message={`"${confirmDelete?.title ?? ''}" will be removed. Students and teachers will no longer see it. This cannot be undone.`}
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