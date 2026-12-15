import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { SchoolProvider, useSchool } from './contexts/SchoolContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { isStudentUser } from './lib/studentAccounts'

import Login from './pages/Login'
import Signup from './pages/Signup'
import StudentLogin from './pages/StudentLogin'
import StudentPortal from './pages/StudentPortal'
import WorkspaceLayout from './layouts/WorkspaceLayout'
import PlatformAdminLayout from './layouts/PlatformAdminLayout'
import Dashboard from './pages/Dashboard'
import AI from './pages/AI'
import Students from './pages/Students'
import StudentProfile from './pages/StudentProfile'
import StudentLogins from './pages/StudentLogins'
import Classes from './pages/Classes'
import Subjects from './pages/Subjects'
import Terms from './pages/Terms'
import Assessments from './pages/Assessments'
import Marks from './pages/Marks'
import Reports from './pages/Reports'
import Attendance from './pages/Attendance'
import Timetable from './pages/Timetable'
import Announcements from './pages/Announcements'
import Resources from './pages/Resources'
import Teachers from './pages/Teachers'
import Schools from './pages/Schools'
import PlatformDashboard from './pages/PlatformDashboard'

// Renders nothing until the user is known, then passes through.
function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

// Student accounts never belong in the staff workspace
function RequireSchool() {
  const { user } = useAuth()
  const { loading, memberships, isPlatformAdmin } = useSchool()
  if (isStudentUser(user)) return <Navigate to="/portal" replace />
  if (isPlatformAdmin) return <Navigate to="/app/admin" replace />

  if (!loading && memberships && memberships.length === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--bg)' }}>
        <div className="ui-card" style={{ maxWidth: 420, textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700 }}>No school assigned</h1>
          <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
            You are not a member of any school yet. Please contact the PDT Shule platform administrator.
          </p>
        </div>
      </div>
    )
  }

  return <Outlet />
}

// Waits until the school and its role are known before deciding
function RequireRole({ roles }) {
  const { currentSchool, currentRole, loading } = useSchool()
  if (loading || !currentSchool) return null
  if (roles.includes(currentRole)) return <Outlet />
  return <Navigate to="/app" replace />
}

function RequirePlatformAdmin() {
  const { isPlatformAdmin, loading } = useSchool()
  if (loading) return null
  if (!isPlatformAdmin) return <Navigate to="/app" replace />
  return <Outlet />
}

function RootRedirect() {
  const { user, loading: authLoading } = useAuth()
  const { isPlatformAdmin, memberships, loading: schoolLoading } = useSchool()

  if (authLoading || schoolLoading) return null
  if (!user) return <Navigate to="/login" replace />
  if (isStudentUser(user)) return <Navigate to="/portal" replace />
  if (isPlatformAdmin) return <Navigate to="/app/admin" replace />
  if (memberships && memberships.length > 0) return <Navigate to="/app" replace />
  return <Navigate to="/login" replace />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SchoolProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/student" element={<StudentLogin />} />

              <Route element={<RequireAuth />}>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/portal" element={<StudentPortal />} />

                {/* Platform admin routes */}
                <Route element={<RequirePlatformAdmin />}>
                  <Route path="/app/admin" element={<PlatformAdminLayout />}>
                    <Route index element={<PlatformDashboard />} />
                    <Route path="schools" element={<Schools />} />
                  </Route>
                </Route>

                {/* School workspace routes */}
                <Route element={<RequireSchool />}>
                  <Route path="/app" element={<WorkspaceLayout />}>
                    <Route index element={<Dashboard />} />

                    {/* Links used by the dashboard bottom nav */}
                    <Route path="dashboard" element={<Navigate to="/app" replace />} />
                    <Route path="settings" element={<Navigate to="/app" replace />} />

                    <Route path="ai" element={<AI />} />
                    <Route path="timetable" element={<Timetable />} />
                    <Route path="announcements" element={<Announcements />} />
                    <Route path="resources" element={<Resources />} />
                    <Route path="marks" element={<Marks />} />

                    <Route element={<RequireRole roles={['admin', 'classteacher']} />}>
                      <Route path="students" element={<Students />} />
                      <Route path="students/:id" element={<StudentProfile />} />
                      <Route path="classes" element={<Classes />} />
                      <Route path="subjects" element={<Subjects />} />
                      <Route path="terms" element={<Terms />} />
                      <Route path="assessments" element={<Assessments />} />
                      <Route path="reports" element={<Reports />} />
                      <Route path="attendance" element={<Attendance />} />
                    </Route>

                    <Route element={<RequireRole roles={['admin']} />}>
                      <Route path="teachers" element={<Teachers />} />
                      <Route path="portal-access" element={<StudentLogins />} />
                    </Route>
                  </Route>
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
        </SchoolProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
