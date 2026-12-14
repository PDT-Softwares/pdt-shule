import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Sparkles, Users, UserCog, GraduationCap, BookOpen,
  Calendar, ClipboardList, UserCheck, Clock, Megaphone, FolderOpen, FileText, LogOut, Menu, X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const navItems = [
  { to: '/app', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/app/ai', label: 'AI Assistant', icon: Sparkles },
  { to: '/app/students', label: 'Students', icon: Users, role: ['admin', 'classteacher'] },
  { to: '/app/teachers', label: 'Teachers', icon: UserCog, role: ['admin'] },
  { to: '/app/classes', label: 'Classes', icon: GraduationCap, role: ['admin'] },
  { to: '/app/subjects', label: 'Subjects', icon: BookOpen, role: ['admin'] },
  { to: '/app/terms', label: 'Academic Calendar', icon: Calendar, role: ['admin'] },
  { to: '/app/assessments', label: 'Assessments', icon: ClipboardList, role: ['admin', 'classteacher'] },
  { to: '/app/marks', label: 'Marks', icon: ClipboardList, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/reports', label: 'Reports', icon: FileText, role: ['admin', 'classteacher'] },
  { to: '/app/attendance', label: 'Attendance', icon: UserCheck, role: ['admin', 'classteacher'] },
  { to: '/app/timetable', label: 'Timetable', icon: Clock, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/announcements', label: 'Announcements', icon: Megaphone, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/resources', label: 'Resources', icon: FolderOpen, role: ['admin', 'classteacher', 'teacher'] },
]

const drawerCss = `
  .bn-drawer-title { font-weight: 700; font-size: 16px; margin: 0; }
  .bn-drawer-close {
    padding: 6px; background: transparent; border: none; cursor: pointer;
    color: var(--text-muted); box-shadow: none;
  }
  .bn-drawer-close:hover:not(:disabled) { transform: none; color: var(--text); }
  .bn-error {
    margin: 0 24px 12px; padding: 10px 12px; border-radius: 10px;
    font-size: 13px; font-weight: 600; background: var(--danger-soft);
    color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.3);
  }
  .bn-logout:disabled { opacity: 0.6; cursor: not-allowed; }
`

export default function BottomNav({ role }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const visible = navItems.filter((item) => !item.role || item.role.includes(role))
  const primaryNav = visible.slice(0, 3)
  const secondaryNav = visible.slice(3)

  // Escape closes the drawer, and the page underneath stops scrolling while it is open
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

  const drawer = drawerOpen
    ? createPortal(
        <>
          <style>{drawerCss}</style>
          <div
            className="drawer-backdrop"
            onClick={closeDrawer}
            role="presentation"
          >
            <div
              className="drawer-content"
              role="dialog"
              aria-modal="true"
              aria-labelledby="bn-drawer-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="drawer-header">
                <h2 id="bn-drawer-title" className="bn-drawer-title">More</h2>
                <button
                  type="button"
                  className="bn-drawer-close"
                  onClick={closeDrawer}
                  disabled={signingOut}
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="drawer-list" aria-label="More pages">
                {secondaryNav.map(({ to, end, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
              </nav>

              {signOutError && <p className="bn-error" role="alert">{signOutError}</p>}

              <div className="drawer-footer">
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="bottom-nav-logout bn-logout"
                >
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
      <nav className="bottom-nav" aria-label="Main">
        {primaryNav.map(({ to, end, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <span className="bottom-nav-icon-wrap">
              <Icon size={20} className="bottom-nav-icon" aria-hidden="true" />
            </span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="bottom-nav-menu"
          aria-label="More menu"
          aria-haspopup="dialog"
          aria-expanded={drawerOpen}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </nav>

      {drawer}
    </>
  )
}