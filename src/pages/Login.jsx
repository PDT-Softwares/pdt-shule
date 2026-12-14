import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const pageCss = `
  .ls-shell {
    min-height: 100vh;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    background: #0f141f;
    font-family: inherit;
  }

  /* ---------- Left brand panel ---------- */
  .ls-brand {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 56px;
    color: #f8fafc;
    background: linear-gradient(170deg, #14230a 0%, #1a2e0d 100%);
    border-right: 1px solid #22331a;
  }
  .ls-brand-top {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .ls-brand-name {
    font-size: 16px;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.2;
  }
  .ls-brand-tag {
    font-size: 12px;
    color: #a3b899;
    margin-top: 2px;
  }
  .ls-headline {
    font-size: 32px;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.01em;
    margin: 0 0 14px;
    color: #ffffff;
  }
  .ls-headline-sub {
    font-size: 15px;
    line-height: 1.7;
    color: #cbd5c0;
    margin: 0 0 32px;
    max-width: 440px;
  }
  .ls-features {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ls-features li {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 14px;
    color: #e2e8f0;
  }
  .ls-check {
    width: 26px;
    height: 26px;
    border-radius: 6px;
    background: rgba(132, 204, 22, 0.15);
    color: #a3e635;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .ls-brand-foot {
    font-size: 12px;
    color: #8fa382;
    margin-top: 40px;
  }

  /* ---------- Right form panel ---------- */
  .ls-form-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48px 24px;
    background: #161b26;
  }
  .ls-form {
    width: 100%;
    max-width: 380px;
  }
  .ls-logo-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 32px;
  }
  .ls-logo-mark {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: #14230a;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ls-logo-name {
    font-size: 15px;
    font-weight: 700;
    color: #f1f5f9;
  }
  .ls-title {
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: #f8fafc;
    margin: 0 0 6px;
  }
  .ls-sub {
    font-size: 14px;
    color: #94a3b8;
    margin: 0 0 28px;
    line-height: 1.5;
  }

  .ls-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: #e2e8f0;
    margin-bottom: 8px;
  }
  .ls-field {
    position: relative;
    margin-bottom: 18px;
  }
  .ls-input {
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid #2d3646;
    background: #1e2533;
    color: #f1f5f9;
    font-size: 14px;
    box-sizing: border-box;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .ls-input::placeholder {
    color: #64748b;
    opacity: 1;
  }
  .ls-input:hover {
    border-color: #3b4860;
  }
  .ls-input:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132, 204, 22, 0.2);
  }
  .ls-input-password {
    padding-right: 64px;
  }
  .ls-toggle {
    position: absolute;
    right: 8px;
    top: 35px;
    height: 30px;
    padding: 0 10px;
    background: none;
    border: none;
    box-shadow: none;
    color: #94a3b8;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .ls-toggle:hover:not(:disabled) {
    background: none;
    transform: none;
    color: #f1f5f9;
  }

  .ls-error {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: rgba(239, 68, 68, 0.12);
    color: #fca5a5;
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 8px;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.5;
    margin-bottom: 16px;
  }

  .ls-submit {
    width: 100%;
    height: 46px;
    margin-top: 4px;
    border: none;
    border-radius: 8px;
    font-size: 15px;
    font-weight: 600;
    color: #0f172a;
    background: #84cc16;
    cursor: pointer;
    transition: background 0.2s ease, opacity 0.2s ease;
  }
  .ls-submit:hover:not(:disabled) {
    background: #a3e635;
    transform: none;
  }
  .ls-submit:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  .ls-help {
    margin-top: 20px;
    text-align: center;
    font-size: 12px;
    color: #64748b;
  }
  .ls-alt {
    margin-top: 24px;
    text-align: center;
    font-size: 13px;
    color: #94a3b8;
  }
  .ls-link {
    color: #f1f5f9;
    font-weight: 600;
  }
  .ls-link:hover {
    color: #a3e635;
  }
  .ls-foot {
    margin-top: 36px;
    text-align: center;
    font-size: 12px;
    color: #64748b;
  }

  /* ---------- Mobile: brand panel becomes a slim header ---------- */
  @media (max-width: 860px) {
    .ls-shell {
      grid-template-columns: 1fr;
    }
    .ls-brand {
      padding: 24px;
    }
    .ls-headline,
    .ls-headline-sub,
    .ls-features,
    .ls-brand-foot {
      display: none;
    }
    .ls-form-panel {
      padding: 32px 20px 48px;
      align-items: flex-start;
    }
  }
`

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })

    if (signInError) {
      setError(signInError.message)
      setBusy(false)
      return
    }

    setBusy(false)
    navigate('/')
  }

  return (
    <div className="ls-shell">
      <style>{pageCss}</style>

      <aside className="ls-brand">
        <div className="ls-brand-top">
          <div className="ls-logo-mark">
            <img src="/logo.png" alt="" style={{ width: 22, height: 22, objectFit: 'contain' }} />
          </div>
          <div>
            <div className="ls-brand-name">PDT Shule</div>
            <div className="ls-brand-tag">School Management Platform</div>
          </div>
        </div>

        <div>
          <h2 className="ls-headline">School administration, in one secure system.</h2>
          <p className="ls-headline-sub">
            Manage students, classes, attendance, marks and report cards from a single workspace.
          </p>

          <ul className="ls-features">
            <li>
              <span className="ls-check" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </span>
              Student records and profiles
            </li>
            <li>
              <span className="ls-check" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </span>
              Timetables and daily attendance
            </li>
            <li>
              <span className="ls-check" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </span>
              Marks and printable report cards
            </li>
          </ul>
        </div>

        <div className="ls-brand-foot">
          Access is restricted to authorised school staff and administrators.
        </div>
      </aside>

      <section className="ls-form-panel">
        <div className="ls-form">
          <div className="ls-logo-row">
            <div className="ls-logo-mark">
              <img src="/logo.png" alt="" style={{ width: 20, height: 20, objectFit: 'contain' }} />
            </div>
            <span className="ls-logo-name">PDT Shule</span>
          </div>

          <h1 className="ls-title">Sign in</h1>
          <p className="ls-sub">Enter your school account credentials to continue.</p>

          <form onSubmit={handleSubmit}>
            <div className="ls-field">
              <label className="ls-label" htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                className="ls-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                placeholder="name@school.ac.ke"
                autoComplete="email"
              />
            </div>

            <div className="ls-field">
              <label className="ls-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                className="ls-input ls-input-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="ls-toggle"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {error && (
              <div role="alert" className="ls-error">
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={busy} className="ls-submit">
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="ls-help">
            Need access? Contact your school administrator.
          </p>

          <p className="ls-alt">
            Don't have an account?{' '}
            <Link to="/signup" className="ls-link">Create one</Link>
          </p>

          <p className="ls-foot">
            © {new Date().getFullYear()} PDT Softwares. All rights reserved.
          </p>
        </div>
      </section>
    </div>
  )
}