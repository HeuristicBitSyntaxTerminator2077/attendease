import { formatTime } from './utils'
import { WORK_HOURS_PER_DAY, DEFAULT_WORK_START_HOUR, DEFAULT_WORK_START_MINUTE } from '../constants'

export interface CheckInResult { success: boolean; status: 'present' | 'late'; checkInTime: Date; isLate: boolean }
export interface CheckOutResult { success: boolean; totalHours: number; overtimeHours: number }

export function checkInUser(): CheckInResult {
  const now = new Date()
  const defaultScheduleStart = new Date()
  defaultScheduleStart.setHours(DEFAULT_WORK_START_HOUR, DEFAULT_WORK_START_MINUTE, 0, 0)
  let status: 'present' | 'late' = 'present'
  let isLate = false
  if (now > defaultScheduleStart) { status = 'late'; isLate = true }
  return { success: true, status, checkInTime: now, isLate }
}

export function checkOutUser(checkInTime: Date): CheckOutResult {
  const checkOutTime = new Date()
  const workHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60)
  const overtime = Math.max(0, workHours - WORK_HOURS_PER_DAY)
  return { success: true, totalHours: Math.round(workHours * 100) / 100, overtimeHours: Math.round(overtime * 100) / 100 }
}

export function getAttendanceStatus(checkIn: Date | null, checkOut: Date | null): 'not_started' | 'working' | 'complete' {
  if (!checkIn) return 'not_started'
  if (checkIn && !checkOut) return 'working'
  return 'complete'
}

export function formatAttendanceTime(time: string | null | undefined): string {
  if (!time) return 'Not checked in'
  return formatTime(time)
}
