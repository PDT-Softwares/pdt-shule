import { useEffect, useMemo, useRef, useState } from 'react'
import { UserPlus, X, Trash2, Plus, Check, Pencil, UserCog } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSchool } from '../contexts/SchoolContext'
import { useClasses } from '../hooks/useClasses'
import { useSubjects } from '../hooks/useSubjects'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const inputStyle = { width: '100%', borderRadius: 10, boxSizing: 'border-box', fontSize: 16 }

const pageCss = `
  .tch-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  .tch-title {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .tch-sub {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--text-muted);
  }
  .tch-success {
    margin: 0 0 16px;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--success-soft);
    border: 1px solid rgba(34, 197, 94, 0.3);
    color: var(--success);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.5;
    word-break: break-word;
  }
  .tch-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--surface-2);
    color: var(--primary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    flex-shrink: 0;
  }
  .tch-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tch-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .tch-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: tch-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes tch-shimmer {
    100% { transform: translateX(100%); }
  }

  .tch-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(2, 6, 23, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 100;
  }
  .tch-sheet {
    width: 100%;
    max-width: 580px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }
  .tch-sheet-head {
    flex-shrink: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 18px 24px;
    border-bottom: 1px solid var(--border);
  }
  .tch-sheet-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 20px 24px;
  }
  .tch-sheet-foot {
    flex-shrink: 0;
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    padding: 14px 24px;
    border-top: 1px solid var(--border);
  }
  .tch-block {
    padding: 14px;
    background: var(--surface-2);
    border-radius: 12px;
    margin-bottom: 16px;
  }
  .tch-block-soft {
    padding: 14px;
    background: var(--primary-soft);
    border-radius: 12px;
    margin-bottom: 16px;
  }
  .tch-grid2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .tch-assign {
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px;
    margin-top: 10px;
    background: var(--surface);
  }
  .tch-assign.is-confirmed {
    border-color: var(--success);
    background: var(--success-soft);
  }

  @media (max-width: 640px) {
    .tch-backdrop {
      align-items: flex-end;
      padding: 0;
    }
    .tch-sheet {
      max-width: 100%;
      max-height: 92vh;
      border-radius: 16px 16px 0 0;
      border-bottom: none;
    }
    .tch-sheet-head,
    .tch-sheet-foot {
      padding-left: 16px;
      padding-right: 16px;
    }
    .tch-sheet-body {
      padding: 16px;
    }
    .tch-grid2 {
      grid-template-columns: 1fr;
    }
    .tch-sheet-foot button {
      flex: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tch-skel::after { animation: none; }
  }
`

