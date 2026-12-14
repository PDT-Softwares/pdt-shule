import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { SCHOOL_LEVELS } from '../lib/kenyaConstants'

const pageCss = `
  .su-shell {
    min-height: 100vh;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    background: #0f141f;
  }

  /* ---------- Left brand panel ---------- */
  .su-brand {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 56px;
    color: #f8fafc;
    background: linear-gradient(170deg, #14230a 0%, #1a2e0d 100%);
    border-right: 1px solid #22331a;
  }
  .su-brand-top {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .su-brand-name {
    font-size: 16px;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.2;
  }
  .su-brand-tag {
    font-size: 12px;
    color: #a3b899;
    margin-top: 2px;
  }
  .su-logo-mark {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: #14230a;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .su-steps-preview {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 32px 0;
  }
  .su-step-item {
    display: flex;
    align-items: center;
    gap: 14px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid #2c3d22;
    border-radius: 10px;
    padding: 16px 18px;
    color: #e2e8f0;
    font-size: 14px;
    font-weight: 600;
  }
  .su-step-num {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(132, 204, 22, 0.15);
    color: #a3e635;
    font-size: 13px;
    font-weight: 700;
  }
  .su-step-sub {
    font-size: 12px;
    font-weight: 400;
    color: #8fa382;
    margin-top: 2px;
  }

  .su-headline {
    font-size: 32px;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.01em;
    margin: 0 0 14px;
    color: #ffffff;
  }
  .su-headline-sub {
    font-size: 15px;
    line-height: 1.7;
    color: #cbd5c0;
    margin: 0;
    max-width: 440px;
  }

  /* ---------- Right form panel ---------- */
  .su-form-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48px 24px;
    background: #161b26;
  }
  .su-form {
    width: 100%;
    max-width: 420px;
  }
  .su-logo-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 28px;
  }
  .su-logo-name {
    font-size: 15px;
    font-weight: 700;
    color: #f1f5f9;
  }

  /* Progress bar */
  .su-progress {
    display: flex;
    gap: 8px;
    margin-bottom: 24px;
  }
  .su-progress-seg {
    flex: 1;
    height: 4px;
    border-radius: 999px;
    background: #2d3646;
    overflow: hidden;
  }
  .su-progress-fill {
    height: 100%;
    width: 0;
    border-radius: 999px;
    background: #84cc16;
    transition: width 0.4s ease;
  }
  .su-progress-fill.is-on { width: 100%; }

  .su-step-label {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #a3e635;
    margin: 0 0 8px;
  }
  .su-title {
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: #f8fafc;
    margin: 0 0 6px;
  }
  .su-sub {
    font-size: 14px;
    color: #94a3b8;
    margin: 0 0 28px;
    line-height: 1.5;
  }

  .su-field { margin-bottom: 18px; }
  .su-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: #e2e8f0;
    margin-bottom: 8px;
  }
  .su-input {
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid #2d3646;
    background: #1e2533;
    color: #f1f5f9;
    font-size: 16px; /* 16px prevents iOS zoom on focus */
    box-sizing: border-box;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .su-input::placeholder {
    color: #64748b;
    opacity: 1;
  }
  .su-input:hover { border-color: #3b4860; }
  .su-input:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132, 204, 22, 0.2);
  }
  .su-hint {
    font-size: 12px;
    color: #64748b;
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
    min-height: 46px;
    padding: 10px 14px;
    border-radius: 8px;
    border: 1px solid #2d3646;
    background: #1e2533;
    color: #cbd5e1;
    font-size: 13px;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    box-shadow: none;
    transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
  }
  .su-level:hover:not(:disabled) {
    border-color: #3b4860;
    background: #1e2533;
    transform: none;
  }
  .su-level.is-active {
    background: rgba(132, 204, 22, 0.12);
    border-color: #84cc16;
    color: #d9f99d;
  }
  .su-check {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #3b4860;
    color: transparent;
    transition: all 0.2s ease;
  }
  .su-level.is-active .su-check {
    background: #84cc16;
    border-color: #84cc16;
    color: #0f172a;
  }

  .su-error {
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

  .su-actions {
    display: flex;
    gap: 10px;
    margin-top: 6px;
  }
  .su-back {
    height: 46px;
    flex: 1;
    border-radius: 8px;
    border: 1px solid #2d3646;
    background: #1e2533;
    color: #e2e8f0;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: none;
  }
  .su-back:hover:not(:disabled) {
    border-color: #3b4860;
    background: #232b3c;
    transform: none;
  }
  .su-submit {
    height: 46px;
    border: none;
    border-radius: 8px;
    font-size: 15px;
    font-weight: 600;
    color: #0f172a;
    background: #84cc16;
    cursor: pointer;
    transition: background 0.2s ease, opacity 0.2s ease;
  }
  .su-submit:hover:not(:disabled) {
    background: #a3e635;
    transform: none;
  }
  .su-submit:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
  .su-submit-full { width: 100%; }
  .su-submit-half { flex: 2; }

  .su-alt {
    margin-top: 24px;
    text-align: center;
    font-size: 13px;
    color: #94a3b8;
  }
  .su-link {
    color: #f1f5f9;
    font-weight: 600;
  }
  .su-link:hover { color: #a3e635; }
  .su-foot {
    margin-top: 32px;
    text-align: center;
    font-size: 12px;
    color: #64748b;
  }

  /* ---------- Mobile ---------- */
  @media (max-width: 860px) {
    .su-shell { grid-template-columns: 1fr; }
    .su-brand { padding: 24px; }
    .su-steps-preview,
    .su-headline,
    .su-headline-sub { display: none; }
    .su-form-panel {
      padding: 28px 20px 40px;
      align-items: flex-start;
    }
  }

  @media (max-width: 480px) {
    .su-levels { grid-template-columns: 1fr; }
    .su-title { font-size: 22px; }
    .su-actions { flex-direction: column-reverse; }
    .su-back { flex: none; height: 48px; }
    .su-submit-half { flex: none; height: 48px; }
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
        <div className="su-brand-top">
          <div className="su-logo-mark">
            <img src="/logo.png" alt="" style={{ width: 22, height: 22, objectFit: 'contain' }} />
          </div>
          <div>
            <div className="su-brand-name">PDT Shule</div>
            <div className="su-brand-tag">School Management Platform</div>
          </div>
        </div>

        <div>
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
            <div key="step1">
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
                    placeholder="name@school.ac.ke"
                    autoComplete="email"
                    inputMode="email"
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

                <button type="submit" className="su-submit su-submit-full">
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
            <div key="step2">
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
                    autoCapitalize="none"
                    spellCheck={false}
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
                  <button type="submit" disabled={busy} className="su-submit su-submit-half">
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