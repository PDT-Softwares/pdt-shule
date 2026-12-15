import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSchool } from '../contexts/SchoolContext'
import { portalEmailFor, createStudentAccount } from '../lib/studentAccounts'
import PageFooter from '../components/PageFooter'

const MIN_PASSWORD = 6

const css = `
  .sa-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .sa-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .sa-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin: 20px 0 16px; }
  .sa-tile { padding: 14px 16px; }
  .sa-label { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); }
  .sa-value { font-size: 22px; font-weight: 800; margin-top: 2px; }
  .sa-setup { padding: 18px; margin-bottom: 16px; }
  .sa-row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
  .sa-input {
    height: 44px; padding: 0 14px; border-radius: 10px; min-width: 240px;
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    font-size: 16px; box-sizing: border-box;
  }
  .sa-hint { margin: 10px 0 0; font-size: 12px; color: var(--text-muted); line-height: 1.5; }
  .sa-banner { margin: 0 0 16px; padding: 12px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; word-break: break-word; }
  .sa-banner.is-error { background: var(--danger-soft); color: var(--danger); }
  .sa-banner.is-success { background: var(--success-soft); color: var(--success); }
  .sa-banner.is-info { background: var(--surface-2); color: var(--text); }
  .sa-skel {
    position: relative; overflow: hidden; background: var(--surface-2);
    border-radius: 6px; height: 14px; margin: 10px 0;
  }
  .sa-skel::after {
    content: ""; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.07) 50%, transparent 100%);
    animation: sa-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes sa-shimmer { 100% { transform: translateX(100%); } }
  @media (max-width: 640px) {
    .sa-title { font-size: 22px; }
    .sa-input { min-width: 0; width: 100%; }
  }
  @media (prefers-reduced-motion: reduce) { .sa-skel::after { animation: none; } }
`

function Skel() {
  return <div className="sa-skel" />
}

