import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const pageCss = `
  .ls-shell {
    min-height: 100vh;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    background: var(--bg);
  }

  /* ---------- Left brand panel ---------- */
  .ls-brand {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 48px 56px;
    color: #f7fee7;
    background: linear-gradient(160deg, #1a2e0b 0%, #2f5012 55%, #4d7c0f 100%);
  }
  .ls-brand .login-blob { opacity: 0.3; }
  .ls-brand-top {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .ls-brand-name { font-size: 16px; font-weight: 700; color: #ffffff; line-height: 1.2; }
  .ls-brand-tag { font-size: 12px; color: #d9f99d; margin-top: 2px; }

  .ls-illustration {
    position: relative;
    z-index: 1;
    height: 300px;
    margin: 40px 0;
    perspective: 900px;
  }
  .ls-float {
    position: absolute;
    background: rgba(255, 255, 255, 0.96);
    color: #14230a;
    border-radius: 16px;
    padding: 14px 16px;
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.25);
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 13px;
    font-weight: 700;
    transform-style: preserve-3d;
    backface-visibility: hidden;
    animation: lsSway 8s ease-in-out infinite;
  }
  .ls-float-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ecfccb;
    color: #4d7c0f;
    flex-shrink: 0;
  }
  .ls-float-sub { font-size: 11px; font-weight: 500; color: #5b6b4a; }
  .ls-float-1 { top: 10px; left: 0; animation-duration: 8s; }
  .ls-float-2 { top: 120px; right: 0; animation-duration: 9.5s; animation-delay: -2s; }
  .ls-float-3 { bottom: 0; left: 40px; animation-duration: 7s; animation-delay: -4s; }

  /* 3D sway: each card turns side to side and tilts, then returns */
  @keyframes lsSway {
    0%, 100% { transform: rotateX(8deg) rotateY(-14deg) rotateZ(-2deg) translateY(0); }
    25%      { transform: rotateX(-4deg) rotateY(0deg) rotateZ(1deg) translateY(-8px); }
    50%      { transform: rotateX(6deg) rotateY(14deg) rotateZ(2deg) translateY(0); }
    75%      { transform: rotateX(-6deg) rotateY(0deg) rotateZ(-1deg) translateY(-6px); }
  }

  .ls-headline {
    position: relative;
    z-index: 1;
    font-size: 34px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.02em;
    margin: 0 0 12px;
    color: #ffffff;
  }
  .ls-headline-sub {
    position: relative;
    z-index: 1;
    font-size: 15px;
    line-height: 1.6;
    color: #d9f99d;
    margin: 0;
    max-width: 440px;
  }
  .ls-brand-foot {
    position: relative;
    z-index: 1;
    font-size: 12px;
    color: #bef264;
    opacity: 0.8;
    margin-top: 40px;
  }

  /* ---------- Right form panel ---------- */
  .ls-form-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48px 24px;
    background: var(--surface);
  }
  .ls-form {
    width: 100%;
    max-width: 380px;
    animation: cardRise 0.6s cubic-bezier(0.16, 1, 0.3, 1);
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
    border-radius: 10px;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 16px rgba(132, 204, 22, 0.3);
  }
  .ls-logo-name { font-size: 15px; font-weight: 700; color: var(--text); }

  .ls-title {
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text);
    margin: 0 0 8px;
  }
  .ls-sub {
    font-size: 14px;
    color: var(--text-muted);
    margin: 0 0 24px;
    line-height: 1.5;
  }

  .ls-google {
    width: 100%;
    height: 46px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease;
  }
  .ls-google:hover:not(:disabled) {
    background: var(--surface-2);
    border-color: var(--text-muted);
    transform: none;
  }
  .ls-google:disabled { opacity: 0.6; cursor: not-allowed; }

  .ls-divider {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 22px 0;
    font-size: 12px;
    color: var(--text-muted);
  }
  .ls-divider::before,
  .ls-divider::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--border);
  }

  .ls-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 8px;
  }
  .ls-field { position: relative; margin-bottom: 18px; }
  .ls-icon {
    position: absolute;
    left: 14px;
    top: 36px;
    display: flex;
    align-items: center;
    color: var(--text-muted);
    pointer-events: none;
  }
  .ls-input {
    width: 100%;
    height: 48px;
    padding: 0 14px 0 44px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 14px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  }
  .ls-input::placeholder { color: var(--text-muted); opacity: 0.8; }
  .ls-input:hover { border-color: var(--text-muted); }
  .ls-input:focus {
    outline: none;
    background: var(--surface);
    border-color: var(--primary);
    box-shadow: 0 0 0 4px var(--primary-soft);
  }
  .ls-input-password { padding-right: 70px; }
  .ls-toggle {
    position: absolute;
    right: 6px;
    top: 36px;
    height: 36px;
    padding: 0 12px;
    background: none;
    border: none;
    box-shadow: none;
    color: var(--text-muted);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .ls-toggle:hover:not(:disabled) { background: none; transform: none; color: var(--text); }

  .ls-error {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: var(--danger-soft);
    color: var(--danger);
    border-radius: 10px;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.5;
    margin-bottom: 16px;
  }

  .ls-submit {
    width: 100%;
    height: 48px;
    margin-top: 4px;
    border: none;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
    color: #0f172a;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    box-shadow: 0 10px 24px rgba(132, 204, 22, 0.3);
    transition: transform 0.15s ease, box-shadow 0.2s ease, opacity 0.2s ease;
    cursor: pointer;
  }
  .ls-submit:hover:not(:disabled) {
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    transform: translateY(-1px);
    box-shadow: 0 14px 30px rgba(132, 204, 22, 0.4);
  }
  .ls-submit:active:not(:disabled) { transform: translateY(0); }
  .ls-submit:disabled { opacity: 0.7; cursor: not-allowed; box-shadow: none; }

  .ls-alt {
    margin-top: 24px;
    text-align: center;
    font-size: 13px;
    color: var(--text-muted);
  }
  .ls-link { color: var(--text); font-weight: 700; }
  .ls-link:hover { color: var(--primary-hover); }
  .ls-foot {
    margin-top: 36px;
    text-align: center;
    font-size: 12px;
    color: var(--text-muted);
  }

  /* ---------- Mobile: brand panel becomes a slim header ---------- */
  @media (max-width: 860px) {
    .ls-shell { grid-template-columns: 1fr; }
    .ls-brand { padding: 24px; }
    .ls-illustration,
    .ls-headline,
    .ls-headline-sub,
    .ls-brand-foot { display: none; }
    .ls-form-panel { padding: 32px 20px 48px; align-items: flex-start; }
  }

  /* Respect users who prefer less motion */
  @media (prefers-reduced-motion: reduce) {
    .ls-float { animation: none; }
  }
`

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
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

  async function handleGoogle() {
    setError('')
    setGoogleBusy(true)

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })

    if (oauthError) {
      setError(oauthError.message)
      setGoogleBusy(false)
    }
  }

  return (
    <div className="ls-shell">
      <style>{pageCss}</style>

      <aside className="ls-brand">
        <div className="login-blob login-blob-1" />
        <div className="login-blob login-blob-2" />

        <div className="ls-brand-top">
          <div className="ls-logo-mark">
            <img src="/logo.png" alt="" style={{ width: 22, height: 22, objectFit: 'contain' }} />
          </div>
          <div>
            <div className="ls-brand-name">PDT Shule</div>
            <div className="ls-brand-tag">School Management Platform</div>
          </div>
        </div>

        <div className="ls-illustration" aria-hidden="true">
          <div className="ls-float ls-float-1">
            <span className="ls-float-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="8" r="4" />
                <path d="M2 21v-1a6 6 0 0 1 12 0v1M16 3.1a4 4 0 0 1 0 7.8M22 21v-1a6 6 0 0 0-4-5.7" />
              </svg>
            </span>
            <div>
              Students
              <div className="ls-float-sub">Records and profiles</div>
            </div>
          </div>
          <div className="ls-float ls-float-2">
            <span className="ls-float-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </span>
            <div>
              Timetable
              <div className="ls-float-sub">Classes and periods</div>
            </div>
          </div>
          <div className="ls-float ls-float-3">
            <span className="ls-float-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </span>
            <div>
              Report cards
              <div className="ls-float-sub">Ready to review and print</div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="ls-headline">Run your school with clarity.</h2>
          <p className="ls-headline-sub">
            Students, classes, attendance, marks and report cards, all in one secure workspace.
          </p>
          <div className="ls-brand-foot">Secure sign-in for school staff and administrators</div>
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

          <h1 className="ls-title">Welcome back</h1>
          <p className="ls-sub">Sign in to open your school dashboard.</p>

          <button
            type="button"
            className="ls-google"
            onClick={handleGoogle}
            disabled={googleBusy || busy}
          >
            <GoogleIcon />
            {googleBusy ? 'Redirecting…' : 'Sign in with Google'}
          </button>

          <div className="ls-divider">or sign in with email</div>

          <form onSubmit={handleSubmit}>
            <div className="ls-field">
              <label className="ls-label" htmlFor="login-email">Email address</label>
              <span className="ls-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              <input
                id="login-email"
                className="ls-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@school.ac.ke"
                autoComplete="email"
              />
            </div>

            <div className="ls-field">
              <label className="ls-label" htmlFor="login-password">Password</label>
              <span className="ls-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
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
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={busy || googleBusy} className="ls-submit">
              {busy ? 'Signing in…' : 'Log in'}
            </button>
          </form>

          <p className="ls-alt">
            New to PDT Shule?{' '}
            <Link to="/signup" className="ls-link">Create an account</Link>
          </p>

          <p className="ls-foot">
            © {new Date().getFullYear()} PDT Softwares. All rights reserved.
          </p>
        </div>
      </section>
    </div>
  )
}