// Enhanced hooks for attendance system
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { 
  notificationsApi, 
  analyticsApi, 
  systemSettingsApi,
  departmentsApi,
  holidaysApi,
  shiftSchedulesApi,
  announcementsApi,
  systemHealthApi,
  auditTrailApi
} from '../lib/api'

// Hook for notifications
export function useNotifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    if (!user) return
    
    setLoading(true)
    try {
      const [allNotifs, unreadNotifs] = await Promise.all([
        notificationsApi.getAll(user.id),
        notificationsApi.getUnread(user.id)
      ])
      
      setNotifications(allNotifs)
      setUnreadCount(unreadNotifs.length)
    } catch (error) {
      console.error('Error fetching notifications:', error)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchNotifications()
    
    // Set up real-time subscription
    const channel = supabase
      .channel('notifications_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user?.id}`
        },
        () => {
          fetchNotifications()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchNotifications, user])

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await notificationsApi.markAsRead(notificationId)
      await fetchNotifications()
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }, [fetchNotifications])

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationsApi.markAllAsRead()
      await fetchNotifications()
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }, [fetchNotifications])

  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await notificationsApi.delete(notificationId)
      await fetchNotifications()
    } catch (error) {
      console.error('Error deleting notification:', error)
    }
  }, [fetchNotifications])

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refetch: fetchNotifications
  }
}

// Hook for system settings
export function useSystemSettings() {
  const [settings, setSettings] = useState<any>({})
  const [loading, setLoading] = useState(true)

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    try {
      const data = await systemSettingsApi.getAll()
      
      // Convert array to object
      const settingsObj = data.reduce((acc: any, item: any) => {
        acc[item.key] = item.value
        return acc
      }, {})
      
      setSettings(settingsObj)
    } catch (error) {
      console.error('Error fetching system settings:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const updateSetting = useCallback(async (key: string, value: any) => {
    try {
      await systemSettingsApi.update(key, value)
      await fetchSettings()
    } catch (error) {
      console.error('Error updating system setting:', error)
      throw error
    }
  }, [fetchSettings])

  return {
    settings,
    loading,
    updateSetting,
    refetch: fetchSettings
  }
}

// Hook for analytics
export function useAnalytics() {
  const { user } = useAuth()
  const [dailyStats, setDailyStats] = useState<any[]>([])
  const [weeklyStats, setWeeklyStats] = useState<any[]>([])
  const [monthlyStats, setMonthlyStats] = useState<any[]>([])
  const [employeePerformance, setEmployeePerformance] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAnalytics = useCallback(async () => {
    if (!user) return
    
    setLoading(true)
    try {
      const userRole = user?.user_metadata?.role
      
      // Fetch appropriate data based on role
      if (userRole === 'administrator' || userRole === 'manager') {
        const [daily, weekly, monthly, performance] = await Promise.all([
          analyticsApi.getDailyStats(
            new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            new Date().toISOString().split('T')[0]
          ),
          analyticsApi.getWeeklyStats(4),
          analyticsApi.getMonthlyStats(6),
          analyticsApi.getEmployeePerformance()
        ])
        
        setDailyStats(daily)
        setWeeklyStats(weekly)
        setMonthlyStats(monthly)
        setEmployeePerformance(performance)
      } else {
        // Employee only sees their own data
        const summary = await analyticsApi.getUserAttendanceSummary(user.id)
        setDailyStats([summary])
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  return {
    dailyStats,
    weeklyStats,
    monthlyStats,
    employeePerformance,
    loading,
    refetch: fetchAnalytics
  }
}

// Hook for geolocation
export function useGeolocation() {
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy?: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const getCurrentLocation = useCallback(() => {
    return new Promise<{ latitude: number; longitude: number; accuracy?: number }>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'))
        return
      }

      setLoading(true)
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const locationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          }
          setLocation(locationData)
          setLoading(false)
          resolve(locationData)
        },
        (err) => {
          const errorMessage = err.message || 'Unable to retrieve your location'
          setError(errorMessage)
          setLoading(false)
          reject(new Error(errorMessage))
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    })
  }, [])

  return {
    location,
    error,
    loading,
    getCurrentLocation
  }
}

// Hook for departments
export function useDepartments() {
  const [departments, setDepartments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDepartments = useCallback(async () => {
    setLoading(true)
    try {
      const data = await departmentsApi.getAll()
      setDepartments(data)
    } catch (error) {
      console.error('Error fetching departments:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDepartments()
  }, [fetchDepartments])

  return {
    departments,
    loading,
    refetch: fetchDepartments
  }
}

// Hook for holidays
export function useHolidays() {
  const [holidays, setHolidays] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchHolidays = useCallback(async (year?: number) => {
    setLoading(true)
    try {
      const data = year 
        ? await holidaysApi.getByYear(year)
        : await holidaysApi.getAll()
      setHolidays(data)
    } catch (error) {
      console.error('Error fetching holidays:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchHolidays(new Date().getFullYear())
  }, [fetchHolidays])

  const isHoliday = useCallback((date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return holidays.some(holiday => holiday.date === dateStr)
  }, [holidays])

  return {
    holidays,
    loading,
    isHoliday,
    refetch: fetchHolidays
  }
}

// Hook for shift schedules
export function useShiftSchedules() {
  const [schedules, setSchedules] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchSchedules = useCallback(async () => {
    setLoading(true)
    try {
      const data = await shiftSchedulesApi.getAll()
      setSchedules(data)
    } catch (error) {
      console.error('Error fetching shift schedules:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSchedules()
  }, [fetchSchedules])

  return {
    schedules,
    loading,
    refetch: fetchSchedules
  }
}

// Hook for announcements
export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true)
    try {
      const data = await announcementsApi.getAll()
      setAnnouncements(data)
    } catch (error) {
      console.error('Error fetching announcements:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnnouncements()
    
    // Set up real-time subscription
    const channel = supabase
      .channel('announcements_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'announcements'
        },
        () => {
          fetchAnnouncements()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchAnnouncements])

  return {
    announcements,
    loading,
    refetch: fetchAnnouncements
  }
}

// Hook for system health
export function useSystemHealth() {
  const [health, setHealth] = useState<any[]>([])
  const [integrity, setIntegrity] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchHealthData = useCallback(async () => {
    setLoading(true)
    try {
      const [healthData, integrityData] = await Promise.all([
        systemHealthApi.getHealthStatus(),
        systemHealthApi.validateDataIntegrity()
      ])
      
      setHealth(healthData)
      setIntegrity(integrityData)
    } catch (error) {
      console.error('Error fetching system health:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchHealthData()
    
    // Refresh every 5 minutes
    const interval = setInterval(fetchHealthData, 5 * 60 * 1000)
    
    return () => clearInterval(interval)
  }, [fetchHealthData])

  return {
    health,
    integrity,
    loading,
    refetch: fetchHealthData
  }
}

// Hook for audit trail
export function useAuditTrail(filters?: { action?: string; table_name?: string; limit?: number }) {
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await auditTrailApi.getAll(filters)
      setAuditLogs(data)
    } catch (error) {
      console.error('Error fetching audit logs:', error)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchAuditLogs()
  }, [fetchAuditLogs])

  return {
    auditLogs,
    loading,
    refetch: fetchAuditLogs
  }
}
