import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { School, IdCard, KeyRound, Eye, EyeOff, ArrowLeft, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { portalEmailFor, isStudentUser } from '../lib/studentAccounts'
import StudentFooter from '../components/StudentFooter'

const css = `
  .sl-page {
    min-height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 28px 16px 0; background: var(--bg); position: relative; overflow: hidden;
  }
  .sl-blob { position: absolute; border-radius: 50%; filter: blur(90px); opacity: 0.32; pointer-events: none; }
  .sl-blob-1 { width: 380px; height: 380px; background: var(--primary); top: -150px; left: -130px; }
  .sl-blob-2 { width: 320px; height: 320px; background: var(--lime); bottom: -150px; right: -110px; }

  .sl-card {
    position: relative; z-index: 1; width: 100%; max-width: 420px;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius-lg); padding: 34px 32px;
    box-shadow: var(--shadow-lg);
    animation: sl-rise 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  @keyframes sl-rise {
    from { opacity: 0; transform: translateY(16px) scale(0.98); }
    to   { opacity: 1; transform: none; }
  }

  .sl-brand { display: flex; flex-direction: column; align-items: center; text-align: center; margin-bottom: 22px; }
  .sl-brand-tile {
    width: 72px; height: 72px; border-radius: 18px; background: #14230a;
    display: flex; align-items: center; justify-content: center; margin-bottom: 12px;
    box-shadow: 0 12px 28px rgba(132, 204, 22, 0.28);
  }
  .sl-brand-img { width: 52px; height: 52px; object-fit: contain; display: block; }
  .sl-brand-name { font-size: 17px; font-weight: 800; color: var(--text); letter-spacing: -0.01em; }
  .sl-brand-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

  .sl-title { margin: 0 0 4px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--text); text-align: center; }
  .sl-sub { margin: 0 0 24px; font-size: 13px; color: var(--text-muted); line-height: 1.5; text-align: center; }

  .sl-form { display: flex; flex-direction: column; gap: 16px; }
  .sl-field { display: flex; flex-direction: column; gap: 6px; }
  .sl-label { font-size: 12px; font-weight: 700; letter-spacing: 0.02em; color: var(--text); }
  .sl-input-wrap { position: relative; }
  .sl-icon {
    position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
    color: var(--text-muted); pointer-events: none;
  }
  .sl-input {
    width: 100%; height: 46px; padding: 0 14px 0 40px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    font-size: 16px; box-sizing: border-box;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .sl-input.has-toggle { padding-right: 44px; }
  .sl-input::placeholder { color: var(--text-muted); opacity: 0.8; }
  .sl-input:hover { border-color: var(--text-muted); }
  .sl-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .sl-input.is-invalid { border-color: var(--danger); }
  .sl-input:disabled { opacity: 0.6; cursor: not-allowed; }

  .sl-toggle {
    position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
    width: 34px; height: 34px; padding: 0; border: none; border-radius: 8px;
    background: transparent; color: var(--text-muted); box-shadow: none;
    display: flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .sl-toggle:hover:not(:disabled) { transform: translateY(-50%); background: var(--surface); color: var(--text); }
  .sl-toggle:disabled { opacity: 0.5; cursor: not-allowed; }

  .sl-hint { font-size: 12px; color: var(--text-muted); margin: 0; }
  .sl-field-error { font-size: 12px; font-weight: 600; color: var(--danger); margin: 0; }
  .sl-caps { font-size: 12px; font-weight: 600; color: var(--warning); margin: 0; display: flex; align-items: center; gap: 6px; }

  .sl-error {
    margin: 0; padding: 11px 13px; border-radius: 10px; font-size: 13px; font-weight: 600;
    line-height: 1.5; background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); display: flex; gap: 8px; align-items: flex-start;
  }
  .sl-notice {
    margin: 0; padding: 11px 13px; border-radius: 10px; font-size: 13px; font-weight: 600;
    line-height: 1.5; background: var(--warning-soft); color: var(--warning);
    border: 1px solid rgba(245, 158, 11, 0.35);
  }

  .sl-submit {
    width: 100%; height: 48px; margin-top: 4px; border: none; border-radius: 12px;
    font-size: 15px; font-weight: 700; color: #0f172a; background: var(--primary);
    cursor: pointer; box-shadow: 0 8px 20px rgba(132, 204, 22, 0.25);
    transition: background 0.15s ease, transform 0.15s ease;
  }
  .sl-submit:hover:not(:disabled) { background: var(--primary-hover); transform: translateY(-1px); }
  .sl-submit:active:not(:disabled) { transform: translateY(0); }
  .sl-submit:disabled { opacity: 0.7; cursor: not-allowed; }

  .sl-help { margin: 18px 0 0; font-size: 12px; color: var(--text-muted); text-align: center; line-height: 1.5; }
  .sl-back {
    margin-top: 16px; display: flex; align-items: center; justify-content: center; gap: 6px;
    font-size: 13px; font-weight: 600; color: var(--text-muted); text-decoration: none;
  }
  .sl-back:hover { color: var(--text); text-decoration: none; }

  :focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

  @media (max-width: 480px) {
    .sl-card { padding: 26px 22px; }
    .sl-title { font-size: 22px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sl-card { animation: none; }
    .sl-submit { transition: none; }
  }
`

function friendlyAuthError(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'You are offline. Connect to the internet and try again.'
  }
  const msg = (err?.message || '').toLowerCase()
  if (msg.includes('email not confirmed')) {
    return 'Your account is not yet active. Ask your school administrator to check it.'
  }
  if (msg.includes('too many')) {
    return 'Too many attempts. Wait a few minutes, then try again.'
  }
  return 'We could not sign you in. Check the school name, admission number and password.'
}

