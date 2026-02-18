import React, { createContext, useContext, useState } from 'react'
import { useNotifications } from '../hooks/useEnhanced'
import { Check, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'

interface Notification { id: string; type: 'success' | 'error' | 'warning' | 'info'; title: string; message?: string; read?: boolean; created_at: string }
interface NotificationContextType { notifications: Notification[]; unreadCount: number; showNotifications: boolean; toggleNotifications: () => void; markAsRead: (id: string) => void; markAllAsRead: () => void; deleteNotification: (id: string) => void }

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications()
  const [showNotifications, setShowNotifications] = useState(false)
  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, showNotifications, toggleNotifications: () => setShowNotifications((s) => !s), markAsRead, markAllAsRead, deleteNotification }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotificationsContext() {
  const context = useContext(NotificationContext)
  if (context === undefined) throw new Error('useNotificationsContext must be used within a NotificationProvider')
  return context
}
