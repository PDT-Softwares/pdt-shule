import { useState } from 'react'
import { supabase } from '../lib/supabase'

const css = `
  .rr-wrap { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .rr-badge {
    font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px;
    background: var(--surface-2); color: var(--text-muted); border: 1px solid var(--border);
  }
  .rr-badge.is-on { background: var(--success-soft); color: var(--success); border-color: transparent; }
  .rr-btn { padding: 6px 12px; font-size: 12px; border-radius: 999px; }
  .rr-error { width: 100%; margin: 4px 0 0; font-size: 12px; color: var(--danger); font-weight: 600; }
  @media print { .rr-wrap { display: none !important; } }
`

// Releases one student's result for one assessment to the portal, or withdraws it.
// Props: schoolId, studentId, assessmentId, released (boolean), onChange(newValue)
export default function ReportRelease({ schoolId, studentId, assessmentId, released, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    setBusy(true)
    setError('')
    try {
      if (released) {
        const { error: err } = await supabase
          .from('report_releases')
          .delete()
          .eq('student_id', studentId)
          .eq('assessment_id', assessmentId)
        if (err) throw err
        onChange?.(false)
      } else {
        const { error: err } = await supabase
          .from('report_releases')
          .insert({ student_id: studentId, assessment_id: assessmentId, school_id: schoolId })
        if (err) throw err
        onChange?.(true)
      }
    } catch (err) {
      setError(err.message || 'Could not update the release. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="rr-wrap">
      <style>{css}</style>
      <span className={`rr-badge ${released ? 'is-on' : ''}`}>
        {released ? 'Visible to student' : 'Not released'}
      </span>
      <button type="button" className={`rr-btn ${released ? '' : 'primary'}`} onClick={toggle} disabled={busy}>
        {busy ? 'Saving…' : released ? 'Withdraw' : 'Release for printing'}
      </button>
      {error && <span className="rr-error" role="alert">{error}</span>}
    </span>
  )
}