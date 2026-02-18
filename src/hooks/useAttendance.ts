import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

interface AttendanceRecord {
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

export function useAttendance(options: { autoFetch?: boolean } = { autoFetch: true }) {
  const { user } = useAuth()
  const { success, error: showError, warning } = useToast()
  const [loading, setLoading] = useState(true)
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null)
  const [history, setHistory] = useState<AttendanceRecord[]>([])
  const [checkingIn, setCheckingIn] = useState(false)
  const [checkingOut, setCheckingOut] = useState(false)

  const fetchAttendance = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const { data: attendance, error: todayError } = await supabase.from('attendance').select('*').eq('user_id', user.id).gte('check_in', today).order('check_in', { ascending: false }).limit(1).maybeSingle()
      if (todayError) throw todayError
      setTodayAttendance(attendance)
      const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      const { data: historyData, error: historyError } = await supabase.from('attendance').select('*').eq('user_id', user.id).gte('check_in', monthAgo).order('check_in', { ascending: false })
      if (historyError) throw historyError
      setHistory(historyData || [])
    } catch (err) {
      console.error('Error fetching attendance:', err)
      showError('Failed to load attendance', 'Please try refreshing the page')
    } finally {
      setLoading(false)
    }
  }, [user, showError])

  useEffect(() => {
    if (options.autoFetch && user) fetchAttendance()
  }, [options.autoFetch, user, fetchAttendance])

  const checkIn = useCallback(async (notes?: string) => {
    if (!user) return false
    if (todayAttendance && !todayAttendance.check_out) {
      warning('Already checked in', 'You are already checked in for today')
      return false
    }
    setCheckingIn(true)
    try {
      const now = new Date()
      const defaultScheduleStart = new Date(); defaultScheduleStart.setHours(9, 0, 0, 0)
      let status: 'present' | 'late' = now > defaultScheduleStart ? 'late' : 'present'
      if (status === 'late') warning('Late check-in', `You are checking in after ${defaultScheduleStart.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`)
      const { error } = await supabase.from('attendance').insert({ user_id: user.id, check_in: now.toISOString(), status, notes: notes?.trim() || null, check_in_latitude: null, check_in_longitude: null, check_in_accuracy: null, check_in_address: null })
      if (error) {
        const err = error as { code?: string; status?: number; message?: string }
        const isConflict = err.code === '23505' || err.status === 409 || (err.message && /duplicate|unique|conflict/i.test(err.message))
        if (isConflict) { await fetchAttendance(); success('Already checked in', "You're checked in for today."); return true }
        throw error
      }
      success('Checked in successfully', `Time: ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`)
      await fetchAttendance()
      return true
    } catch (err) {
      console.error('Error checking in:', err)
      showError('Check-in failed', 'Please try again')
      return false
    } finally {
      setCheckingIn(false)
    }
  }, [user, todayAttendance, success, warning, showError, fetchAttendance])

  const checkOut = useCallback(async (notes?: string) => {
    if (!user || !todayAttendance) return false
    setCheckingOut(true)
    try {
      const checkOutTime = new Date()
      const checkInTime = new Date(todayAttendance.check_in)
      const workHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60)
      const { error } = await supabase.from('attendance').update({ check_out: checkOutTime.toISOString(), work_hours: Math.round(workHours * 100) / 100, notes: notes?.trim() || todayAttendance.notes, check_out_latitude: null, check_out_longitude: null, check_out_accuracy: null, check_out_address: null }).eq('id', todayAttendance.id)
      if (error) throw error
      success('Checked out successfully', `Total hours: ${workHours.toFixed(2)}`)
      await fetchAttendance()
      return true
    } catch (err) {
      console.error('Error checking out:', err)
      showError('Check-out failed', 'Please try again')
      return false
    } finally {
      setCheckingOut(false)
    }
  }, [user, todayAttendance, success, showError, fetchAttendance])

  return { loading, todayAttendance, history, isCheckedIn: todayAttendance && !todayAttendance.check_out, checkingIn, checkingOut, checkIn, checkOut, refetch: fetchAttendance }
}
