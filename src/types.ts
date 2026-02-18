// User types
export type UserRole = 'employee' | 'manager' | 'administrator'

export interface User {
  id: string
  email: string
  user_metadata: {
    name: string
    role: UserRole
    department: string
  }
}

// Attendance types
export interface AttendanceRecord {
  id: string
  user_id: string
  check_in: string
  check_out?: string
  work_hours?: number
  status: 'present' | 'absent' | 'late'
  notes?: string
  created_at: string
  updated_at: string
}

export interface AttendanceStats {
  totalRecords: number
  totalHours: number
  avgHoursPerDay: number
  onTimeRate: number
  present: number
  late: number
  absent: number
}

// Leave types
export type LeaveType = 'sick' | 'vacation' | 'personal' | 'other'
export type LeaveStatus = 'pending' | 'approved' | 'rejected'

export interface LeaveRequest {
  id: string
  user_id: string
  start_date: string
  end_date: string
  leave_type: LeaveType
  reason: string
  status: LeaveStatus
  approved_by?: string
  created_at: string
  updated_at: string
  user_name?: string
  user_department?: string
}

export interface LeaveBalance {
  vacation: { total: number; used: number; remaining: number }
  sick: { total: number; used: number; remaining: number }
  personal: { total: number; used: number; remaining: number }
}

// Team types
export interface TeamMember {
  id: string
  user_id: string
  name: string
  email: string
  role: UserRole
  department: string
  status: 'active' | 'inactive'
  joined_at: string
  todayStatus?: 'present' | 'absent' | 'late' | 'not_checked_in' | 'on_leave'
  checkInTime?: string
  workHoursToday?: number
}

export interface TeamStats {
  total: number
  present: number
  absent: number
  late: number
  onLeave: number
}

// Schedule types
export interface Schedule {
  id: string
  name: string
  start_time: string
  end_time: string
  break_duration: number
  work_days: number[]
  created_at: string
  updated_at: string
}

// Settings types
export interface SystemSettings {
  companyName: string
  timezone: string
  dateFormat: string
  workStartTime: string
  workEndTime: string
  lateThresholdMinutes: number
  breakDuration: number
  workDays: number[]
  annualVacationDays: number
  sickLeaveDays: number
  personalDays: number
  carryOverLimit: number
  emailNotifications: boolean
  lateAlerts: boolean
  leaveRequestAlerts: boolean
  weeklyReports: boolean
  overtimeEnabled: boolean
  overtimeThreshold: number
  overtimeMultiplier: number
}

// Database types for Supabase
export interface Database {
  public: {
    Tables: {
      attendance: {
        Row: AttendanceRecord
        Insert: Omit<AttendanceRecord, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string }
        Update: Partial<Omit<AttendanceRecord, 'id' | 'created_at'>>
      }
      schedules: {
        Row: Schedule
        Insert: Omit<Schedule, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string }
        Update: Partial<Omit<Schedule, 'id' | 'created_at'>>
      }
      leave_requests: {
        Row: LeaveRequest
        Insert: Omit<LeaveRequest, 'id' | 'created_at' | 'updated_at' | 'user_name' | 'user_department'> & { id?: string; created_at?: string; updated_at?: string }
        Update: Partial<Omit<LeaveRequest, 'id' | 'created_at' | 'user_name' | 'user_department'>>
      }
    }
  }
}

// Report types
export interface DailyStats {
  date: string
  present: number
  late: number
  absent: number
  totalHours: number
}

export interface ReportData {
  dailyStats: DailyStats[]
  statusCounts: { present: number; late: number; absent: number }
  hourlyDistribution: { hour: string; count: number }[]
  weeklyHours: { week: string; hours: number; days: number }[]
  summary: AttendanceStats
}

// Toast types
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
}

export interface TableColumn<T> {
  key: keyof T | string
  header: string
  render?: (item: T) => React.ReactNode
  sortable?: boolean
  className?: string
}
