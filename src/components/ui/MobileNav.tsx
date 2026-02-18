import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, Clock, Home, Users, ChartBar, Calendar, Cog, LogOut, UserCircle } from 'lucide-react'
interface MobileNavProps { user: any; onSignOut: () => void }
export function MobileNav({ user, onSignOut }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const userRole = user?.user_metadata?.role
  const userName = user?.user_metadata?.name || 'User'
  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home, roles: ['employee', 'manager', 'administrator'] },
    { name: 'Attendance', href: '/attendance', icon: Clock, roles: ['employee', 'manager'] },
    { name: 'Team', href: '/team', icon: Users, roles: ['manager', 'administrator'] },
    { name: 'Reports', href: '/reports', icon: ChartBar, roles: ['employee', 'manager', 'administrator'] },
    { name: 'Leave', href: '/leave', icon: Calendar, roles: ['employee', 'manager'] },
    { name: 'Settings', href: '/settings', icon: Cog, roles: ['administrator'] },
  ].filter(item => userRole && item.roles.includes(userRole))
  return (
    <>
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center"><Clock className="h-5 w-5 text-white" /></div>
            <span className="ml-2 text-lg font-semibold text-gray-900">AttendEase</span>
          </div>
          <button onClick={() => setIsOpen(true)} className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"><Menu className="h-6 w-6" /></button>
        </div>
      </div>
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-white shadow-xl animate-slide-left">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <span className="font-semibold text-gray-900">Menu</span>
              <button onClick={() => setIsOpen(false)} className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center">
                <UserCircle className="h-10 w-10 text-gray-400" />
                <div className="ml-3"><p className="font-medium text-gray-900">{userName}</p><p className="text-sm text-gray-500 capitalize">{userRole}</p></div>
              </div>
            </div>
            <nav className="p-2">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href
                return (
                  <Link key={item.name} to={item.href} onClick={() => setIsOpen(false)} className={`flex items-center px-3 py-3 text-sm font-medium rounded-lg mb-1 ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
                    <item.icon className={`mr-3 h-5 w-5 ${isActive ? 'text-primary-700' : 'text-gray-400'}`} />{item.name}
                  </Link>
                )
              })}
            </nav>
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
              <button onClick={() => { setIsOpen(false); onSignOut() }} className="flex items-center w-full px-3 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-lg">
                <LogOut className="mr-3 h-5 w-5 text-gray-400" />Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