function Field({ label, children }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
      {label}
      {children}
    </label>
  )
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="tch-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function TableSkeleton({ isAdmin, rows = 5 }) {
  return (
    <div
      className="ui-card table-desktop"
      style={{ padding: 0, overflow: 'hidden' }}
      role="status"
      aria-busy="true"
      aria-label="Loading teachers"
    >
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Class & subjects</th>
            <th style={{ width: 120 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Skel w={34} h={34} r={999} />
                  <Skel w={130} h={14} />
                </div>
              </td>
              <td><Skel w={80} h={18} r={999} /></td>
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Skel w={110} h={18} r={999} />
                  <Skel w={90} h={18} r={999} />
                </div>
              </td>
              <td><Skel w={isAdmin ? 70 : 28} h={26} r={6} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CardsSkeleton({ count = 3 }) {
  return (
    <div className="cards-mobile" role="status" aria-busy="true" aria-label="Loading teachers">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Skel w={34} h={34} r={999} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Skel w="50%" h={14} />
              <Skel w="30%" h={11} />
              <Skel w="70%" h={11} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function getInitial(name) {
  return (name || '?').trim()[0]?.toUpperCase() ?? '?'
}

function RoleBadge({ role }) {
  const isClass = role === 'classteacher'
  return (
    <span className={`badge badge-${isClass ? 'primary' : 'muted'}`}>
      {isClass ? 'Class Teacher' : 'Teacher'}
    </span>
  )
}

function Placements({ t, classes, streams }) {
  const classLabel = t.class_id ? classes.find((c) => c.id === t.class_id)?.name : null
  const streamLabel = t.stream_id ? streams.find((s) => s.id === t.stream_id)?.name : null

  if (!classLabel && t.assignments.length === 0) {
    return <span className="muted" style={{ fontSize: 12 }}>No assignments</span>
  }

  return (
    <div className="tch-chips">
      {classLabel && (
        <span className="badge badge-muted">
          Class: {classLabel}{streamLabel ? ` (${streamLabel})` : ''}
        </span>
      )}
      {t.assignments.map((a, idx) => (
        <span key={a.id ?? idx} className="badge badge-muted" style={{ fontSize: 11 }}>
          {a.subjects?.name} · {a.classes?.name}{a.streams?.name ? ` (${a.streams.name})` : ''}
        </span>
      ))}
    </div>
  )
}

export default function Teachers() {
  const { currentSchool, currentRole } = useSchool()
  const { classes } = useClasses()
  const { subjects } = useSubjects({ scope: 'all' })

  const [teachers, setTeachers] = useState([])
  const [streams, setStreams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const requestId = useRef(0)

  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'

  const uniqueSubjects = useMemo(() => {
    const seen = new Set()
    return subjects.filter((s) => {
      if (seen.has(s.name)) return false
      seen.add(s.name)
      return true
    })
  }, [subjects])

  async function load() {
    if (!schoolId) return
    const myRequest = ++requestId.current
    setLoading(true)
    setError('')

    const { data: members, error: err } = await supabase
      .from('school_members')
      .select('id, role, user_id, class_id, stream_id')
      .eq('school_id', schoolId)
      .in('role', ['teacher', 'classteacher'])

    if (myRequest !== requestId.current) return
    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    const userIds = (members ?? []).map((m) => m.user_id)

    let profiles = []
    let assignments = []

    if (userIds.length > 0) {
      const [profileRes, assignmentRes] = await Promise.all([
        supabase.from('profiles').select('id, full_name').in('id', userIds),
        supabase
          .from('teacher_subject_assignments')
          .select('*, classes(name), streams(name), subjects(name)')
          .eq('school_id', schoolId)
          .in('teacher_id', userIds),
      ])
      profiles = profileRes.data ?? []
      assignments = assignmentRes.data ?? []
    }

    if (myRequest !== requestId.current) return

    const merged = (members ?? []).map((m) => ({
      ...m,
      profile: profiles.find((p) => p.id === m.user_id) || { full_name: 'Unknown' },
      assignments: assignments.filter((a) => a.teacher_id === m.user_id),
    }))

    setTeachers(merged)
    setLoading(false)
  }

  useEffect(() => {
    load()
    async function loadStreams() {
      if (!schoolId) return
      const { data } = await supabase.from('streams').select('*').eq('school_id', schoolId)
      setStreams(data ?? [])
    }
    loadStreams()
  }, [schoolId])

  function openCreate() {
    setForm({ email: '', password: '', full_name: '', role: 'teacher', class_id: '', stream_id: '', assignments: [] })
    setEditingId(null)
    setFormError('')
    setSuccessMsg('')
  }

  function openEdit(t) {
    const mappedAssignments = t.assignments.map((a) => ({
      class_id: a.class_id,
      stream_id: a.stream_id || '',
      subject_id: a.subject_id,
      confirmed: true,
    }))
    setForm({
      email: '',
      password: '',
      full_name: t.profile?.full_name || '',
      role: t.role,
      class_id: t.class_id || '',
      stream_id: t.stream_id || '',
      assignments: mappedAssignments,
    })
    setEditingId(t.user_id)
    setFormError('')
    setSuccessMsg('')
  }

  function closeForm() {
    setForm(null)
    setEditingId(null)
    setFormError('')
  }

  function addAssignment() {
    setForm({
      ...form,
      assignments: [...(form.assignments || []), { class_id: '', stream_id: '', subject_id: '', confirmed: false }],
    })
  }

  function removeAssignment(index) {
    setForm({ ...form, assignments: form.assignments.filter((_, i) => i !== index) })
  }

  function updateAssignment(index, patch) {
    setForm({
      ...form,
      assignments: form.assignments.map((a, i) => (i === index ? { ...a, ...patch } : a)),
    })
  }

  function confirmAssignment(index) {
    const a = form.assignments[index]
    if (!a.class_id || !a.subject_id) {
      setFormError('Please select both Class and Subject before confirming.')
      return
    }
    updateAssignment(index, { confirmed: true })
    setFormError('')
  }

  function unconfirmAssignment(index) {
    updateAssignment(index, { confirmed: false })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setFormError('')
    setSuccessMsg('')

    const unconfirmed = (form.assignments || []).filter((a) => (a.class_id || a.subject_id) && !a.confirmed)
    if (unconfirmed.length > 0) {
      setFormError('Please confirm all subject assignments before saving.')
      setBusy(false)
      return
    }

    const cleanAssignments = (form.assignments || [])
      .filter((a) => a.confirmed && a.class_id && a.subject_id)
      .map((a) => ({ class_id: a.class_id, stream_id: a.stream_id || null, subject_id: a.subject_id }))

    try {
      if (editingId) {
        const payload = {
          user_id: editingId,
          school_id: schoolId,
          full_name: form.full_name,
          role: form.role,
          class_id: form.role === 'classteacher' ? (form.class_id || null) : null,
          stream_id: form.role === 'classteacher' ? (form.stream_id || null) : null,
          assignments: cleanAssignments,
        }
        const { data, error: fnErr } = await supabase.functions.invoke('admin-update-teacher', { body: payload })
        if (fnErr) throw new Error(fnErr.message)
        if (data?.error) throw new Error(data.error)
        setSuccessMsg('Teacher updated successfully.')
      } else {
        const payload = {
          email: form.email,
          password: form.password,
          full_name: form.full_name,
          school_id: schoolId,
          role: form.role,
          class_id: form.role === 'classteacher' ? (form.class_id || null) : null,
          stream_id: form.role === 'classteacher' ? (form.stream_id || null) : null,
          assignments: cleanAssignments,
        }
        const { data, error: fnErr } = await supabase.functions.invoke('admin-create-teacher', { body: payload })
        if (fnErr) throw new Error(fnErr.message)
        if (data?.error) throw new Error(data.error)
        setSuccessMsg(`Teacher created. Email: ${form.email} — Password: ${form.password}`)
      }
      closeForm()
      await load()
    } catch (err) {
      setFormError(err.message)
    }
    setBusy(false)
  }

  async function handleDelete() {
    if (!confirmDelete) return
    setBusy(true)
    setError('')
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('admin-delete-teacher', {
        body: { user_id: confirmDelete.user_id, school_id: schoolId },
      })
      if (fnErr) throw new Error(fnErr.message)
      if (data?.error) throw new Error(data.error)
      setConfirmDelete(null)
      await load()
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  if (!isAdmin) {
    return (
      <div className="ui-card">
        <p className="muted" style={{ margin: 0 }}>Only admins can manage teachers.</p>
      </div>
    )
  }

  const formStreams = form?.class_id ? streams.filter((s) => s.class_id === form.class_id) : []
  const showListSkeleton = loading && teachers.length === 0 && !!schoolId

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header className="tch-header">
        <div>
          <h1 className="tch-title">Teachers</h1>
          <p className="tch-sub">
            {showListSkeleton ? (
              <Skel w={160} h={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} />
            ) : (
              `${teachers.length} ${teachers.length === 1 ? 'member' : 'members'} · Create accounts and set class and subjects`
            )}
          </p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={openCreate}
          style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 999 }}
        >
          <UserPlus size={16} /> Add teacher
        </button>
      </header>

      {successMsg && <p className="tch-success">{successMsg}</p>}
      {error && <p className="error-text">{error}</p>}

      {showListSkeleton && (
        <>
          <TableSkeleton isAdmin={isAdmin} />
          <CardsSkeleton />
        </>
      )}

      {!loading && teachers.length === 0 && (
        <div className="ui-card" style={{ textAlign: 'center', padding: 40 }}>
          <UserCog size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>No teachers yet. Add your first one above.</p>
        </div>
      )}

      {teachers.length > 0 && (
        <>
          <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Class & subjects</th>
                  <th style={{ width: 120 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="tch-avatar">{getInitial(t.profile?.full_name)}</span>
                        <span style={{ fontWeight: 600 }}>{t.profile?.full_name ?? '—'}</span>
                      </div>
                    </td>
                    <td><RoleBadge role={t.role} /></td>
                    <td><Placements t={t} classes={classes} streams={streams} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          disabled={busy}
                          aria-label={`Edit ${t.profile?.full_name ?? 'teacher'}`}
                          title="Edit"
                          style={{ padding: '6px 8px' }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => setConfirmDelete(t)}
                          disabled={busy}
                          aria-label={`Delete ${t.profile?.full_name ?? 'teacher'}`}
                          title="Delete"
                          style={{ padding: '6px 8px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cards-mobile">
            {teachers.map((t) => (
              <div key={t.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <span className="tch-avatar">{getInitial(t.profile?.full_name)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{t.profile?.full_name ?? '—'}</div>
                    <div style={{ margin: '4px 0 8px' }}>
                      <RoleBadge role={t.role} />
                    </div>
                    <Placements t={t} classes={classes} streams={streams} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                  <button type="button" onClick={() => openEdit(t)} disabled={busy} style={{ flex: 1 }}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => setConfirmDelete(t)}
                    disabled={busy}
                    style={{ flex: 1 }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {form && (
        <div className="tch-backdrop" role="dialog" aria-modal="true" aria-labelledby="tch-form-title">
          <form className="tch-sheet" onSubmit={handleSubmit}>
            <div className="tch-sheet-head">
              <h2 id="tch-form-title" style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                {editingId ? 'Edit teacher' : 'Add teacher'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                disabled={busy}
                aria-label="Close"
                style={{ padding: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="tch-sheet-body">
              <div style={{ marginBottom: 16 }}>
                <Field label="Full name *">
                  <input
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    required
                    style={inputStyle}
                  />
                </Field>
              </div>

              {!editingId && (
                <div className="tch-grid2" style={{ marginBottom: 16 }}>
                  <Field label="Email *">
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                      style={inputStyle}
                    />
                  </Field>
                  <Field label="Password *">
                    <input
                      type="text"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                      minLength={6}
                      style={inputStyle}
                    />
                  </Field>
                </div>
              )}

              <div style={{ marginBottom: 16 }}>
                <Field label="Role">
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value, class_id: '', stream_id: '' })}
                    style={inputStyle}
                  >
                    <option value="teacher">Subject teacher</option>
                    <option value="classteacher">Class teacher</option>
                  </select>
                </Field>
              </div>

              {form.role === 'classteacher' && (
                <div className="tch-block-soft">
                  <h3 style={{ margin: '0 0 10px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <UserCog size={14} /> Class teacher details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <Field label="Class *">
                      <select
                        value={form.class_id}
                        onChange={(e) => setForm({ ...form, class_id: e.target.value, stream_id: '' })}
                        required
                        style={inputStyle}
                      >
                        <option value="">— pick a class —</option>
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </Field>
                    {formStreams.length > 0 && (
                      <Field label="Stream (optional)">
                        <select
                          value={form.stream_id}
                          onChange={(e) => setForm({ ...form, stream_id: e.target.value })}
                          style={inputStyle}
                        >
                          <option value="">All streams</option>
                          {formStreams.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </Field>
                    )}
                  </div>
                </div>
              )}

              <div className="tch-block">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 14 }}>Subjects taught</h3>
                  <button
                    type="button"
                    onClick={addAssignment}
                    className="primary"
                    style={{ padding: '6px 10px', fontSize: 12, borderRadius: 999, display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Plus size={14} /> Add subject
                  </button>
                </div>

                {(form.assignments || []).length === 0 && (
                  <p className="muted" style={{ fontSize: 13, margin: 0 }}>No subjects added yet.</p>
                )}

                {(form.assignments || []).map((a, i) => {
                  const aStreams = streams.filter((s) => s.class_id === a.class_id)
                  const isConfirmed = !!a.confirmed
                  return (
                    <div key={i} className={`tch-assign ${isConfirmed ? 'is-confirmed' : ''}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <strong style={{ fontSize: 13 }}>Subject {i + 1}</strong>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {!isConfirmed && (
                            <button
                              type="button"
                              onClick={() => confirmAssignment(i)}
                              className="primary"
                              style={{ padding: '4px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, borderRadius: 999 }}
                            >
                              <Check size={12} /> Confirm
                            </button>
                          )}
                          {isConfirmed && (
                            <button
                              type="button"
                              onClick={() => unconfirmAssignment(i)}
                              style={{ padding: '4px 10px', fontSize: 12, borderRadius: 999 }}
                            >
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeAssignment(i)}
                            className="danger"
                            style={{ padding: '4px 10px', fontSize: 12, borderRadius: 999 }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="tch-grid2" style={{ marginBottom: 10 }}>
                        <Field label="Class">
                          <select
                            value={a.class_id}
                            onChange={(e) =>
                              updateAssignment(i, { class_id: e.target.value, stream_id: '', subject_id: '', confirmed: false })
                            }
                            required
                            disabled={isConfirmed}
                            style={inputStyle}
                          >
                            <option value="">— pick —</option>
                            {classes.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Stream">
                          <select
                            value={a.stream_id || ''}
                            onChange={(e) => updateAssignment(i, { stream_id: e.target.value, confirmed: false })}
                            disabled={!a.class_id || isConfirmed}
                            style={inputStyle}
                          >
                            <option value="">All</option>
                            {aStreams.map((s) => (
                              <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                          </select>
                        </Field>
                      </div>

                      <Field label="Subject">
                        <select
                          value={a.subject_id || ''}
                          onChange={(e) => updateAssignment(i, { subject_id: e.target.value, confirmed: false })}
                          required
                          disabled={isConfirmed}
                          style={inputStyle}
                        >
                          <option value="">— pick —</option>
                          {uniqueSubjects.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </Field>

                      {isConfirmed && (
                        <div
                          style={{
                            marginTop: 10,
                            padding: '4px 10px',
                            background: 'var(--surface)',
                            borderRadius: 999,
                            fontSize: 12,
                            color: 'var(--success)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Check size={12} />
                          {classes.find((c) => c.id === a.class_id)?.name} · {uniqueSubjects.find((s) => s.id === a.subject_id)?.name}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {formError && <p className="error-text" style={{ margin: 0 }}>{formError}</p>}
            </div>

            <div className="tch-sheet-foot">
              <button type="button" onClick={closeForm} disabled={busy} style={{ borderRadius: 999 }}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={busy} style={{ borderRadius: 999, minWidth: 140 }}>
                {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create teacher'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title="Delete teacher?"
        message={`Are you sure you want to delete "${confirmDelete?.profile?.full_name ?? ''}"? This will permanently remove them.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <PageFooter />
    </div>
  )
}
