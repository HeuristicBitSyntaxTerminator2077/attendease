export const WORK_HOURS_PER_DAY = 8
export const DEFAULT_WORK_START_HOUR = 9
export const DEFAULT_WORK_START_MINUTE = 0
export const DEFAULT_WORK_END_HOUR = 17
export const DEFAULT_WORK_END_MINUTE = 0

export const LEAVE_BALANCES = {
  vacation: 20,
  sick: 10,
  personal: 5,
  other: 0
} as const

export const LEAVE_TYPES = ['sick', 'vacation', 'personal', 'other'] as const
export type LeaveType = typeof LEAVE_TYPES[number]

export const USER_ROLES = ['employee', 'manager', 'administrator'] as const
export type UserRole = typeof USER_ROLES[number]

export const ATTENDANCE_STATUS = ['present', 'absent', 'late'] as const
export type AttendanceStatus = typeof ATTENDANCE_STATUS[number]

export const LEAVE_REQUEST_STATUS = ['pending', 'approved', 'rejected'] as const
export type LeaveRequestStatus = typeof LEAVE_REQUEST_STATUS[number]

export const NOTIFICATION_TYPES = ['success', 'error', 'warning', 'info'] as const
export type NotificationType = typeof NOTIFICATION_TYPES[number]

export const BREAK_DURATION_MINUTES = 60
export const GRACE_PERIOD_MINUTES = 15
export const MAX_LATE_PER_MONTH = 3

export const DATA_RETENTION_DAYS = {
  ATTENDANCE: 365,
  NOTIFICATIONS: 30
} as const

export const GEOLOCATION_ACCURACY_THRESHOLD_METERS = 1000

export const OVERTIME_THRESHOLD_HOURS = 8
export const OVERTIME_MULTIPLIER = 1.5

export const WORK_DAYS = [1, 2, 3, 4, 5] as const
export const WEEKEND_DAYS = [0, 6] as const
