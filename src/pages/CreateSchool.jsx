import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { SCHOOL_TYPES } from '../lib/kenyaConstants'

const pageCss = `
  .cs-stage {
    perspective: 1400px;
    max-width: 520px;
    margin: 0 auto;
    animation: csEntry 0.9s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  /* The flipper holds two faces stacked in the same grid cell,
     so the card always takes the height of the taller face. */
  .cs-flipper {
    display: grid;
    transform-style: preserve-3d;
    transition: transform 0.9s cubic-bezier(0.34, 1.2, 0.4, 1);
  }
  .cs-flipper.is-flipped {
    transform: rotateY(180deg);
  }

  .cs-face {
    grid-area: 1 / 1;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .cs-back {
    transform: rotateY(180deg);
  }

  .cs-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 32px;
    box-shadow: var(--shadow);
  }

  .cs-title {
    font-size: 24px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text);
    margin: 0 0 8px;
  }
  .cs-sub {
    font-size: 14px;
    color: var(--text-muted);
    line-height: 1.6;
    margin: 0 0 24px;
  }

  .cs-field { margin-bottom: 18px; }
  .cs-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 8px;
  }
  .cs-input,
  .cs-select {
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
  .cs-input:hover,
  .cs-select:hover { border-color: var(--text-muted); }
  .cs-input:focus,
  .cs-select:focus {
    outline: none;
    background: var(--surface);
    border-color: var(--primary);
    box-shadow: 0 0 0 4px var(--primary-soft);
  }
  .cs-hint {
    font-size: 12px;
    color: var(--text-muted);
    margin-top: 6px;
  }

  .cs-error {
    background: var(--danger-soft);
    color: var(--danger);
    border-radius: 10px;
    padding: 12px 14px;
    font-size: 13px;
    margin-bottom: 16px;
  }

  .cs-submit {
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
  .cs-submit:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 14px 30px rgba(132, 204, 22, 0.4);
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
  }
  .cs-submit:disabled { opacity: 0.7; cursor: not-allowed; box-shadow: none; }

  /* ---------- Success face ---------- */
  .cs-success {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    justify-content: center;
    min-height: 100%;
  }
  .cs-success-ring {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, var(--primary) 0%, var(--lime) 100%);
    color: #0f172a;
    box-shadow: 0 12px 30px rgba(132, 204, 22, 0.4);
    animation: csPop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s both;
  }
  .cs-success-title {
    font-size: 22px;
    font-weight: 800;
    color: var(--text);
    margin: 20px 0 6px;
  }
  .cs-success-sub {
    font-size: 14px;
    color: var(--text-muted);
    margin: 0 0 22px;
  }
  .cs-progress {
    width: 180px;
    height: 4px;
    border-radius: 4px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .cs-progress-bar {
    height: 100%;
    width: 0;
    background: linear-gradient(90deg, var(--primary) 0%, var(--lime) 100%);
    animation: csFill 1.4s ease-out forwards;
  }

  @keyframes csEntry {
    from { opacity: 0; transform: rotateY(-70deg) translateY(16px); }
    to   { opacity: 1; transform: rotateY(0deg) translateY(0); }
  }
  @keyframes csPop {
    from { transform: scale(0.4); opacity: 0; }
    to   { transform: scale(1); opacity: 1; }
  }
  @keyframes csFill {
    from { width: 0; }
    to   { width: 100%; }
  }

  @media (prefers-reduced-motion: reduce) {
    .cs-stage { animation: none; }
    .cs-flipper { transition: none; }
    .cs-success-ring, .cs-progress-bar { animation: none; }
    .cs-progress-bar { width: 100%; }
  }
`

// Delay before leaving the page, so the success flip can be seen
const REDIRECT_DELAY_MS = 1600

function slugify(str) {
  return str.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export default function CreateSchool() {
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [schoolType, setSchoolType] = useState('8-4-4_secondary')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const navigate = useNavigate()

  function handleNameChange(e) {
    const value = e.target.value
    setName(value)
    setSlug(slugify(value))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    const { error: rpcError } = await supabase.rpc('create_school', {
      school_name: name,
      school_slug: slug,
      school_type: schoolType,
    })

    if (rpcError) {
      setError(rpcError.message)
      setBusy(false)
      return
    }

    // Flip to the success face, then leave so SchoolContext loads the new school
    setDone(true)
    setTimeout(() => {
      navigate('/app')
      window.location.reload()
    }, REDIRECT_DELAY_MS)
  }

  return (
    <div style={{ padding: 40 }}>
      <style>{pageCss}</style>

      <div className="cs-stage">
        <div className={`cs-flipper${done ? ' is-flipped' : ''}`}>
          {/* FRONT: the form */}
          <div className="cs-face cs-card">
            <h1 className="cs-title">Create a school</h1>
            <p className="cs-sub">
              You'll become the administrator. Standard Kenyan subjects, classes, and terms will be added automatically.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="cs-field">
                <label className="cs-label" htmlFor="cs-name">School name</label>
                <input
                  id="cs-name"
                  className="cs-input"
                  type="text"
                  value={name}
                  onChange={handleNameChange}
                  required
                />
              </div>

              <div className="cs-field">
                <label className="cs-label" htmlFor="cs-slug">Slug (used in URLs)</label>
                <input
                  id="cs-slug"
                  className="cs-input"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                />
              </div>

              <div className="cs-field">
                <label className="cs-label" htmlFor="cs-type">School type</label>
                <select
                  id="cs-type"
                  className="cs-select"
                  value={schoolType}
                  onChange={(e) => setSchoolType(e.target.value)}
                >
                  {SCHOOL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              {error && <div role="alert" className="cs-error">{error}</div>}

              <button type="submit" disabled={busy} className="cs-submit">
                {busy ? 'Creating…' : 'Create school'}
              </button>
            </form>
          </div>

          {/* BACK: success message shown after the flip */}
          <div className="cs-face cs-back cs-card" aria-live="polite">
            <div className="cs-success">
              <div className="cs-success-ring">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <h2 className="cs-success-title">School created</h2>
              <p className="cs-success-sub">{name} is ready. Opening your dashboard…</p>
              <div className="cs-progress">
                <div className="cs-progress-bar" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}