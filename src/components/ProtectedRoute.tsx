import { Navigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
export function ProtectedRoute({ children, requiredRole }: { children: React.ReactNode; requiredRole?: 'employee' | 'manager' | 'administrator' }) {
  const { user, loading } = useAuth(); const location = useLocation()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div><p className="mt-4 text-gray-600">Loading...</p></div></div>
  )
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (requiredRole) {
    const roleHierarchy: Record<string, number> = { 'employee': 1, 'manager': 2, 'administrator': 3 }
    const userLevel = roleHierarchy[user.user_metadata?.role] || 0
    const requiredLevel = roleHierarchy[requiredRole] || 0
    if (userLevel < requiredLevel) return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4"><div className="text-center max-w-md"><h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2><Link to="/dashboard" className="btn-primary">Go to Dashboard</Link></div></div>
    )
  }
  return <>{children}</>
}
