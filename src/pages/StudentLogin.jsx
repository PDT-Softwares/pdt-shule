import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { School, IdCard, KeyRound, ArrowLeft } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { portalEmailFor, isStudentUser } from '../lib/studentAccounts'
import StudentFooter from '../components/StudentFooter'

const css = `
  .sl-page {
    min-height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 24px 16px 0; background: var(--bg); position: relative; overflow: hidden;
  }
  .sl-blob {
    position: absolute; border-radius: 50%; filter: blur(80px);
    opacity: 0.35; pointer-events: none;
  }
  .sl-blob-1 { width: 380px; height: 380px; background: var(--primary); top: -140px; left: -120px; }
  .sl-blob-2 { width: 320px; height: 320px; background: var(--lime); bottom: -140px; right: -100px; }

  .sl-card {
    position: relative; z-index: 1; width: 100%; max-width: 420px;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius-lg); padding: 32px;
    box-shadow: var(--shadow-lg);
    animation: sl-rise 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  @keyframes sl-rise {
    from { opacity: 0; transform: translateY(16px) scale(0.98); }
    to   { opacity: 1; transform: none; }
  }

  .sl-brand { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
  .sl-brand-mark {
    width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    color: #0f172a; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 20px rgba(132, 204, 22, 0.3);
  }
  .sl-brand-name { font-size: 15px; font-weight: 800; color: var(--text); line-height: 1.2; }
  .sl-brand-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

  .sl-title { margin: 0 0 4px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--text); }
  .sl-sub { margin: 0 0 22px; font-size: 13px; color: var(--text-muted); line-height: 1.5; }

  .sl-form { display: flex; flex-direction: column; gap: 14px; }
  .sl-field { display: flex; flex-direction: column; gap: 6px; }
  .sl-label { font-size: 12px; font-weight: 700; letter-spacing: 0.02em; color: var(--text); }
  .sl-input-wrap { position: relative; }
  .sl-input-wrap > svg {
    position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
    color: var(--text-muted); pointer-events: none;
  }
  .sl-input {
    width: 100%; height: 46px; padding: 0 14px 0 40px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    font-size: 16px; box-sizing: border-box;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .sl-input::placeholder { color: var(--text-muted); opacity: 0.8; }
  .sl-input:hover { border-color: var(--text-muted); }
  .sl-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .sl-input:disabled { opacity: 0.6; cursor: not-allowed; }

  .sl-error {
    margin: 0; padding: 11px 13px; border-radius: 10px; font-size: 13px; font-weight: 600;
    line-height: 1.5; background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3);
  }

  .sl-submit {
    width: 100%; height: 46px; margin-top: 4px; border: none; border-radius: 10px;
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
    .sl-card { padding: 24px; }
    .sl-title { font-size: 22px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sl-card { animation: none; }
  }
`

export default function StudentLogin() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  const [schoolName, setSchoolName] = useState('')
  const [admission, setAdmission] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!loading && isStudentUser(user)) return <Navigate to="/portal" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const email = portalEmailFor({ schoolName, admission })
    if (!email || !password) {
      setError('Fill in all three details.')
      return
    }

    setBusy(true)
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)

    if (err) {
      setError('We could not sign you in. Check the school name, admission number and password.')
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
          <span className="sl-brand-mark" aria-hidden="true">
            <School size={20} />
          </span>
          <div>
            <div className="sl-brand-name">PDT Shule</div>
            <div className="sl-brand-sub">Student portal</div>
          </div>
        </div>

        <h1 className="sl-title">Welcome back</h1>
        <p className="sl-sub">Enter the details your school gave you.</p>

        <form onSubmit={handleSubmit} noValidate className="sl-form">
          <div className="sl-field">
            <label htmlFor="sg-school" className="sl-label">School name</label>
            <div className="sl-input-wrap">
              <School size={16} aria-hidden="true" />
              <input
                id="sg-school"
                className="sl-input"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                autoComplete="organization"
                disabled={busy}
              />
            </div>
          </div>

          <div className="sl-field">
            <label htmlFor="sg-adm" className="sl-label">Admission number</label>
            <div className="sl-input-wrap">
              <IdCard size={16} aria-hidden="true" />
              <input
                id="sg-adm"
                className="sl-input"
                value={admission}
                onChange={(e) => setAdmission(e.target.value)}
                autoComplete="off"
                disabled={busy}
              />
            </div>
          </div>

          <div className="sl-field">
            <label htmlFor="sg-pass" className="sl-label">Password</label>
            <div className="sl-input-wrap">
              <KeyRound size={16} aria-hidden="true" />
              <input
                id="sg-pass"
                type="password"
                className="sl-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={busy}
              />
            </div>
          </div>

          {error && <p className="sl-error" role="alert">{error}</p>}

          <button type="submit" className="sl-submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="sl-help">Forgot your password? Ask your school administrator.</p>

        <Link to="/login" className="sl-back">
          <ArrowLeft size={14} aria-hidden="true" />
          Staff sign in
        </Link>
      </main>

      <StudentFooter />
    </div>
  )
}