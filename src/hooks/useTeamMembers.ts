import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

interface TeamMember {
  id: string
  user_id: string
  name: string
  email: string
  role: string
  department: string
  status: 'active' | 'inactive'
  joined_at: string
  todayStatus?: 'present' | 'absent' | 'late' | 'not_checked_in' | 'on_leave'
  checkInTime?: string
  workHoursToday?: number
}

interface TeamStats {
  total: number
  present: number
  absent: number
  late: number
  onLeave: number
}

export function useTeamMembers() {
  const { user } = useAuth()
  const { error: showError } = useToast()
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState<TeamMember[]>([])
  const [userRole, setUserRole] = useState<'employee' | 'manager' | 'administrator' | null>(null)
  const [stats, setStats] = useState<TeamStats>({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    onLeave: 0
  })

  const fetchTeamMembers = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }

    // Fetch user's role from user_profiles table (more reliable than auth metadata)
    const { data: userProfile, error: profileError } = await supabase
      .from('user_profiles')
      .select(`
        role_id,
        roles (
          name
        )
      `)
      .eq('user_id', user.id)
      .single()

    let currentUserRole: 'employee' | 'manager' | 'administrator' | null = null

    if (!profileError && userProfile) {
      currentUserRole = userProfile.roles?.name as 'employee' | 'manager' | 'administrator' || null
      console.log('[DEBUG] User role from database:', currentUserRole)
    } else {
      // Fallback to auth metadata if database query fails
      currentUserRole = user.user_metadata?.role as 'employee' | 'manager' | 'administrator' || null
      console.log('[DEBUG] User role from auth metadata (fallback):', currentUserRole)
      console.log('[ERROR] Failed to fetch user profile:', profileError)
    }

    setUserRole(currentUserRole)

    if (currentUserRole !== 'manager' && currentUserRole !== 'administrator') {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const today = new Date().toISOString().split('T')[0]

      // Get all attendance records for today
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select('*')
        .gte('check_in', today)

      if (attendanceError) throw attendanceError

      // Get all leave requests for today
      const { data: leaveData, error: leaveError } = await supabase
        .from('leave_requests')
        .select('*')
        .eq('status', 'approved')
        .lte('start_date', today)
        .gte('end_date', today)

      if (leaveError) throw leaveError

      // Create a map of user attendance
      const attendanceMap = new Map()
      attendanceData?.forEach(record => {
        attendanceMap.set(record.user_id, record)
      })

      // Create a set of users on leave
      const onLeaveSet = new Set(leaveData?.map(l => l.user_id) || [])

      // Fetch real team members from user_profiles table
      let query = supabase
        .from('user_profiles')
        .select('*')

      // For managers, fetch their team members
      if (currentUserRole === 'manager') {
        // Get the manager's profile ID first
        const { data: myProfile } = await supabase
          .from('user_profiles')
          .select('id')
          .eq('user_id', user.id)
          .single()

        if (myProfile) {
          query = query.eq('manager_id', myProfile.id)
        }
      }
      // For administrators, fetch all team members
      else if (currentUserRole === 'administrator') {
        query = query.neq('user_id', user.id)
      }

      const { data: profilesData, error: profilesError } = await query

      if (profilesError) throw profilesError

      // Fetch roles to map role_id to role name
      const { data: rolesData } = await supabase
        .from('roles')
        .select('*')

      const roleMap = new Map()
      rolesData?.forEach(role => {
        roleMap.set(role.id, role.name)
      })

      // Build team members list using user_profiles data
      const teamMembers: TeamMember[] = (profilesData || []).map(profile => {
        return {
          id: profile.id,
          user_id: profile.user_id,
          name: `${profile.first_name} ${profile.last_name}`.trim() || 'Unknown',
          email: 'employee@company.com', // Cannot fetch email from client-side, using placeholder
          role: roleMap.get(profile.role_id) || 'employee',
          department: profile.department || 'N/A',
          status: profile.is_active ? 'active' as const : 'inactive' as const,
          joined_at: profile.created_at
        }
      })

      // Enrich with attendance status
      const enrichedMembers = teamMembers.map(member => {
        const attendance = attendanceMap.get(member.user_id)
        const isOnLeave = onLeaveSet.has(member.user_id)

        let todayStatus: TeamMember['todayStatus'] = 'not_checked_in'
        if (isOnLeave) {
          todayStatus = 'on_leave'
        } else if (attendance) {
          todayStatus = attendance.status
        }

        return {
          ...member,
          todayStatus,
          checkInTime: attendance?.check_in,
          workHoursToday: attendance?.work_hours
        }
      })

      setMembers(enrichedMembers)

      // Calculate stats
      const newStats: TeamStats = {
        total: enrichedMembers.length,
        present: enrichedMembers.filter(m => m.todayStatus === 'present').length,
        absent: enrichedMembers.filter(m => m.todayStatus === 'not_checked_in' || m.todayStatus === 'absent').length,
        late: enrichedMembers.filter(m => m.todayStatus === 'late').length,
        onLeave: enrichedMembers.filter(m => m.todayStatus === 'on_leave').length
      }
      setStats(newStats)
    } catch (err) {
      console.error('Error fetching team members:', err)
      showError('Failed to load team', 'Please try refreshing the page')
    } finally {
      setLoading(false)
    }
  }, [user, showError])

  useEffect(() => {
    fetchTeamMembers()
  }, [fetchTeamMembers])

  return {
    loading,
    members,
    stats,
    refetch: fetchTeamMembers
  }
}
