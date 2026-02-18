import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { NotificationProvider } from './contexts/NotificationContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Layout } from './components/Layout'
import { Landing } from './pages/Landing'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Attendance } from './pages/Attendance'
import { Reports } from './pages/Reports'
import { Leave } from './pages/Leave'
import { Team } from './pages/Team'
import { Settings } from './pages/Settings'

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <NotificationProvider>
          <Router>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/*" element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/attendance" element={<Attendance />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/leave" element={<Leave />} />
                      <Route path="/team" element={<ProtectedRoute requiredRole="manager"><Team /></ProtectedRoute>} />
                      <Route path="/settings" element={<ProtectedRoute requiredRole="administrator"><Settings /></ProtectedRoute>} />
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              />
            </Routes>
          </Router>
        </NotificationProvider>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
