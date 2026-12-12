import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { SCHOOL_LEVELS } from '../lib/kenyaConstants'

const pageCss = `
  .su-shell {
    min-height: 100vh;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    background: var(--bg);
  }

  /* ---------- Left brand panel ---------- */
  .su-brand {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 48px 56px;
    color: #f7fee7;
    background: linear-gradient(160deg, #1a2e0b 0%, #2f5012 55%, #4d7c0f 100%);
  }
  .su-brand .login-blob { opacity: 0.3; }
  .su-brand-top {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .su-brand-name { font-size: 16px; font-weight: 700; color: #ffffff; line-height: 1.2; }
  .su-brand-tag { font-size: 12px; color: #d9f99d; margin-top: 2px; }

  .su-steps-preview {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 40px 0;
  }
  .su-step-item {
    display: flex;
    align-items: center;
    gap: 14px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(217, 249, 157, 0.18);
    border-radius: 14px;
    padding: 16px 18px;
    color: #ecfccb;
    font-size: 14px;
    font-weight: 600;
  }
  .su-step-num {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(163, 230, 53, 0.2);
    color: #a3e635;
    font-size: 13px;
    font-weight: 800;
  }
  .su-step-sub { font-size: 12px; font-weight: 500; color: #bef264; opacity: 0.85; margin-top: 2px; }

  .su-headline {
    position: relative;
    z-index: 1;
    font-size: 34px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.02em;
    margin: 0 0 12px;
    color: #ffffff;
  }
  .su-headline-sub {
    position: relative;
    z-index: 1;
    font-size: 15px;
    line-height: 1.6;
    color: #d9f99d;
    margin: 0;
    max-width: 440px;
  }

  /* ---------- Right form panel ---------- */
  .su-form-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48px 24px;
    background: var(--surface);
    overflow-y: auto;
  }
  .su-form {
    width: 100%;
    max-width: 420px;
    animation: cardRise 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .su-logo-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 28px;
  }
  .su-logo-mark {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 16px rgba(132, 204, 22, 0.3);
  }
  .su-logo-name { font-size: 15px; font-weight: 700; color: var(--text); }

  /* Progress bar */
  .su-progress {
    display: flex;
    gap: 8px;
    margin-bottom: 24px;
  }
  .su-progress-seg {
    flex: 1;
    height: 5px;
    border-radius: 999px;
    background: var(--border);
    overflow: hidden;
  }
  .su-progress-fill {
    height: 100%;
    width: 0;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--primary) 0%, var(--lime) 100%);
    transition: width 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .su-progress-fill.is-on { width: 100%; }

  .su-step-label {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--primary-hover);
    margin: 0 0 8px;
  }
  .su-title {
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text);
    margin: 0 0 8px;
  }
  .su-sub {
    font-size: 14px;
    color: var(--text-muted);
    margin: 0 0 24px;
    line-height: 1.5;
  }

  .su-field { margin-bottom: 18px; }
  .su-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 8px;
  }
  .su-input {
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 14px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  }
  .su-input::placeholder { color: var(--text-muted); opacity: 0.8; }
  .su-input:hover { border-color: var(--text-muted); }
  .su-input:focus {
    outline: none;
    background: var(--surface);
    border-color: var(--primary);
    box-shadow: 0 0 0 4px var(--primary-soft);
  }
  .su-hint {
    font-size: 12px;
    color: var(--text-muted);
    margin-top: 6px;
  }

  /* School level chips */
  .su-levels {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .su-level {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 14px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    box-shadow: none;
    transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
  }
  .su-level:hover:not(:disabled) {
    background: var(--surface-2);
    border-color: var(--text-muted);
    transform: none;
  }
  .su-level.is-active {
    background: var(--primary-soft);
    border-color: var(--primary);
    color: var(--primary-hover);
  }
  .su-check {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border);
    color: transparent;
    transition: all 0.2s ease;
  }
  .su-level.is-active .su-check {
    background: var(--primary);
    border-color: var(--primary);
    color: #0f172a;
  }

  .su-error {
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

  .su-actions {
    display: flex;
    gap: 10px;
    margin-top: 6px;
  }
  .su-back {
    height: 48px;
    flex: 1;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: none;
  }
  .su-back:hover:not(:disabled) {
    background: var(--surface-2);
    transform: none;
  }
  .su-submit {
    height: 48px;
    flex: 2;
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
  .su-submit:hover:not(:disabled) {
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    transform: translateY(-1px);
    box-shadow: 0 14px 30px rgba(132, 204, 22, 0.4);
  }
  .su-submit:active:not(:disabled) { transform: translateY(0); }
  .su-submit:disabled { opacity: 0.7; cursor: not-allowed; box-shadow: none; }

  .su-alt {
    margin-top: 24px;
    text-align: center;
    font-size: 13px;
    color: var(--text-muted);
  }
  .su-link { color: var(--text); font-weight: 700; }
  .su-link:hover { color: var(--primary-hover); }
  .su-foot {
    margin-top: 32px;
    text-align: center;
    font-size: 12px;
    color: var(--text-muted);
  }

  /* Step transitions */
  .su-step-in {
    animation: suStepIn 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes suStepIn {
    from { opacity: 0; transform: translateX(16px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  /* ---------- Mobile: brand panel becomes a slim header ---------- */
  @media (max-width: 860px) {
    .su-shell { grid-template-columns: 1fr; }
    .su-brand { padding: 24px; }
    .su-steps-preview,
    .su-headline,
    .su-headline-sub { display: none; }
    .su-form-panel { padding: 32px 20px 48px; align-items: flex-start; }
  }

  @media (prefers-reduced-motion: reduce) {
    .su-step-in,
    .su-form { animation: none; }
  }
`

const CheckIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 6L9 17l-5-5" />
  </svg>
)

function slugify(str) {
  return str.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export default function Signup() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [schoolSlug, setSchoolSlug] = useState('')
  const [selectedLevels, setSelectedLevels] = useState(['secondary_844'])

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(1)
  const navigate = useNavigate()

  function handleSchoolNameChange(e) {
    const value = e.target.value
    setSchoolName(value)
    setSchoolSlug(slugify(value))
  }

  function toggleLevel(value) {
    if (selectedLevels.includes(value)) {
      setSelectedLevels(selectedLevels.filter(l => l !== value))
    } else {
      setSelectedLevels([...selectedLevels, value])
    }
  }

  function goNext(e) {
    e.preventDefault()
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Please fill all fields (password must be at least 6 characters).')
      return
    }
    setError('')
    setStep(2)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (selectedLevels.length === 0) {
      setError('Please select at least one school level.')
      return
    }

    setError('')
    setBusy(true)

    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })

    if (signUpError) {
      setError(signUpError.message)
      setBusy(false)
      return
    }

    if (!authData.user) {
      setError('Signup failed. Please try again.')
      setBusy(false)
      return
    }

    const { error: rpcError } = await supabase.rpc('create_school', {
      school_name: schoolName.trim(),
      school_slug: schoolSlug.trim(),
      school_levels: selectedLevels,
    })

    if (rpcError) {
      setError(rpcError.message)
      setBusy(false)
      return
    }

    setBusy(false)
    navigate('/app')
    window.location.reload()
  }

  return (
    <div className="su-shell">
      <style>{pageCss}</style>

      <aside className="su-brand">
        <div className="login-blob login-blob-1" />
        <div className="login-blob login-blob-2" />

        <div className="su-brand-top">
          <div className="su-logo-mark">
            <img src="/logo.png" alt="" style={{ width: 22, height: 22, objectFit: 'contain' }} />
          </div>
          <div>
            <div className="su-brand-name">PDT Shule</div>
            <div className="su-brand-tag">School Management Platform</div>
          </div>
        </div>

        <div className="su-steps-preview">
          <div className="su-step-item">
            <span className="su-step-num">1</span>
            <div>
              Create your account
              <div className="su-step-sub">Name, email and a password</div>
            </div>
          </div>
          <div className="su-step-item">
            <span className="su-step-num">2</span>
            <div>
              Set up your school
              <div className="su-step-sub">Name, URL and school levels</div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="su-headline">Get your school running in minutes.</h2>
          <p className="su-headline-sub">
            Standard Kenyan subjects, classes and terms are added automatically once your school is created.
          </p>
        </div>
      </aside>

      <section className="su-form-panel">
        <div className="su-form">
          <div className="su-logo-row">
            <div className="su-logo-mark">
              <img src="/logo.png" alt="" style={{ width: 20, height: 20, objectFit: 'contain' }} />
            </div>
            <span className="su-logo-name">PDT Shule</span>
          </div>

          <div className="su-progress" aria-hidden="true">
            <div className="su-progress-seg">
              <div className={`su-progress-fill${step >= 1 ? ' is-on' : ''}`} />
            </div>
            <div className="su-progress-seg">
              <div className={`su-progress-fill${step >= 2 ? ' is-on' : ''}`} />
            </div>
          </div>

          {step === 1 && (
            <div className="su-step-in" key="step1">
              <p className="su-step-label">Step 1 of 2</p>
              <h1 className="su-title">Your details</h1>
              <p className="su-sub">Create your account to get started.</p>

              <form onSubmit={goNext}>
                <div className="su-field">
                  <label className="su-label" htmlFor="su-name">Full name</label>
                  <input
                    id="su-name"
                    className="su-input"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder="Jane Doe"
                    autoComplete="name"
                  />
                </div>

                <div className="su-field">
                  <label className="su-label" htmlFor="su-email">Email address</label>
                  <input
                    id="su-email"
                    className="su-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@school.ac.ke"
                    autoComplete="email"
                  />
                </div>

                <div className="su-field">
                  <label className="su-label" htmlFor="su-password">Password</label>
                  <input
                    id="su-password"
                    className="su-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                  />
                </div>

                {error && <div role="alert" className="su-error">{error}</div>}

                <button type="submit" className="su-submit" style={{ width: '100%' }}>
                  Continue
                </button>
              </form>

              <p className="su-alt">
                Already have an account?{' '}
                <Link to="/login" className="su-link">Log in</Link>
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="su-step-in" key="step2">
              <p className="su-step-label">Step 2 of 2</p>
              <h1 className="su-title">Your school</h1>
              <p className="su-sub">Set up your school and choose its levels.</p>

              <form onSubmit={handleSubmit}>
                <div className="su-field">
                  <label className="su-label" htmlFor="su-school">School name</label>
                  <input
                    id="su-school"
                    className="su-input"
                    type="text"
                    value={schoolName}
                    onChange={handleSchoolNameChange}
                    required
                    placeholder="e.g. Nairobi Academy"
                  />
                </div>

                <div className="su-field">
                  <label className="su-label" htmlFor="su-slug">School URL slug</label>
                  <input
                    id="su-slug"
                    className="su-input"
                    type="text"
                    value={schoolSlug}
                    onChange={(e) => setSchoolSlug(e.target.value)}
                    required
                    placeholder="nairobi-academy"
                  />
                  <div className="su-hint">Used in your school's web address.</div>
                </div>

                <div className="su-field">
                  <span className="su-label">School levels</span>
                  <div className="su-levels">
                    {SCHOOL_LEVELS.map((lvl) => {
                      const active = selectedLevels.includes(lvl.value)
                      return (
                        <button
                          type="button"
                          key={lvl.value}
                          onClick={() => toggleLevel(lvl.value)}
                          aria-pressed={active}
                          className={`su-level${active ? ' is-active' : ''}`}
                        >
                          {lvl.label}
                          <span className="su-check">
                            <CheckIcon />
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {error && <div role="alert" className="su-error">{error}</div>}

                <div className="su-actions">
                  <button
                    type="button"
                    className="su-back"
                    onClick={() => { setError(''); setStep(1) }}
                    disabled={busy}
                  >
                    Back
                  </button>
                  <button type="submit" disabled={busy} className="su-submit">
                    {busy ? 'Creating…' : 'Create account'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <p className="su-foot">
            © {new Date().getFullYear()} PDT Softwares. All rights reserved.
          </p>
        </div>
      </section>
    </div>
  )
}