export default function StudentLogin() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  const [schoolName, setSchoolName] = useState('')
  const [admission, setAdmission] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsOn, setCapsOn] = useState(false)
  const [touched, setTouched] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!loading && isStudentUser(user)) return <Navigate to="/portal" replace />

  const schoolMissing = touched.school && !schoolName.trim()
  const admissionMissing = touched.admission && !admission.trim()
  const passwordMissing = touched.password && !password

  function markTouched(field) {
    setTouched((t) => ({ ...t, [field]: true }))
  }

  function handleKey(e) {
    if (typeof e.getModifierState === 'function') setCapsOn(e.getModifierState('CapsLock'))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setTouched({ school: true, admission: true, password: true })

    const email = portalEmailFor({ schoolName, admission })
    if (!email || !password) {
      setError('Fill in all three details to sign in.')
      return
    }

    setBusy(true)
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)

    if (err) {
      setError(friendlyAuthError(err))
      return
    }
    navigate('/portal', { replace: true })
  }

  return (
    <div className="sl-page">
      <style>{css}</style>
      <div className="sl-blob sl-blob-1" aria-hidden="true" />
      <div className="sl-blob sl-blob-2" aria-hidden="true" />

      <main className="sl-card">
        <div className="sl-brand">
          <span className="sl-brand-tile" aria-hidden="true">
            <img
              className="sl-brand-img"
              src="/logo.png"
              alt=""
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
          </span>
          <div className="sl-brand-name">PDT Shule</div>
          <div className="sl-brand-sub">Student portal</div>
        </div>

        <h1 className="sl-title">Welcome back</h1>
        <p className="sl-sub">Enter the details your school gave you to see your results and attendance.</p>

        <form onSubmit={handleSubmit} noValidate className="sl-form">
          <div className="sl-field">
            <label htmlFor="sg-school" className="sl-label">School name</label>
            <div className="sl-input-wrap">
              <School size={16} className="sl-icon" aria-hidden="true" />
              <input
                id="sg-school"
                className={`sl-input ${schoolMissing ? 'is-invalid' : ''}`}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                onBlur={() => markTouched('school')}
                autoComplete="organization"
                autoCapitalize="words"
                disabled={busy}
                aria-invalid={schoolMissing}
                aria-describedby={schoolMissing ? 'sg-school-err' : undefined}
              />
            </div>
            {schoolMissing && <p id="sg-school-err" className="sl-field-error">Enter your school's name.</p>}
          </div>

          <div className="sl-field">
            <label htmlFor="sg-adm" className="sl-label">Admission number</label>
            <div className="sl-input-wrap">
              <IdCard size={16} className="sl-icon" aria-hidden="true" />
              <input
                id="sg-adm"
                className={`sl-input ${admissionMissing ? 'is-invalid' : ''}`}
                value={admission}
                onChange={(e) => setAdmission(e.target.value)}
                onBlur={() => markTouched('admission')}
                autoComplete="off"
                autoCapitalize="characters"
                disabled={busy}
                aria-invalid={admissionMissing}
                aria-describedby={admissionMissing ? 'sg-adm-err' : undefined}
              />
            </div>
            {admissionMissing && <p id="sg-adm-err" className="sl-field-error">Enter your admission number.</p>}
          </div>

          <div className="sl-field">
            <label htmlFor="sg-pass" className="sl-label">Password</label>
            <div className="sl-input-wrap">
              <KeyRound size={16} className="sl-icon" aria-hidden="true" />
              <input
                id="sg-pass"
                type={showPassword ? 'text' : 'password'}
                className={`sl-input has-toggle ${passwordMissing ? 'is-invalid' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => markTouched('password')}
                onKeyDown={handleKey}
                onKeyUp={handleKey}
                autoComplete="current-password"
                disabled={busy}
                aria-invalid={passwordMissing}
                aria-describedby={passwordMissing ? 'sg-pass-err' : undefined}
              />
              <button
                type="button"
                className="sl-toggle"
                onClick={() => setShowPassword((v) => !v)}
                disabled={busy}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
            {passwordMissing && <p id="sg-pass-err" className="sl-field-error">Enter your password.</p>}
            {capsOn && (
              <p className="sl-caps" role="status">
                <AlertTriangle size={13} aria-hidden="true" /> Caps Lock is on
              </p>
            )}
          </div>

          {!navigator.onLine && (
            <p className="sl-notice" role="status">
              You are offline. Connect to the internet to sign in.
            </p>
          )}

          {error && (
            <p className="sl-error" role="alert">
              <AlertTriangle size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </p>
          )}

          <button type="submit" className="sl-submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="sl-help">
          Forgot your password? Ask your school administrator to issue a new one.
        </p>

        <Link to="/login" className="sl-back">
          <ArrowLeft size={14} aria-hidden="true" />
          Staff sign in
        </Link>
      </main>

      <StudentFooter />
    </div>
  )
}