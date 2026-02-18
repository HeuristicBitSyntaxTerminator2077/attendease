import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { LEAVE_BALANCES } from '../constants'

interface LeaveRequest {
  id: string
  user_id: string
  start_date: string
  end_date: string
  leave_type: 'sick' | 'vacation' | 'personal' | 'other'
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  approved_by?: string
  created_at: string
  updated_at: string
  user_name?: string
  user_department?: string
}

interface LeaveBalance {
  vacation: { total: number; used: number; remaining: number }
  sick: { total: number; used: number; remaining: number }
  personal: { total: number; used: number; remaining: number }
}

export function useLeaveRequests() {
  const { user } = useAuth()
  const { success, error: showError } = useToast()
  const [loading, setLoading] = useState(true)
  const [requests, setRequests] = useState<LeaveRequest[]>([])
  const [teamRequests, setTeamRequests] = useState<LeaveRequest[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [balance, setBalance] = useState<LeaveBalance>({ vacation: { total: 20, used: 0, remaining: 20 }, sick: { total: 10, used: 0, remaining: 10 }, personal: { total: 5, used: 0, remaining: 5 } })

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start)
    const endDate = new Date(end)
    return Math.ceil(Math.abs(endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
  }

  const fetchRequests = useCallback(async () => {
    if (!user) { setLoading(false); return }
    setLoading(true)
    try {
      const { data: { user: refreshedUser } } = await supabase.auth.getUser()
      const currentUser = refreshedUser || user
      const { data: userProfile, error: profileError } = await supabase.from('user_profiles').select('role_id, roles (name)').eq('user_id', currentUser.id).single()
      let currentUserRole: 'employee' | 'manager' | 'administrator' | null = !profileError && userProfile ? (userProfile.roles as any)?.name : currentUser.user_metadata?.role
      const { data: ownRequests, error: ownError } = await supabase.from('leave_requests').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false })
      if (ownError) throw ownError
      const requestsWithInfo = (ownRequests || []).map(req => ({ ...req, user_name: currentUser.user_metadata?.name || 'You', user_department: currentUser.user_metadata?.department || 'N/A' }))
      setRequests(requestsWithInfo)
      const approvedRequests = requestsWithInfo.filter(r => r.status === 'approved')
      const usedDays = { vacation: 0, sick: 0, personal: 0, other: 0 }
      approvedRequests.forEach(req => {
        const days = calculateDays(req.start_date, req.end_date)
        if (req.leave_type in usedDays) usedDays[req.leave_type as keyof typeof usedDays] += days
      })
      setBalance({
        vacation: { total: LEAVE_BALANCES.vacation, used: usedDays.vacation, remaining: LEAVE_BALANCES.vacation - usedDays.vacation },
        sick: { total: LEAVE_BALANCES.sick, used: usedDays.sick, remaining: LEAVE_BALANCES.sick - usedDays.sick },
        personal: { total: LEAVE_BALANCES.personal, used: usedDays.personal, remaining: LEAVE_BALANCES.personal - usedDays.personal }
      })
      if (currentUserRole === 'manager') {
        try {
          const { data: managerProfile } = await supabase.from('user_profiles').select('id, department').eq('user_id', currentUser.id).single()
          let teamUserIds: string[] = []
          const profileMap = new Map<string, { name: string; department: string }>()
          if (managerProfile?.id) {
            const { data: directReports } = await supabase.from('user_profiles').select('user_id, first_name, last_name, department').eq('manager_id', managerProfile.id)
            ;(directReports || []).forEach(p => {
              teamUserIds.push(p.user_id)
              profileMap.set(p.user_id, { name: `${p.first_name} ${p.last_name}`.trim(), department: p.department || 'N/A' })
            })
            if (teamUserIds.length === 0 && managerProfile.department) {
              const { data: deptProfiles } = await supabase.from('user_profiles').select('user_id, first_name, last_name, department').eq('department', managerProfile.department).neq('user_id', currentUser.id)
              ;(deptProfiles || []).forEach(p => {
                teamUserIds.push(p.user_id)
                profileMap.set(p.user_id, { name: `${p.first_name} ${p.last_name}`.trim(), department: p.department || 'N/A' })
              })
            }
          }
          if (teamUserIds.length === 0) setTeamRequests([])
          else {
            const { data: leaveData } = await supabase.from('leave_requests').select('*').in('user_id', teamUserIds).order('created_at', { ascending: false })
            setTeamRequests((leaveData || []).map(req => ({ ...req, user_name: profileMap.get(req.user_id)?.name || 'Unknown', user_department: profileMap.get(req.user_id)?.department || 'N/A' })))
          }
        } catch { showError('Failed to load team requests', 'Please try refreshing the page') }
      }
    } finally { setLoading(false) }
  }, [user, showError])

  useEffect(() => { fetchRequests() }, [fetchRequests])

  const submitRequest = useCallback(async (data: { start_date: string; end_date: string; leave_type: 'sick' | 'vacation' | 'personal' | 'other'; reason: string }) => {
    if (!user) return false
    if (new Date(data.end_date) < new Date(data.start_date)) { showError('Invalid dates', 'End date must be after start date'); return false }
    const days = calculateDays(data.start_date, data.end_date)
    if (data.leave_type !== 'other') {
      const typeBalance = balance[data.leave_type as keyof LeaveBalance]
      if (days > typeBalance.remaining) { showError('Insufficient balance', `You only have ${typeBalance.remaining} ${data.leave_type} days remaining`); return false }
    }
    setSubmitting(true)
    try {
      const { error } = await supabase.from('leave_requests').insert({ user_id: user.id, ...data })
      if (error) throw error
      success('Leave request submitted', 'Your request is pending approval')
      await fetchRequests()
      return true
    } catch {
      showError('Failed to submit request', 'Please try again')
      return false
    } finally { setSubmitting(false) }
  }, [user, balance, success, showError, fetchRequests])

  const approveRequest = useCallback(async (requestId: string) => {
    if (!user) return false
    try {
      const { error } = await supabase.from('leave_requests').update({ status: 'approved', approved_by: user.id }).eq('id', requestId)
      if (error) throw error
      success('Leave approved', 'The request has been approved')
      await fetchRequests()
      return true
    } catch { showError('Failed to approve', 'Please try again'); return false }
  }, [user, success, showError, fetchRequests])

  const rejectRequest = useCallback(async (requestId: string) => {
    if (!user) return false
    try {
      const { error } = await supabase.from('leave_requests').update({ status: 'rejected', approved_by: user.id }).eq('id', requestId)
      if (error) throw error
      success('Leave rejected', 'The request has been rejected')
      await fetchRequests()
      return true
    } catch { showError('Failed to reject', 'Please try again'); return false }
  }, [user, success, showError, fetchRequests])

  const cancelRequest = useCallback(async (requestId: string) => {
    if (!user) return false
    try {
      const { error } = await supabase.from('leave_requests').delete().eq('id', requestId).eq('user_id', user.id).eq('status', 'pending')
      if (error) throw error
      success('Request cancelled', 'Your leave request has been cancelled')
      await fetchRequests()
      return true
    } catch { showError('Failed to cancel', 'Please try again'); return false }
  }, [user, success, showError, fetchRequests])

  return { loading, requests, teamRequests, balance, submitting, submitRequest, approveRequest, rejectRequest, cancelRequest, refetch: fetchRequests }
}
