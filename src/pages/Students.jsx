import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Users, Search, X, ChevronRight } from 'lucide-react'
import { useStudents } from '../hooks/useStudents'
import { useSchool } from '../contexts/SchoolContext'
import { supabase } from '../lib/supabase'
import PageFooter from '../components/PageFooter'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY_FORM = {
  full_name: '',
  admission_number: '',
  gender: '',
  date_of_birth: '',
  class_id: '',
  stream_id: '',
  guardian_name: '',
  guardian_phone: '',
  status: 'active',
}

const inputStyle = { width: '100%', borderRadius: 10, boxSizing: 'border-box' }

const avatarStyle = {
  width: 32,
  height: 32,
  borderRadius: '50%',
  background: 'var(--surface-2)',
  color: 'var(--primary)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 12,
  fontWeight: 700,
  flexShrink: 0,
}

const pageCss = `
  .stu-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .stu-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: stu-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes stu-shimmer {
    100% { transform: translateX(100%); }
  }
  @media (prefers-reduced-motion: reduce) {
    .stu-skel::after { animation: none; }
  }
`

function getInitials(name) {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function Field({ label, children }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
      {label}
      {children}
    </label>
  )
}

function StatusBadge({ status }) {
  const active = status === 'active'
  return (
    <span className={`badge ${active ? 'badge-success' : 'badge-muted'}`} style={{ textTransform: 'capitalize' }}>
      {status ?? '—'}
    </span>
  )
}

