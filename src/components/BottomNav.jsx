import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Sparkles, Users, UserCog, GraduationCap, BookOpen,
  Calendar, ClipboardList, UserCheck, Clock, Megaphone, FolderOpen, FileText,
  LogOut, Menu, X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

// label: full name (More sheet). short: name under the icon (bottom bar).
const navItems = [
  { to: '/app', label: 'Dashboard', short: 'Home', end: true, icon: LayoutDashboard },
  { to: '/app/ai', label: 'AI Assistant', short: 'AI', icon: Sparkles },
  { to: '/app/students', label: 'Students', short: 'Students', icon: Users, role: ['admin', 'classteacher'] },
  { to: '/app/teachers', label: 'Teachers', short: 'Teachers', icon: UserCog, role: ['admin'] },
  { to: '/app/classes', label: 'Classes', short: 'Classes', icon: GraduationCap, role: ['admin'] },
  { to: '/app/subjects', label: 'Subjects', short: 'Subjects', icon: BookOpen, role: ['admin'] },
  { to: '/app/terms', label: 'Academic Calendar', short: 'Calendar', icon: Calendar, role: ['admin'] },
  { to: '/app/assessments', label: 'Assessments', short: 'Assess', icon: ClipboardList, role: ['admin', 'classteacher'] },
  { to: '/app/marks', label: 'Marks', short: 'Marks', icon: ClipboardList, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/reports', label: 'Reports', short: 'Reports', icon: FileText, role: ['admin', 'classteacher'] },
  { to: '/app/attendance', label: 'Attendance', short: 'Attend.', icon: UserCheck, role: ['admin', 'classteacher'] },
  { to: '/app/timetable', label: 'Timetable', short: 'Timetable', icon: Clock, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/announcements', label: 'Announcements', short: 'News', icon: Megaphone, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/resources', label: 'Resources', short: 'Resources', icon: FolderOpen, role: ['admin', 'classteacher', 'teacher'] },
]

const MAX_PRIMARY = 3

const css = `
  .bnav-bar { display: none; }

  @media (max-width: 768px) {
    .bnav-bar {
      display: grid;
      position: fixed;
      left: 12px;
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      z-index: 90;
      gap: 4px;
      padding: 6px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-lg);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      animation: bnav-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
    }
  }

  .bnav-item,
  .bnav-item:hover,
  .bnav-item:visited {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 0;
    min-height: 56px;
    padding: 6px 2px;
    border: none;
    border-radius: 16px;
    background: transparent;
    color: var(--text-muted);
    box-shadow: none;
    text-decoration: none;
    font: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background 0.2s ease, color 0.2s ease, transform 0.12s ease;
  }
  .bnav-item:hover { color: var(--text); transform: none; text-decoration: none; background: transparent; }
  .bnav-item:active { transform: scale(0.94); }
  .bnav-item.is-active,
  .bnav-item.is-active:hover {
    background: var(--primary-soft);
    color: var(--primary-hover);
  }
  .bnav-item:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

  .bnav-icon { display: flex; align-items: center; justify-content: center; height: 22px; }
  .bnav-label {
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .bnav-scrim {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(10, 12, 18, 0.55);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    animation: bnav-fade 0.2s ease backwards;
  }
  .bnav-sheet {
    width: 100%;
    max-width: 560px;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border);
    border-bottom: none;
    border-radius: 24px 24px 0 0;
    box-shadow: var(--shadow-lg);
    padding-bottom: env(safe-area-inset-bottom, 0px);
    animation: bnav-sheet 0.32s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .bnav-grip {
    width: 40px; height: 4px; border-radius: 999px;
    background: var(--border); margin: 10px auto 0;
  }
  .bnav-head {
    display: flex; justify-content: space-between; align-items: center;
    padding: 10px 20px 6px;
  }
  .bnav-title { margin: 0; font-size: 17px; font-weight: 800; letter-spacing: -0.01em; }
  .bnav-close {
    padding: 6px; border: none; background: transparent; box-shadow: none;
    color: var(--text-muted); cursor: pointer;
  }
  .bnav-close:hover:not(:disabled) { transform: none; background: var(--surface-2); color: var(--text); }
  .bnav-close:disabled { opacity: 0.5; cursor: not-allowed; }

  .bnav-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding: 8px 16px 12px;
    overflow-y: auto;
  }
  .bnav-link,
  .bnav-link:visited {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 12px;
    border-radius: 14px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.25;
    text-decoration: none;
  }
  .bnav-link:hover { text-decoration: none; border-color: var(--text-muted); }
  .bnav-link.is-active {
    background: var(--primary-soft);
    border-color: var(--primary);
    color: var(--primary-hover);
  }

  .bnav-foot { padding: 12px 16px 16px; border-top: 1px solid var(--border); }
  .bnav-error {
    margin: 0 0 10px; padding: 10px 12px; border-radius: 10px;
    background: var(--danger-soft); color: var(--danger);
    font-size: 13px; font-weight: 600; line-height: 1.5;
  }
  .bnav-signout {
    width: 100%; height: 46px; border-radius: 14px; border: none;
    background: var(--danger-soft); color: var(--danger); font-weight: 700;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    box-shadow: none; cursor: pointer;
  }
  .bnav-signout:hover:not(:disabled) { transform: none; background: var(--danger-soft); }
  .bnav-signout:disabled { opacity: 0.6; cursor: not-allowed; }

  @keyframes bnav-up { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
  @keyframes bnav-fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes bnav-sheet { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: none; } }

  @media (prefers-reduced-motion: reduce) {
    .bnav-bar, .bnav-scrim, .bnav-sheet { animation: none; }
  }
  @media print {
    .bnav-bar, .bnav-scrim { display: none !important; }
  }
`

export default function BottomNav({ role }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const visible = navItems.filter((item) => !item.role || item.role.includes(role))
  const primaryNav = visible.slice(0, MAX_PRIMARY)
  const secondaryNav = visible.slice(MAX_PRIMARY)

  // Escape closes the sheet; the page behind stops scrolling while it is open
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !signingOut) setDrawerOpen(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen, signingOut])

  function closeDrawer() {
    if (signingOut) return
    setDrawerOpen(false)
    setSignOutError('')
  }

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      await signOut()
      setDrawerOpen(false)
      navigate('/login', { replace: true })
    } catch (err) {
      setSignOutError(err?.message || 'Could not sign out. Check your connection and try again.')
    } finally {
      setSigningOut(false)
    }
  }

  const sheet = drawerOpen
    ? createPortal(
        <>
          <style>{css}</style>
          <div className="bnav-scrim" role="presentation" onClick={closeDrawer}>
            <div
              className="bnav-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="bnav-more-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bnav-grip" aria-hidden="true" />

              <div className="bnav-head">
                <h2 id="bnav-more-title" className="bnav-title">More</h2>
                <button
                  type="button"
                  className="bnav-close"
                  onClick={closeDrawer}
                  disabled={signingOut}
                  aria-label="Close menu"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <nav className="bnav-list" aria-label="More pages">
                {secondaryNav.length === 0 && (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>No other pages for your role.</p>
                )}
                {secondaryNav.map(({ to, end, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) => `bnav-link ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
              </nav>

              <div className="bnav-foot">
                {signOutError && <p className="bnav-error" role="alert">{signOutError}</p>}
                <button type="button" className="bnav-signout" onClick={handleSignOut} disabled={signingOut}>
                  <LogOut size={18} aria-hidden="true" />
                  {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </div>
            </div>
          </div>
        </>,
        document.body
      )
    : null

  return (
    <>
      <style>{css}</style>

      <nav
        className="bnav-bar"
        aria-label="Main"
        style={{ gridTemplateColumns: `repeat(${primaryNav.length + (secondaryNav.length ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {primaryNav.map(({ to, end, icon: Icon, label, short }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) => `bnav-item ${isActive ? 'is-active' : ''}`}
          >
            <span className="bnav-icon">
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="bnav-label">{short}</span>
          </NavLink>
        ))}

        {secondaryNav.length > 0 && (
          <button
            type="button"
            className={`bnav-item ${drawerOpen ? 'is-active' : ''}`}
            onClick={() => setDrawerOpen(true)}
            aria-label="More menu"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
          >
            <span className="bnav-icon">
              <Menu size={20} aria-hidden="true" />
            </span>
            <span className="bnav-label">More</span>
          </button>
        )}
      </nav>

      {sheet}
    </>
  )
}