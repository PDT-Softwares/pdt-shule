import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Sun, Moon, LayoutDashboard, Users, GraduationCap, BookOpen,
  Calendar, ClipboardList, UserCheck, Clock, Megaphone, FolderOpen,
  Sparkles, FileText, UserCog,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useSchool } from '../contexts/SchoolContext'
import { useTheme } from '../contexts/ThemeContext'
import BottomNav from '../components/BottomNav'

// One list for the sidebar and the mobile nav, so they can't drift apart
export const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/app/ai', label: 'AI assistant', icon: Sparkles },
  { to: '/app/students', label: 'Students', icon: Users, role: ['admin', 'classteacher'] },
  { to: '/app/teachers', label: 'Teachers', icon: UserCog, role: ['admin'] },
  { to: '/app/portal-access', label: 'Student sign-in', icon: UserCheck, role: ['admin'] },
  { to: '/app/classes', label: 'Classes', icon: GraduationCap, role: ['admin'] },
  { to: '/app/subjects', label: 'Subjects', icon: BookOpen, role: ['admin'] },
  { to: '/app/terms', label: 'Academic calendar', icon: Calendar, role: ['admin'] },
  { to: '/app/assessments', label: 'Assessments', icon: ClipboardList, role: ['admin', 'classteacher'] },
  { to: '/app/marks', label: 'Marks', icon: ClipboardList, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/reports', label: 'Reports', icon: FileText, role: ['admin', 'classteacher'] },
  { to: '/app/attendance', label: 'Attendance', icon: UserCheck, role: ['admin', 'classteacher'] },
  { to: '/app/timetable', label: 'Timetable', icon: Clock, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/announcements', label: 'Announcements', icon: Megaphone, role: ['admin', 'classteacher', 'teacher'] },
  { to: '/app/resources', label: 'Resources', icon: FolderOpen, role: ['admin', 'classteacher', 'teacher'] },
]

const css = `
  .wl-shell { display: flex; min-height: 100vh; background: var(--bg); }
  .wl-skip {
    position: absolute; left: 12px; top: -48px; z-index: 100;
    background: var(--primary); color: #0f172a; padding: 8px 14px;
    border-radius: 999px; font-weight: 700; font-size: 13px; text-decoration: none;
  }
  .wl-skip:focus { top: 12px; text-decoration: none; }

  .wl-sidebar {
    width: 250px; flex-shrink: 0; background: var(--sidebar-bg);
    border-right: 1px solid var(--border); color: var(--sidebar-text);
    padding: 16px; display: flex; flex-direction: column;
    position: sticky; top: 0; height: 100vh;
  }
  .wl-brand {
    color: var(--text); font-weight: 800; font-size: 18px;
    padding: 4px 12px; margin-bottom: 24px;
    display: flex; align-items: center; gap: 10px;
  }
  .wl-brand img { height: 32px; width: auto; object-fit: contain; }

  .wl-school-label {
    display: block; font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
    text-transform: uppercase; color: var(--text-muted); margin: 0 4px 6px;
  }
  .wl-school { width: 100%; margin-bottom: 20px; }

  .wl-nav {
    display: flex; flex-direction: column; gap: 4px;
    overflow-y: auto; min-height: 0; padding-right: 2px;
  }
  .wl-link {
    padding: 10px 14px; border-radius: 12px; text-decoration: none;
    color: var(--sidebar-text); font-size: 13px; font-weight: 600;
    display: flex; align-items: center; gap: 10px;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .wl-link:hover { background: var(--surface-2); color: var(--text); text-decoration: none; }
  .wl-link.is-active { background: var(--sidebar-active-bg); color: var(--sidebar-active-text); }

  .wl-main-wrap { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .wl-header {
    padding: 14px 24px; background: var(--surface); border-bottom: 1px solid var(--border);
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
    position: sticky; top: 0; z-index: 10;
  }
  .wl-header-title { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
  .wl-header-title strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wl-role {
    font-size: 11px; font-weight: 700; text-transform: capitalize;
    color: var(--text-muted); background: var(--surface-2);
    padding: 2px 8px; border-radius: 999px; white-space: nowrap;
  }
  .wl-header-tools { display: flex; gap: 8px; align-items: center; }
  .wl-email {
    font-size: 12px; color: var(--text-muted); max-width: 200px;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .wl-icon-btn {
    width: 38px; height: 38px; padding: 0; border-radius: 999px;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .wl-signout { border-radius: 999px; padding: 8px 14px; }
  .wl-signout:disabled { opacity: 0.6; }

  .wl-error {
    margin: 0 0 16px; padding: 10px 14px; border-radius: 10px;
    background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); font-size: 13px; font-weight: 600;
  }
  .wl-main { padding: 24px; flex: 1; min-width: 0; padding-bottom: 100px; }
  .wl-content { max-width: 1100px; margin: 0 auto; }

  @media (max-width: 768px) {
    .wl-sidebar, .wl-header { display: none; }
    .wl-main { padding: 16px; padding-bottom: 110px; }
  }
`

export default function WorkspaceLayout() {
  const { user, signOut } = useAuth()
  const { currentSchool, currentRole, memberships, chooseSchool } = useSchool()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const schoolId = currentSchool?.school?.id ?? ''
  const schoolName = currentSchool?.school?.name ?? 'PDT Shule'

  const visibleItems = NAV_ITEMS.filter((item) => !item.role || item.role.includes(currentRole))

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      setSignOutError(err?.message || 'Could not sign out. Check your connection and try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="wl-shell">
      <style>{css}</style>

      <a href="#wl-main" className="wl-skip">Skip to content</a>

      <aside className="wl-sidebar sidebar-desktop no-print" aria-label="Workspace navigation">
        <div className="wl-brand">
          <img src="/logo.png" alt="" />
          PDT Shule
        </div>

        {memberships && memberships.length > 1 && (
          <>
            <label htmlFor="wl-school" className="wl-school-label">School</label>
            <select
              id="wl-school"
              value={schoolId}
              onChange={(e) => chooseSchool(e.target.value)}
              className="wl-school"
            >
              {memberships.map((m) => (
                <option key={m.school.id} value={m.school.id}>{m.school.name}</option>
              ))}
            </select>
          </>
        )}

        <nav className="wl-nav" aria-label="Main">
          {visibleItems.map(({ to, label, end, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `wl-link ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={16} strokeWidth={2} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="wl-main-wrap">
        <header className="wl-header header-desktop no-print">
          <div className="wl-header-title">
            <strong>{schoolName}</strong>
            {currentRole && (
              <span className="wl-role">
                {currentRole === 'classteacher' ? 'class teacher' : currentRole}
              </span>
            )}
          </div>

          <div className="wl-header-tools">
            <button
              type="button"
              className="wl-icon-btn"
              onClick={toggle}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            >
              {theme === 'light' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            </button>

            <span className="wl-email" title={user?.email ?? ''}>{user?.email}</span>

            <button
              type="button"
              className="primary wl-signout"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </header>

        <main id="wl-main" className="wl-main" tabIndex={-1}>
          <div className="wl-content">
            {signOutError && <p className="wl-error" role="alert">{signOutError}</p>}
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav role={currentRole} />
    </div>
  )
}