function placementLabel(student) {
  const cls = student.classes?.name ?? '—'
  return student.streams?.name ? `${cls} · ${student.streams.name}` : cls
}

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="stu-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function TableSkeleton({ isAdmin, rows = 6 }) {
  return (
    <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }} role="status" aria-busy="true" aria-label="Loading students">
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Admission no.</th>
            <th>Class</th>
            <th>Status</th>
            <th style={{ width: isAdmin ? 130 : 60 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Skel w={32} h={32} r={999} />
                  <Skel w={140} h={14} />
                </div>
              </td>
              <td><Skel w={90} h={12} /></td>
              <td><Skel w={80} h={12} /></td>
              <td><Skel w={60} h={18} r={999} /></td>
              <td><Skel w={isAdmin ? 90 : 28} h={26} r={6} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CardsSkeleton({ isAdmin, count = 4 }) {
  return (
    <div className="cards-mobile" role="status" aria-busy="true" aria-label="Loading students">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Skel w={32} h={32} r={999} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Skel w="55%" h={14} />
              <Skel w="75%" h={11} />
            </div>
            <Skel w={56} h={18} r={999} />
          </div>
          {isAdmin && (
            <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
              <Skel w="50%" h={34} r={8} />
              <Skel w="50%" h={34} r={8} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default function Students() {
  const { students, loading, error, addStudent, updateStudent, deleteStudent } = useStudents()
  const { currentSchool, currentRole } = useSchool()
  const schoolId = currentSchool?.school?.id
  const isAdmin = currentRole === 'admin'

  const [classes, setClasses] = useState([])
  const [streams, setStreams] = useState([])
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [streamFilter, setStreamFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  // Classes and streams for the filters and the form
  useEffect(() => {
    if (!schoolId) return
    let cancelled = false

    async function loadOptions() {
      const [classRes, streamRes] = await Promise.all([
        supabase.from('classes').select('id, name').eq('school_id', schoolId).order('name', { ascending: true }),
        supabase.from('streams').select('id, name, class_id').eq('school_id', schoolId).order('name', { ascending: true }),
      ])
      if (cancelled) return
      if (classRes.error) console.error('Classes load error:', classRes.error)
      if (streamRes.error) console.error('Streams load error:', streamRes.error)
      setClasses(classRes.data ?? [])
      setStreams(streamRes.data ?? [])
    }

    loadOptions()
    return () => {
      cancelled = true
    }
  }, [schoolId])

  // Streams belonging to the class chosen in the form
  const formStreams = useMemo(
    () => streams.filter((s) => s.class_id === form.class_id),
    [streams, form.class_id]
  )

  // Streams belonging to the class chosen in the filter
  const filterStreams = useMemo(
    () => (classFilter ? streams.filter((s) => s.class_id === classFilter) : []),
    [streams, classFilter]
  )

  const visibleStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    return students.filter((s) => {
      if (classFilter && s.class_id !== classFilter) return false
      if (streamFilter && s.stream_id !== streamFilter) return false
      if (!q) return true
      return (
        (s.full_name ?? '').toLowerCase().includes(q) ||
        (s.admission_number ?? '').toLowerCase().includes(q)
      )
    })
  }, [students, search, classFilter, streamFilter])

  function openAdd() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setShowForm(true)
  }

  function openEdit(s) {
    setEditingId(s.id)
    setForm({
      full_name: s.full_name ?? '',
      admission_number: s.admission_number ?? '',
      gender: s.gender ?? '',
      date_of_birth: s.date_of_birth ?? '',
      class_id: s.class_id ?? '',
      stream_id: s.stream_id ?? '',
      guardian_name: s.guardian_name ?? '',
      guardian_phone: s.guardian_phone ?? '',
      status: s.status ?? 'active',
    })
    setFormError('')
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
  }

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  // Changing the class clears the stream, since streams belong to one class
  function handleClassChange(classId) {
    setForm((f) => ({ ...f, class_id: classId, stream_id: '' }))
  }

  function handleClassFilterChange(classId) {
    setClassFilter(classId)
    setStreamFilter('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!isAdmin) return
    if (!form.full_name.trim() || !form.admission_number.trim()) {
      setFormError('Full name and admission number are required.')
      return
    }

    // Empty text becomes null so the database stores a real empty value
    const payload = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? (v.trim() || null) : v])
    )

    setBusy(true)
    setFormError('')
    try {
      if (editingId) await updateStudent(editingId, payload)
      else await addStudent(payload)
      closeForm()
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
      await deleteStudent(confirmDelete.id)
      setConfirmDelete(null)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const showListSkeleton = loading && students.length === 0 && !!schoolId

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{pageCss}</style>

      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>Students</h1>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {showListSkeleton ? (
              <Skel w={100} h={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} />
            ) : (
              `${students.length} enrolled`
            )}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="primary"
            onClick={openAdd}
            style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 999 }}
          >
            <Plus size={16} /> Add student
          </button>
        )}
      </header>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 0 }}>
          <Search
            size={16}
            className="muted"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or admission number"
            style={{ ...inputStyle, borderRadius: 999, paddingLeft: 36 }}
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => handleClassFilterChange(e.target.value)}
          style={{ flex: '0 1 200px', borderRadius: 999 }}
        >
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {classFilter && filterStreams.length > 0 && (
          <select
            value={streamFilter}
            onChange={(e) => setStreamFilter(e.target.value)}
            style={{ flex: '0 1 200px', borderRadius: 999 }}
          >
            <option value="">All streams</option>
            {filterStreams.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Add / edit form */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="ui-card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              {editingId ? 'Edit student' : 'New student'}
            </h2>
            <button type="button" onClick={closeForm} disabled={busy} aria-label="Close form" style={{ padding: '6px 8px' }}>
              <X size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <Field label="Full name *">
              <input required value={form.full_name} onChange={(e) => setField('full_name', e.target.value)} style={inputStyle} />
            </Field>

            <Field label="Admission number *">
              <input required value={form.admission_number} onChange={(e) => setField('admission_number', e.target.value)} style={inputStyle} />
            </Field>

            <Field label="Class">
              <select value={form.class_id} onChange={(e) => handleClassChange(e.target.value)} style={inputStyle}>
                <option value="">— not assigned —</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Stream">
              <select
                value={form.stream_id}
                onChange={(e) => setField('stream_id', e.target.value)}
                disabled={!form.class_id || formStreams.length === 0}
                style={{ ...inputStyle, opacity: !form.class_id || formStreams.length === 0 ? 0.6 : 1 }}
              >
                <option value="">
                  {!form.class_id
                    ? 'Select a class first'
                    : formStreams.length === 0
                      ? 'No streams for this class'
                      : '— not assigned —'}
                </option>
                {formStreams.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Gender">
              <select value={form.gender} onChange={(e) => setField('gender', e.target.value)} style={inputStyle}>
                <option value="">— not set —</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </Field>

            <Field label="Date of birth">
              <input type="date" value={form.date_of_birth} onChange={(e) => setField('date_of_birth', e.target.value)} style={inputStyle} />
            </Field>

            <Field label="Status">
              <select value={form.status} onChange={(e) => setField('status', e.target.value)} style={inputStyle}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>

            <Field label="Guardian name">
              <input value={form.guardian_name} onChange={(e) => setField('guardian_name', e.target.value)} style={inputStyle} />
            </Field>

            <Field label="Guardian phone">
              <input type="tel" inputMode="tel" value={form.guardian_phone} onChange={(e) => setField('guardian_phone', e.target.value)} style={inputStyle} />
            </Field>
          </div>

          {formError && <p className="error-text" style={{ margin: '12px 0 0' }}>{formError}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <button type="button" onClick={closeForm} disabled={busy}>Cancel</button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add student'}
            </button>
          </div>
        </form>
      )}

      {error && <p className="error-text">{error}</p>}
      {!showForm && formError && <p className="error-text">{formError}</p>}

      {showListSkeleton && (
        <>
          <TableSkeleton isAdmin={isAdmin} />
          <CardsSkeleton isAdmin={isAdmin} />
        </>
      )}

      {!showListSkeleton && !loading && students.length === 0 && (
        <div className="ui-card" style={{ textAlign: 'center', padding: 40 }}>
          <Users size={32} className="muted" style={{ marginBottom: 8 }} />
          <p className="muted" style={{ margin: 0 }}>
            No students yet.{isAdmin ? ' Add your first student above.' : ''}
          </p>
        </div>
      )}

      {students.length > 0 && visibleStudents.length === 0 && (
        <p className="muted" style={{ fontSize: 14 }}>No students match your search or filters.</p>
      )}

      {visibleStudents.length > 0 && (
        <>
          <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Admission no.</th>
                  <th>Class · Stream</th>
                  <th>Status</th>
                  <th style={{ width: isAdmin ? 130 : 60 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link
                        to={`/app/students/${s.id}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit', textDecoration: 'none', fontWeight: 600 }}
                      >
                        <span style={avatarStyle}>{getInitials(s.full_name)}</span>
                        {s.full_name}
                      </Link>
                    </td>
                    <td>{s.admission_number ?? '—'}</td>
                    <td>{placementLabel(s)}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Link
                          to={`/app/students/${s.id}`}
                          aria-label={`View ${s.full_name}`}
                          style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 8px', color: 'inherit' }}
                        >
                          <ChevronRight size={14} />
                        </Link>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              disabled={busy}
                              aria-label={`Edit ${s.full_name}`}
                              style={{ padding: '6px 8px' }}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={() => setConfirmDelete(s)}
                              disabled={busy}
                              aria-label={`Delete ${s.full_name}`}
                              style={{ padding: '6px 8px' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cards-mobile">
            {visibleStudents.map((s) => (
              <div key={s.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={avatarStyle}>{getInitials(s.full_name)}</span>
                  <Link
                    to={`/app/students/${s.id}`}
                    style={{ flex: 1, minWidth: 0, color: 'inherit', textDecoration: 'none' }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{s.full_name}</div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {s.admission_number ?? '—'} · {placementLabel(s)}
                    </div>
                  </Link>
                  <StatusBadge status={s.status} />
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                    <button type="button" onClick={() => openEdit(s)} disabled={busy} style={{ flex: 1 }}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => setConfirmDelete(s)}
                      disabled={busy}
                      style={{ flex: 1 }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title="Delete student?"
        message={`"${confirmDelete?.full_name ?? ''}" will be removed. This cannot be undone.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <PageFooter />
    </div>
  )
}