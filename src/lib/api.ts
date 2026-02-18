// API utility functions for Supabase interactions
import { supabase } from './supabase'

// System Settings API
export const systemSettingsApi = {
  async getAll() {
    const { data, error } = await supabase.from('system_settings').select('*').order('category')
    if (error) throw error
    return data
  },
  async getByCategory(category: string) {
    const { data, error } = await supabase.from('system_settings').select('*').eq('category', category)
    if (error) throw error
    return data
  },
  async update(key: string, value: any) {
    const { data, error } = await supabase.from('system_settings').update({ value, updated_at: new Date().toISOString() }).eq('key', key).select().single()
    if (error) throw error
    return data
  },
  async getSetting(key: string) {
    const { data, error } = await supabase.from('system_settings').select('value').eq('key', key).single()
    if (error) throw error
    return data?.value
  },
  async upsert(key: string, value: any, category?: string, description?: string) {
    const row = { key, value: Array.isArray(value) ? JSON.stringify(value) : String(value), category: category ?? 'general', description: description ?? null, updated_at: new Date().toISOString() }
    const { data, error } = await supabase.from('system_settings').upsert(row, { onConflict: 'key' }).select().single()
    if (error) throw error
    return data
  }
}

// Notifications API
export const notificationsApi = {
  async getAll(userId: string) {
    const { data, error } = await supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false })
    if (error) throw error
    return data
  },
  async getUnread(userId: string) {
    const { data, error } = await supabase.from('notifications').select('*').eq('user_id', userId).eq('read', false).order('created_at', { ascending: false })
    if (error) throw error
    return data
  },
  async markAsRead(notificationId: string) {
    const { error } = await supabase.rpc('mark_notification_read', { notification_id: notificationId })
    if (error) throw error
  },
  async markAllAsRead() {
    const { error } = await supabase.rpc('mark_all_notifications_read')
    if (error) throw error
  },
  async delete(notificationId: string) {
    const { error } = await supabase.from('notifications').delete().eq('id', notificationId)
    if (error) throw error
  }
}

// Analytics API
export const analyticsApi = {
  async getDailyStats(startDate: string, endDate: string) {
    const { data, error } = await supabase.from('attendance_analytics_daily').select('*').gte('date', startDate).lte('date', endDate).order('date', { ascending: false })
    if (error) throw error
    return data
  },
  async getWeeklyStats(weeks: number = 4) {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - (weeks * 7))
    const { data, error } = await supabase.from('attendance_analytics_weekly').select('*').gte('week_start', startDate.toISOString()).order('week_start', { ascending: false })
    if (error) throw error
    return data
  },
  async getMonthlyStats(months: number = 12) {
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - months)
    const { data, error } = await supabase.from('attendance_analytics_monthly').select('*').gte('month_start', startDate.toISOString()).order('month_start', { ascending: false })
    if (error) throw error
    return data
  },
  async getEmployeePerformance() {
    const { data, error } = await supabase.from('employee_performance_summary').select('*').order('total_hours', { ascending: false })
    if (error) throw error
    return data
  },
  async getUserAttendanceSummary(userId: string, startDate?: string, endDate?: string) {
    const { data, error } = await supabase.rpc('get_user_attendance_summary', { p_user_id: userId, p_start_date: startDate || null, p_end_date: endDate || null })
    if (error) throw error
    return data
  },
  async getTeamAttendanceOverview(managerId: string, date?: string) {
    const { data, error } = await supabase.rpc('get_team_attendance_overview', { p_manager_id: managerId, p_date: date || null })
    if (error) throw error
    return data
  }
}

// Departments API
export const departmentsApi = {
  async getAll() {
    const { data, error } = await supabase.from('departments').select('*').order('name')
    if (error) throw error
    return data
  },
  async getById(id: string) {
    const { data, error } = await supabase.from('departments').select('*').eq('id', id).single()
    if (error) throw error
    return data
  },
  async create(department: { name: string; code?: string; description?: string }) {
    const { data, error } = await supabase.from('departments').insert(department).select().single()
    if (error) throw error
    return data
  },
  async update(id: string, updates: any) {
    const { data, error } = await supabase.from('departments').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id).select().single()
    if (error) throw error
    return data
  },
  async delete(id: string) {
    const { error } = await supabase.from('departments').delete().eq('id', id)
    if (error) throw error
  }
}

