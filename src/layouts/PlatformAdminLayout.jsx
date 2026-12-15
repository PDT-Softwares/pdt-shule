import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sun, Moon, Building2, LogOut, LayoutDashboard, Menu, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

const css = `
  .pa-shell { display: flex; min-height: 100vh; background: var(--bg); }

  .pa-sidebar {
    width: 240px; flex-shrink: 0;
    background: var(--sidebar-bg); border-right: 1px solid var(--border);
    color: var(--sidebar-text); padding: 16px;
    display: flex; flex-direction: column;
    position: sticky; top: 0; height: 100vh;
  }
  .pa-brand {
    color: var(--text); font-weight: 800; font-size: 18px;
    padding: 4px 12px; margin-bottom: 24px;
    display: flex; align-items: center; gap: 10px;
  }
  .pa-brand-mark {
    width: 32px; height: 32px; border-radius: 10px;
    background: var(--primary); color: #0f172a;
    display: flex; align-items: center; justify-content: center;
    font-size: 16px; font-weight: 900; flex-shrink: 0;
  }
  .pa-nav { display: flex; flex-direction: column; gap: 6px; }
  .pa-link {
    padding: 10px 14px; border-radius: 12px; text-decoration: none;
    color: var(--sidebar-text); font-size: 13px; font-weight: 600;
    display: flex; align-items: center; gap: 10px;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .pa-link:hover { background: var(--surface-2); color: var(--text); text-decoration: none; }
  .pa-link.is-active {
    background: var(--sidebar-active-bg); color: var(--sidebar-active-text);
  }
  .pa-sidebar-foot { margin-top: auto; }

  .pa-main-wrap { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .pa-header {
    padding: 14px 24px; background: var(--surface);
    border-bottom: 1px solid var(--border);
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
  }
  .pa-header-title { font-weight: 700; font-size: 15px; display: flex; align-items: center; gap: 10px; }
  .pa-header-tools { display: flex; gap: 8px; align-items: center; min-width: 0; }
  .pa-email {
    font-size: 12px; color: var(--text-muted);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 220px;
  }
  .pa-icon-btn {
    width: 38px; height: 38px; padding: 0; border-radius: 999px;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .pa-signout {
    display: inline-flex; align-items: center; gap: 6px;
    border-radius: 999px; padding: 8px 14px;
  }

  .pa-error {
    margin: 0 0 16px; padding: 10px 14px; border-radius: 10px;
    background: var(--danger-soft); color: var(--danger);
    border: 1px solid rgba(239, 68, 68, 0.3); font-size: 13px; font-weight: 600;
  }

  .pa-main { padding: 24px; flex: 1; }
  .pa-content { max-width: 1100px; margin: 0 auto; }

  .pa-menu-btn { display: none; }
  .pa-scrim { display: none; }

  @media (max-width: 860px) {
    .pa-sidebar {
      position: fixed; left: 0; top: 0; bottom: 0; z-index: 60;
      transform: translateX(-100%);
      transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: var(--shadow-lg);
      height: 100vh;
    }
    .pa-sidebar.is-open { transform: translateX(0); }
    .pa-scrim {
      display: block; position: fixed; inset: 0; z-index: 55;
      background: rgba(10, 12, 18, 0.5);
    }
    .pa-menu-btn { display: inline-flex; }
    .pa-email { display: none; }
    .pa-main { padding: 16px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .pa-sidebar { transition: none; }
  }
`

const LINKS = [
  { to: '/app/admin', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/app/admin/schools', label: 'All schools', icon: Building2 },
]

export default function PlatformAdminLayout() {
  const { user, signOut } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const [menuOpen, setMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  // Close the mobile menu when the page changes
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  // Escape closes the mobile menu
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [menuOpen])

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
    <div className="pa-shell">
      <style>{css}</style>

      {menuOpen && <div className="pa-scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      <aside className={`pa-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Platform navigation">
        <div className="pa-brand">
          <span className="pa-brand-mark" aria-hidden="true">P</span>
          PDT Platform
        </div>

        <nav className="pa-nav" aria-label="Main">
          {LINKS.map(({ to, label, end, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `pa-link ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="pa-main-wrap">
        <header className="pa-header">
          <div className="pa-header-title">
            <button
              type="button"
              className="pa-icon-btn pa-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
            <span>Platform owner</span>
          </div>

          <div className="pa-header-tools">
            <button
              type="button"
              className="pa-icon-btn"
              onClick={toggle}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            >
              {theme === 'light' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            </button>

            <span className="pa-email" title={user?.email ?? ''}>{user?.email}</span>

            <button
              type="button"
              className="primary pa-signout"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut size={16} aria-hidden="true" />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </header>

        <main className="pa-main">
          <div className="pa-content">
            {signOutError && <p className="pa-error" role="alert">{signOutError}</p>}
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}