export default function StudentLogins() {
  const { currentSchool, currentRole } = useSchool()
  const schoolId = currentSchool?.school?.id
  const schoolName = currentSchool?.school?.name ?? ''
  const isAdmin = currentRole === 'admin'

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [startPassword, setStartPassword] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [progress, setProgress] = useState('')
  const [notice, setNotice] = useState(null)

  const load = useCallback(async () => {
    if (!schoolId) return
    setLoading(true)
    setLoadError('')
    const { data, error } = await supabase
      .from('students')
      .select('id, full_name, admission_number, status, portal_email, classes(name)')
      .eq('school_id', schoolId)
      .order('admission_number', { ascending: true })
    if (error) setLoadError(error.message)
    else setStudents(data ?? [])
    setLoading(false)
  }, [schoolId])

  useEffect(() => {
    if (isAdmin) load()
  }, [isAdmin, load])

  const pending = useMemo(
    () => students.filter((s) => s.status === 'active' && !s.portal_email),
    [students]
  )
  const activeCount = students.filter((s) => s.status === 'active').length
  const readyCount = students.filter((s) => s.portal_email).length
  const passwordOk = startPassword.trim().length >= MIN_PASSWORD
  const busy = busyId !== null
  const signInUrl = `${window.location.origin}/student`

  function emailFor(s) {
    return portalEmailFor({
      schoolName,
      admission: s.admission_number,
      className: s.classes?.name,
    })
  }

  // Creates one login and links it to the student
  async function createFor(s) {
    const email = emailFor(s)
    if (!email) throw new Error(`${s.full_name}: check the admission number and class.`)

    await createStudentAccount({
      email,
      password: startPassword.trim(),
      fullName: s.full_name,
    })

    const { error } = await supabase
      .from('students')
      .update({ portal_email: email })
      .eq('id', s.id)
      .eq('school_id', schoolId)
    if (error) throw new Error(`${s.full_name}: ${error.message}`)

    setStudents((prev) => prev.map((x) => (x.id === s.id ? { ...x, portal_email: email } : x)))
  }

  function requirePassword() {
    if (passwordOk) return true
    setNotice({ type: 'error', text: `Enter a starting password of at least ${MIN_PASSWORD} characters first.` })
    return false
  }

  async function createOne(s) {
    if (!requirePassword()) return
    setBusyId(s.id)
    setNotice(null)
    try {
      await createFor(s)
      setNotice({ type: 'success', text: `Account created for ${s.full_name}.` })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    } finally {
      setBusyId(null)
    }
  }

  async function createAll() {
    if (!requirePassword()) return
    if (pending.length === 0) {
      setNotice({ type: 'info', text: 'Every active student already has an account.' })
      return
    }

    setBusyId('all')
    setNotice(null)
    const failed = []

    for (let i = 0; i < pending.length; i++) {
      setProgress(`${i + 1} of ${pending.length}`)
      try {
        await createFor(pending[i])
      } catch (err) {
        failed.push(err.message)
      }
    }

    const created = pending.length - failed.length
    setProgress('')
    setBusyId(null)
    setNotice(
      failed.length
        ? { type: 'error', text: `${created} created. ${failed.length} could not be created: ${failed.slice(0, 3).join(' ')}` }
        : { type: 'success', text: `${created} accounts created.` }
    )
  }

  if (!isAdmin) {
    return (
      <div className="ui-card">
        <p className="muted" style={{ margin: 0 }}>Only school administrators can set up student sign-in.</p>
      </div>
    )
  }

  return (
    <div className="anim-in" style={{ paddingBottom: 40 }}>
      <style>{css}</style>

      <header>
        <h1 className="sa-title">Student sign-in</h1>
        <p className="sa-sub">
          Students sign in at <strong>{signInUrl}</strong> using the school name, their admission number, their class and the starting password below.
        </p>
      </header>

      <div className="sa-grid">
        <div className="ui-card sa-tile">
          <div className="sa-label">Active students</div>
          <div className="sa-value">{activeCount}</div>
        </div>
        <div className="ui-card sa-tile">
          <div className="sa-label">Accounts ready</div>
          <div className="sa-value" style={{ color: 'var(--success)' }}>{readyCount}</div>
        </div>
        <div className="ui-card sa-tile">
          <div className="sa-label">Not created</div>
          <div className="sa-value" style={{ color: pending.length > 0 ? 'var(--warning)' : 'var(--text)' }}>
            {pending.length}
          </div>
        </div>
      </div>

      <section className="ui-card sa-setup">
        <label htmlFor="sa-pass" style={{ fontWeight: 700, color: 'var(--text)' }}>Starting password for all students</label>
        <div className="sa-row" style={{ marginTop: 6 }}>
          <input
            id="sa-pass"
            type="text"
            className="sa-input"
            value={startPassword}
            onChange={(e) => setStartPassword(e.target.value)}
            placeholder={`At least ${MIN_PASSWORD} characters`}
            disabled={busy}
            autoComplete="off"
          />
          <button
            type="button"
            className="primary"
            onClick={createAll}
            disabled={busy || !passwordOk || pending.length === 0}
          >
            {busy && busyId === 'all' ? `Creating… ${progress}` : `Create accounts for all (${pending.length})`}
          </button>
        </div>
        <p className="sa-hint">
          Students use this password once. On their first sign-in they must choose their own password.
          Keep the tab open while accounts are being created.
        </p>
      </section>

      {loadError && <p className="sa-banner is-error" role="alert">{loadError}</p>}
      {notice && (
        <p className={`sa-banner is-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          {notice.text}
        </p>
      )}

      {loading && students.length === 0 && (
        <div className="ui-card" role="status" aria-busy="true">
          <Skel /><Skel /><Skel />
        </div>
      )}

      {!loading && students.length === 0 && !loadError && (
        <div className="ui-card">
          <p className="muted" style={{ margin: 0 }}>No students yet. Add students first.</p>
        </div>
      )}

      {students.length > 0 && (
        <>
          <div className="ui-card table-desktop" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Admission no.</th>
                  <th>Class</th>
                  <th>Account</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const ready = !!s.portal_email
                  const active = s.status === 'active'
                  return (
                    <tr key={s.id}>
                      <td><strong>{s.full_name}</strong></td>
                      <td>{s.admission_number}</td>
                      <td>{s.classes?.name ?? '—'}</td>
                      <td>
                        {ready
                          ? <span className="badge badge-success">Ready</span>
                          : active
                            ? <span className="badge badge-muted">Not created</span>
                            : <span className="badge badge-warning">Inactive</span>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {!ready && active && (
                          <button
                            type="button"
                            className="primary"
                            onClick={() => createOne(s)}
                            disabled={busy || !passwordOk}
                          >
                            {busyId === s.id ? 'Creating…' : 'Create account'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="cards-mobile">
            {students.map((s) => {
              const ready = !!s.portal_email
              const active = s.status === 'active'
              return (
                <div key={s.id} className="ui-card" style={{ marginBottom: 10, padding: 16 }}>
                  <div style={{ fontWeight: 700 }}>{s.full_name}</div>
                  <div className="muted" style={{ fontSize: 12, margin: '2px 0 10px' }}>
                    {s.admission_number} · {s.classes?.name ?? '—'}
                  </div>
                  {ready
                    ? <span className="badge badge-success">Ready</span>
                    : active
                      ? (
                        <button
                          type="button"
                          className="primary"
                          onClick={() => createOne(s)}
                          disabled={busy || !passwordOk}
                          style={{ width: '100%' }}
                        >
                          {busyId === s.id ? 'Creating…' : 'Create account'}
                        </button>
                      )
                      : <span className="badge badge-warning">Inactive</span>}
                </div>
              )
            })}
          </div>
        </>
      )}

      <PageFooter />
    </div>
  )
}