// Holidays API
export const holidaysApi = {
  async getAll() {
    const { data, error } = await supabase.from('holidays').select('*').order('date')
    if (error) throw error
    return data
  },
  async getByYear(year: number) {
    const { data, error } = await supabase.from('holidays').select('*').gte('date', `${year}-01-01`).lte('date', `${year}-12-31`).order('date')
    if (error) throw error
    return data
  },
  async create(holiday: { name: string; date: string; is_recurring?: boolean; description?: string }) {
    const { data, error } = await supabase.from('holidays').insert(holiday).select().single()
    if (error) throw error
    return data
  },
  async update(id: string, updates: any) {
    const { data, error } = await supabase.from('holidays').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id).select().single()
    if (error) throw error
    return data
  },
  async delete(id: string) {
    const { error } = await supabase.from('holidays').delete().eq('id', id)
    if (error) throw error
  }
}

// Shift Schedules API
export const shiftSchedulesApi = {
  async getAll() {
    const { data, error } = await supabase.from('shift_schedules').select('*').eq('is_active', true).order('name')
    if (error) throw error
    return data
  },
  async getById(id: string) {
    const { data, error } = await supabase.from('shift_schedules').select('*').eq('id', id).single()
    if (error) throw error
    return data
  },
  async create(schedule: { name: string; description?: string; start_time: string; end_time: string; break_duration_minutes?: number }) {
    const { data, error } = await supabase.from('shift_schedules').insert(schedule).select().single()
    if (error) throw error
    return data
  },
  async update(id: string, updates: any) {
    const { data, error } = await supabase.from('shift_schedules').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id).select().single()
    if (error) throw error
    return data
  },
  async delete(id: string) {
    const { error } = await supabase.from('shift_schedules').delete().eq('id', id)
    if (error) throw error
  }
}

// Audit Trail API
export const auditTrailApi = {
  async getAll(filters?: { action?: string; table_name?: string; user_id?: string; limit?: number }) {
    let query = supabase.from('audit_trail').select('*').order('created_at', { ascending: false })
    if (filters?.action) query = query.eq('action', filters.action)
    if (filters?.table_name) query = query.eq('table_name', filters.table_name)
    if (filters?.user_id) query = query.eq('user_id', filters.user_id)
    if (filters?.limit) query = query.limit(filters.limit)
    const { data, error } = await query
    if (error) throw error
    return data
  },
  async getById(id: string) {
    const { data, error } = await supabase.from('audit_trail').select('*').eq('id', id).single()
    if (error) throw error
    return data
  }
}

// System Health API
export const systemHealthApi = {
  async getHealthStatus() {
    const { data, error } = await supabase.rpc('get_system_health')
    if (error) throw error
    return data
  },
  async validateDataIntegrity() {
    const { data, error } = await supabase.rpc('validate_data_integrity')
    if (error) throw error
    return data
  },
  async createBackup(description?: string) {
    const { data, error } = await supabase.rpc('create_backup_snapshot', { p_description: description })
    if (error) throw error
    return data
  }
}

// Announcements API
export const announcementsApi = {
  async getAll() {
    const { data, error } = await supabase.from('announcements').select('*').eq('is_active', true).order('published_at', { ascending: false })
    if (error) throw error
    return data
  },
  async getById(id: string) {
    const { data, error } = await supabase.from('announcements').select('*').eq('id', id).single()
    if (error) throw error
    return data
  },
  async create(announcement: { title: string; content: string; type?: string; priority?: string; target_audience?: string; target_departments?: string[]; target_roles?: string[]; published_at?: string; expires_at?: string }) {
    const { data, error } = await supabase.from('announcements').insert(announcement).select().single()
    if (error) throw error
    return data
  },
  async update(id: string, updates: any) {
    const { data, error } = await supabase.from('announcements').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id).select().single()
    if (error) throw error
    return data
  },
  async delete(id: string) {
    const { error } = await supabase.from('announcements').delete().eq('id', id)
    if (error) throw error
  }
}

// Leave Balance API
export const leaveBalanceApi = {
  async checkBalance(userId: string, leaveType: string) {
    const { data, error } = await supabase.rpc('check_leave_balance', { p_user_id: userId, p_leave_type: leaveType })
    if (error) throw error
    return data
  },
  async getAllBalances(userId: string) {
    const types = ['vacation', 'sick', 'personal']
    const balances: any = {}
    for (const type of types) {
      const result = await this.checkBalance(userId, type)
      balances[type] = result[0]
    }
    return balances
  }
}
