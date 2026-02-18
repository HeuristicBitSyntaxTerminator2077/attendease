import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useNotificationsContext } from '../contexts/NotificationContext'
import { MobileNav } from './ui/MobileNav'
import { Clock, Users, BarChart3, Calendar, Settings, LogOut, LayoutDashboard, Bell, X, Check, Trash2 } from 'lucide-react'

interface LayoutProps { children: React.ReactNode }

export function Layout({ children }: LayoutProps) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const { notifications, unreadCount, markAsRead, deleteNotification } = useNotificationsContext()
  const [showNotifications, setShowNotifications] = useState(false)
  const userRole = user?.user_metadata?.role
  const userName = user?.user_metadata?.name || 'User'
  const userDepartment = user?.user_metadata?.department || ''
  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['employee', 'manager', 'administrator'] },
    { name: 'Attendance', href: '/attendance', icon: Clock, roles: ['employee', 'manager'] },
    { name: 'Team', href: '/team', icon: Users, roles: ['manager', 'administrator'] },
    { name: 'Reports', href: '/reports', icon: BarChart3, roles: ['employee', 'manager', 'administrator'] },
    { name: 'Leave', href: '/leave', icon: Calendar, roles: ['employee', 'manager'] },
    { name: 'Settings', href: '/settings', icon: Settings, roles: ['administrator'] },
  ].filter(item => userRole && item.roles.includes(userRole))

  const handleSignOut = async () => { await signOut() }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100">
      <MobileNav user={user} onSignOut={handleSignOut} />
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-20">
        <div className="flex-1 flex flex-col min-h-0 bg-white/70 backdrop-blur-xl border-r border-gray-200/80">
          <div className="flex-1 flex flex-col pt-6 pb-4 overflow-y-auto px-3">
            <div className="flex items-center flex-shrink-0 px-3">
              <div className="h-11 w-11 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center">
                <Clock className="h-6 w-6 text-white" />
              </div>
              <div className="ml-3">
                <span className="text-xl font-bold text-gray-900 tracking-tight">AttendEase</span>
                <span className="block text-xs text-gray-500 font-medium">Attendance System</span>
              </div>
            </div>
            <nav className="mt-8 flex-1 space-y-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href
                return (
                  <Link key={item.name} to={item.href} className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all ${isActive ? 'bg-primary-500/10 text-primary-700 border border-primary-200/50' : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 border border-transparent'}`}>
                    <item.icon className={`mr-3 h-5 w-5 flex-shrink-0 ${isActive ? 'text-primary-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                    {item.name}
                    {isActive && <div className="ml-auto w-2 h-2 bg-primary-500 rounded-full ring-2 ring-primary-200" />}
                  </Link>
                )
              })}
            </nav>
          </div>
          <div className="flex-shrink-0 border-t border-gray-200/80 p-4 bg-gray-50/50">
            <div className="flex items-center">
              <div className="h-10 w-10 bg-gradient-to-br from-slate-500 to-slate-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-semibold text-sm">{userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</span>
              </div>
              <div className="ml-3 flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{userName}</p>
                <p className="text-xs text-gray-500 capitalize truncate">{userRole} • {userDepartment}</p>
              </div>
              <button onClick={handleSignOut} className="ml-2 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200/60 rounded-xl" title="Sign out"><LogOut className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
      </aside>
      <div className="md:pl-64 flex flex-col flex-1 min-w-0">
        <div className="sticky top-0 z-30 bg-white/70 backdrop-blur-xl border-b border-gray-200/80 shadow-sm">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <h1 className="text-xl font-semibold text-gray-900 hidden md:block">{navigation.find(item => item.href === location.pathname)?.name || 'Dashboard'}</h1>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <button onClick={() => setShowNotifications(!showNotifications)} className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg" title="Notifications">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 h-5 w-5 bg-danger-500 text-white text-xs font-bold rounded-full flex items-center justify-center">{unreadCount > 9 ? '9+' : unreadCount}</span>}
                  </button>
                  {showNotifications && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                      <div className="absolute right-0 mt-2 w-80 bg-white/95 backdrop-blur-xl rounded-2xl shadow-lg border border-gray-200/80 z-50 max-h-96 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                          <h3 className="font-semibold text-gray-900">Notifications</h3>
                          {unreadCount > 0 && <button onClick={() => notifications.filter(n => !n.read).forEach(n => markAsRead(n.id))} className="text-sm text-primary-600 hover:text-primary-700">Mark all as read</button>}
                        </div>
                        <div className="overflow-y-auto max-h-72">
                          {notifications.length === 0 ? <div className="p-8 text-center"><Bell className="h-12 w-12 text-gray-300 mx-auto mb-2" /><p className="text-gray-500 text-sm">No notifications</p></div> : notifications.map((notification) => (
                            <div key={notification.id} className={`p-4 border-b border-gray-100 hover:bg-gray-50 ${!notification.read ? 'bg-primary-50/50' : ''}`}>
                              <div className="flex items-start gap-3">
                                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${notification.type === 'success' ? 'bg-success-100' : notification.type === 'error' ? 'bg-danger-100' : notification.type === 'warning' ? 'bg-warning-100' : 'bg-info-100'}`}>
                                  {notification.type === 'success' && <Check className="h-4 w-4 text-success-600" />}
                                  {notification.type === 'error' && <X className="h-4 w-4 text-danger-600" />}
                                  {notification.type === 'warning' && <Bell className="h-4 w-4 text-warning-600" />}
                                  {notification.type === 'info' && <Bell className="h-4 w-4 text-info-600" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-900 truncate">{notification.title}</p>
                                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notification.message}</p>
                                  <p className="text-xs text-gray-400 mt-1">{new Date(notification.created_at).toLocaleString()}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                  {!notification.read && <button onClick={() => markAsRead(notification.id)} className="p-1 text-gray-400 hover:text-primary-600 rounded" title="Mark as read"><Check className="h-4 w-4" /></button>}
                                  <button onClick={() => deleteNotification(notification.id)} className="p-1 text-gray-400 hover:text-danger-600 rounded" title="Delete"><Trash2 className="h-4 w-4" /></button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="text-sm text-gray-500 hidden sm:block">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</div>
              </div>
            </div>
          </div>
        </div>
        <main className="flex-1 pt-16 md:pt-0">{children}</main>
      </div>
    </div>
  )
}
