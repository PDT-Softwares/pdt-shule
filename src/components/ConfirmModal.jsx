import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'

const css = `
  .cm-backdrop {
    position: fixed; inset: 0; z-index: 9999;
    background: rgba(10, 12, 18, 0.6);
    backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center;
    padding: 20px;
  }
  .cm-dialog {
    background: var(--surface); color: var(--text);
    border-radius: var(--radius-lg); border: 1px solid var(--border);
    width: 100%; max-width: 420px; max-height: 90vh;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
    overflow: hidden; display: flex; flex-direction: column;
    animation: cm-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .cm-head {
    display: flex; justify-content: space-between; align-items: flex-start;
    gap: 12px; padding: 20px 24px 12px;
  }
  .cm-title-wrap { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .cm-icon {
    width: 40px; height: 40px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .cm-title { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.3; }
  .cm-close {
    padding: 6px; background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); box-shadow: none; flex-shrink: 0;
  }
  .cm-close:hover:not(:disabled) { transform: none; color: var(--text); }
  .cm-body { padding: 0 24px 20px 76px; overflow-y: auto; }
  .cm-message { margin: 0; font-size: 14px; line-height: 1.5; color: var(--text-muted); }
  .cm-foot {
    display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap;
    padding: 16px 24px; border-top: 1px solid var(--border);
    background: var(--surface-2);
  }
  .cm-foot button { border-radius: 999px; min-width: 96px; }

  @keyframes cm-in {
    from { opacity: 0; transform: scale(0.96) translateY(8px); }
    to   { opacity: 1; transform: none; }
  }

  @media (max-width: 640px) {
    .cm-backdrop { align-items: flex-end; padding: 0; }
    .cm-dialog {
      max-width: 100%; border-radius: 16px 16px 0 0; border-bottom: none;
      animation-name: cm-up;
    }
    .cm-body { padding-left: 24px; }
    .cm-foot button { flex: 1; }
  }
  @keyframes cm-up {
    from { opacity: 0; transform: translateY(40px); }
    to   { opacity: 1; transform: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .cm-dialog { animation: none; }
  }
`

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function ConfirmModal({
  open,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const returnFocusRef = useRef(null)
  const titleId = useId()
  const messageId = useId()

  // Escape closes, unless an action is running. Tab stays inside the dialog.
  useEffect(() => {
    if (!open) return

    returnFocusRef.current = document.activeElement

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Cancel is the default focus, so pressing Enter by accident doesn't confirm a delete
    const focusTimer = window.setTimeout(() => cancelRef.current?.focus(), 0)

    function onKey(e) {
      if (e.key === 'Escape' && !busy) {
        e.stopPropagation()
        onCancel?.()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return

      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKey)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      const el = returnFocusRef.current
      if (el && typeof el.focus === 'function' && document.contains(el)) el.focus()
    }
  }, [open, busy, onCancel])

  if (!open) return null

  function handleBackdropClick() {
    if (!busy) onCancel?.()
  }

  return createPortal(
    <>
      <style>{css}</style>
      <div className="cm-backdrop" onClick={handleBackdropClick}>
        <div
          ref={dialogRef}
          className="cm-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={messageId}
          aria-busy={busy}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="cm-head">
            <div className="cm-title-wrap">
              <div
                className="cm-icon"
                style={{
                  background: danger ? 'var(--danger-soft)' : 'var(--primary-soft)',
                  color: danger ? 'var(--danger)' : 'var(--primary-hover)',
                }}
              >
                <AlertTriangle size={20} aria-hidden="true" />
              </div>
              <h2 id={titleId} className="cm-title">{title}</h2>
            </div>
            <button
              type="button"
              className="cm-close"
              onClick={onCancel}
              disabled={busy}
              aria-label="Close"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="cm-body">
            <p id={messageId} className="cm-message">{message}</p>
          </div>

          <div className="cm-foot">
            <button
              ref={cancelRef}
              type="button"
              onClick={onCancel}
              disabled={busy}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={danger ? 'danger' : 'primary'}
              style={{ minWidth: 110 }}
            >
              {busy ? 'Working…' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}