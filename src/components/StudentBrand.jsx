import { useState } from 'react'

const css = `
  .sbr { display: inline-flex; align-items: center; gap: 12px; min-width: 0; }

  .sbr-tile {
    width: 56px; height: 56px; border-radius: 14px; flex-shrink: 0;
    background: #14230a;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 20px rgba(132, 204, 22, 0.25);
  }
  .sbr-img { width: 40px; height: 40px; object-fit: contain; display: block; }

  .sbr-text { min-width: 0; }
  .sbr-name {
    font-size: 17px; font-weight: 800; color: var(--text);
    line-height: 1.2; letter-spacing: -0.01em;
  }
  .sbr-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

  .sbr-sm { gap: 10px; }
  .sbr-sm .sbr-tile { width: 40px; height: 40px; border-radius: 10px; box-shadow: none; }
  .sbr-sm .sbr-img { width: 28px; height: 28px; }
  .sbr-sm .sbr-name { font-size: 15px; }
  .sbr-sm .sbr-sub { display: none; }

  .sbr-lg .sbr-tile { width: 72px; height: 72px; border-radius: 18px; }
  .sbr-lg .sbr-img { width: 52px; height: 52px; }
  .sbr-lg .sbr-name { font-size: 20px; }
`

// The PDT Shule logo, on the dark tile used by the staff sign-in.
// size: 'sm' (top bars and footer), 'md' (default), 'lg' (first-password screen)
export default function StudentBrand({ size = 'md', subtitle = 'Student portal' }) {
  const [hidden, setHidden] = useState(false)

  const sizeClass = size === 'sm' ? 'sbr-sm' : size === 'lg' ? 'sbr-lg' : ''

  return (
    <div className={`sbr ${sizeClass}`}>
      <style>{css}</style>

      {!hidden && (
        <span className="sbr-tile" aria-hidden="true">
          <img className="sbr-img" src="/logo.png" alt="" onError={() => setHidden(true)} />
        </span>
      )}

      <div className="sbr-text">
        <div className="sbr-name">PDT Shule</div>
        {subtitle && <div className="sbr-sub">{subtitle}</div>}
      </div>
    </div>
  )
}