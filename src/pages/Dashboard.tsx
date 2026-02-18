import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { supabase } from '../lib/supabase'
import { 
  Clock, 
  TrendingUp, 
  Calendar, 
  CheckCircle, 
  AlertCircle,
  ArrowRight,
  Timer,
  UserCheck,
  CalendarClock,
  Settings,
  Users
} from 'lucide-react'
import { formatTime, formatDuration, calculateOvertime } from '../lib/enhancedUtils'

// Spring presets for fluid, jaw-dropping motion
const spring = {
  snappy: { type: 'spring' as const, stiffness: 400, damping: 28 },
  bouncy: { type: 'spring' as const, stiffness: 280, damping: 20 },
  smooth: { type: 'spring' as const, stiffness: 120, damping: 14 },
  gentle: { type: 'spring' as const, stiffness: 200, damping: 22 },
}

// Page-level choreography: staggered sections with distinct entrances
const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
}

const headerVariants = {
  hidden: { opacity: 0, y: -20, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: spring.bouncy,
  },
}

// Hero card: scale + fade with slight overshoot; feels like it "lands"
const heroCardVariants = {
  hidden: { opacity: 0, scale: 0.88 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { ...spring.bouncy, delay: 0.02 },
  },
}

// Stats / content cards: rise from below with spring
const statsContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.055, delayChildren: 0.03 },
  },
}

const statCardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: spring.snappy,
  },
}

// Quick links: slide in from the right with stagger
const linksContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.02 },
  },
}

const linkCardVariants = {
  hidden: { opacity: 0, x: 24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: spring.gentle,
  },
}

// Interactive card hover/tap: lift + shadow + spring (no duration tweens)
const cardHover = {
  scale: 1.03,
  y: -8,
  boxShadow: '0 24px 48px -12px rgba(0,0,0,0.15), 0 12px 24px -8px rgba(0,0,0,0.08)',
  transition: spring.snappy,
}

const cardTap = {
  scale: 0.98,
  transition: { type: 'spring' as const, stiffness: 500, damping: 30 },
}

// Hero icon: pop-in with a tiny overshoot
const heroIconVariants = {
  hidden: { opacity: 0, scale: 0.5 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { ...spring.bouncy, delay: 0.15 },
  },
}

export function Dashboard() {
  const { user } = useAuth()
  const { success, error: showError, warning } = useToast()
  const [loading, setLoading] = useState(true)
  const [todayAttendance, setTodayAttendance] = useState<any>(null)
  const [weekStats, setWeekStats] = useState<any>(null)
  const [pendingLeaves, setPendingLeaves] = useState<any[]>([])
  const [showCheckInDialog, setShowCheckInDialog] = useState(false)
  const [showCheckOutDialog, setShowCheckOutDialog] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (user) {
      fetchDashboardData()
    }
  }, [user])

  const fetchDashboardData = async () => {
    setLoading(true)
    const userRole = user?.user_metadata?.role

    try {
      const today = new Date().toISOString().split('T')[0]
      
      // Get today's attendance
      const { data: attendance } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user?.id)
        .gte('check_in', today)
        .order('check_in', { ascending: false })
        .limit(1)
        .maybeSingle()

      setTodayAttendance(attendance)

      // Get week stats for current user
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      const { data: userWeekStats } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user?.id)
        .gte('check_in', weekAgo)

      // Calculate total hours this week
      const totalHours = userWeekStats?.reduce((sum, record) => sum + (record.work_hours || 0), 0) || 0
      const daysWorked = userWeekStats?.length || 0

      if (userRole === 'administrator' || userRole === 'manager') {
        // Get all attendance for today (for admin/manager stats)
        const { data: allTodayAttendance } = await supabase
          .from('attendance')
          .select('status')
          .gte('check_in', today)

        const stats = {
          present: allTodayAttendance?.filter(a => a.status === 'present').length || 0,
          late: allTodayAttendance?.filter(a => a.status === 'late').length || 0,
          absent: 0, // Would need employee count to calculate
          totalHours,
          daysWorked
        }
        setWeekStats(stats)

        // Get pending leave requests
        const { data: leaves } = await supabase
          .from('leave_requests')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(5)

        setPendingLeaves(leaves || [])
      } else {
        setWeekStats({ totalHours, daysWorked })
      }
    } catch (error) {
      showError('Failed to load dashboard', 'Please refresh the page')
    } finally {
      setLoading(false)
    }
  }

  const handleCheckIn = async () => {
    setProcessing(true)
    try {
      const now = new Date()
      const scheduleStart = new Date()
      scheduleStart.setHours(9, 0, 0, 0)
      
      let status: 'present' | 'late' = 'present'
      if (now > scheduleStart) {
        status = 'late'
        warning('Late check-in', 'You are checking in after 9:00 AM')
      }

      const { error } = await supabase
        .from('attendance')
        .insert({
          user_id: user?.id,
          check_in: now.toISOString(),
          status,
          // Explicitly set geolocation fields to NULL to avoid constraint violations
          check_in_latitude: null,
          check_in_longitude: null,
          check_in_accuracy: null,
          check_in_address: null
        })

      if (error) throw error
      
      success('Checked in successfully', `Time: ${formatTime(now)}`)
      setShowCheckInDialog(false)
      fetchDashboardData()
    } catch (error) {
      showError('Check-in failed', 'Please try again')
    } finally {
      setProcessing(false)
    }
  }

  const handleCheckOut = async () => {
    if (!todayAttendance) return

    setProcessing(true)
    try {
      const checkOut = new Date()
      const checkIn = new Date(todayAttendance.check_in)
      const workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60)
      
      // Calculate overtime
      const overtimeResult = calculateOvertime(workHours, 8) // Assuming 8-hour workday
      
      const { error } = await supabase
        .from('attendance')
        .update({
          check_out: checkOut.toISOString(),
          work_hours: Math.round(workHours * 100) / 100,
          overtime_hours: overtimeResult.overtimeHours > 0 ? overtimeResult.overtimeHours : null,
          // Explicitly set geolocation fields to NULL to avoid constraint violations
          check_out_latitude: null,
          check_out_longitude: null,
          check_out_accuracy: null,
          check_out_address: null
        })
        .eq('id', todayAttendance.id)
      
      if (error) throw error
      
      const message = `Total hours: ${formatDuration(workHours)}${overtimeResult.overtimeHours > 0 ? ` • Overtime: ${formatDuration(overtimeResult.overtimeHours)}` : ''}`
      success('Checked out successfully', message)
      setShowCheckOutDialog(false)
      fetchDashboardData()
    } catch (error) {
      showError('Check-out failed', 'Please try again')
    } finally {
      setProcessing(false)
    }
  }

  const userRole = user?.user_metadata?.role
  const isAdmin = userRole === 'administrator'
  const isCheckedIn = todayAttendance && !todayAttendance.check_out
  const isCheckedOut = todayAttendance && todayAttendance.check_out

  // Calculate elapsed time if checked in
  let elapsedTime = ''
  if (isCheckedIn) {
    const checkIn = new Date(todayAttendance.check_in)
    const elapsed = (currentTime.getTime() - checkIn.getTime()) / (1000 * 60 * 60)
    elapsedTime = formatDuration(elapsed)
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <motion.div
          className="h-8 bg-gray-200 rounded-lg w-64"
          animate={{ opacity: [0.35, 0.7] }}
          transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <motion.div
              key={i}
              className="h-32 bg-gray-200 rounded-xl"
              animate={{ opacity: [0.35, 0.7] }}
              transition={{ repeat: Infinity, duration: 1.4, delay: i * 0.1, ease: 'easeInOut' }}
            />
          ))}
        </div>
        <motion.div
          className="h-64 bg-gray-200 rounded-xl"
          animate={{ opacity: [0.35, 0.7] }}
          transition={{ repeat: Infinity, duration: 1.4, delay: 0.2, ease: 'easeInOut' }}
        />
      </div>
    )
  }

  return (
    <motion.div
      className="min-h-0 dashboard-dots rounded-3xl"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="p-4 sm:p-6 space-y-6">
      {/* Welcome Header — blur-fade style: title then subtitle with delay */}
      <motion.div
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        variants={headerVariants}
      >
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Good {currentTime.getHours() < 12 ? 'morning' : currentTime.getHours() < 17 ? 'afternoon' : 'evening'}, {user?.user_metadata?.name?.split(' ')[0]}!
          </h2>
          <motion.p
            className="text-gray-600 text-sm sm:text-base mt-0.5"
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ delay: 0.12, ...spring.gentle }}
          >
            {isAdmin ? 'System overview — use Team and Reports for details.' : "Here's your attendance overview for today."}
          </motion.p>
        </div>
        <div className="text-right">
          <p className="text-2xl sm:text-3xl font-bold text-gray-900 font-mono tabular-nums">
            {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <motion.p
            className="text-sm text-gray-500 mt-0.5"
            initial={{ opacity: 0, filter: 'blur(4px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ delay: 0.18, ...spring.gentle }}
          >
            {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </motion.p>
        </div>
      </motion.div>

      {/* Quick Actions Card — only for employee/manager; admin sees System overview */}
      {!isAdmin && (
        <motion.div
          variants={heroCardVariants}
          className="shine-border rounded-2xl overflow-visible"
        >
          <div className="card bg-gradient-to-r from-primary-600 to-primary-700 text-white overflow-hidden relative rounded-2xl">
          {/* Shine sweep: diagonal pass on load */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.01 }}
          >
            <motion.div
              className="absolute inset-0 w-[80%] -left-[80%] bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-12deg]"
              initial={{ x: 0 }}
              animate={{ x: '200%' }}
              transition={{ type: 'spring', stiffness: 60, damping: 20, delay: 0.25 }}
            />
          </motion.div>
          <div className="card-body relative z-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <motion.div
                  variants={heroIconVariants}
                  className="h-14 w-14 sm:h-16 sm:w-16 bg-white/20 rounded-2xl flex items-center justify-center"
                >
                  {isCheckedIn ? (
                    <Timer className="h-7 w-7 sm:h-8 sm:w-8" />
                  ) : isCheckedOut ? (
                    <CheckCircle className="h-7 w-7 sm:h-8 sm:w-8" />
                  ) : (
                    <Clock className="h-7 w-7 sm:h-8 sm:w-8" />
                  )}
                </motion.div>
                <div>
                  <h3 className="text-base sm:text-lg font-semibold">
                    {isCheckedIn ? 'Currently Working' : isCheckedOut ? 'Day Complete' : 'Ready to Start?'}
                  </h3>
                  <p className="text-primary-100 text-sm">
                    {isCheckedIn 
                      ? `Checked in at ${formatTime(todayAttendance.check_in)} • ${elapsedTime} elapsed`
                      : isCheckedOut 
                      ? `Worked ${formatDuration(todayAttendance.work_hours)} today`
                      : 'Check in to start tracking your time'}
                  </p>
                </div>
              </div>
              <div className="min-h-[44px] flex items-center">
                {!todayAttendance ? (
                  <button
                    onClick={() => setShowCheckInDialog(true)}
                    className="bg-white text-primary-700 hover:bg-primary-50 px-5 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2 min-h-[44px]"
                  >
                    <CheckCircle className="h-5 w-5" />
                    Check In Now
                  </button>
                ) : isCheckedIn ? (
                  <button
                    onClick={() => setShowCheckOutDialog(true)}
                    className="bg-white/20 hover:bg-white/30 px-5 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2 min-h-[44px]"
                  >
                    <Clock className="h-5 w-5" />
                    Check Out
                  </button>
                ) : (
                  <div className="text-primary-100 text-sm">See you tomorrow!</div>
                )}
              </div>
            </div>
          </div>
          </div>
        </motion.div>
      )}

      {isAdmin && (
        <motion.div
          variants={heroCardVariants}
          className="shine-border rounded-2xl overflow-visible"
        >
          <div className="card bg-gradient-to-r from-slate-600 to-slate-700 text-white overflow-hidden relative rounded-2xl">
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.01 }}
          >
            <motion.div
              className="absolute inset-0 w-[80%] -left-[80%] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-12deg]"
              initial={{ x: 0 }}
              animate={{ x: '200%' }}
              transition={{ type: 'spring', stiffness: 60, damping: 20, delay: 0.25 }}
            />
          </motion.div>
          <div className="card-body flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <motion.div
                variants={heroIconVariants}
                className="h-14 w-14 sm:h-16 sm:w-16 bg-white/20 rounded-2xl flex items-center justify-center"
              >
                <Settings className="h-7 w-7 sm:h-8 sm:w-8" />
              </motion.div>
              <div>
                <h3 className="text-base sm:text-lg font-semibold">System overview</h3>
                <p className="text-slate-200 text-sm">View team attendance, reports, and manage settings. Check-in and leave are for employees and managers only.</p>
              </div>
            </div>
          </div>
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
        variants={statsContainerVariants}
      >
        {isAdmin ? (
          <>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className="rounded-xl flex items-center justify-center size-12 border border-success-200 bg-success-50">
                    <UserCheck className="h-6 w-6 text-success-600" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">{weekStats?.present ?? 0}</p>
                    <p className="text-sm text-gray-500">Present today</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className="rounded-xl flex items-center justify-center size-12 border border-warning-200 bg-warning-50">
                    <AlertCircle className="h-6 w-6 text-warning-600" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">{weekStats?.late ?? 0}</p>
                    <p className="text-sm text-gray-500">Late today</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className="rounded-xl flex items-center justify-center size-12 border border-primary-200 bg-primary-50">
                    <CalendarClock className="h-6 w-6 text-primary-600" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">{pendingLeaves?.length ?? 0}</p>
                    <p className="text-sm text-gray-500">Pending leave requests</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
            <motion.div variants={statCardVariants}>
              <Link to="/team">
                <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-4">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-primary-200 bg-primary-50">
                      <Users className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="space-y-0.5 flex-1">
                      <p className="text-lg font-bold tracking-tight text-gray-900">View all</p>
                      <p className="text-sm text-gray-500">Team</p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-primary-500" />
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          </>
        ) : (
          <>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className={`rounded-xl flex items-center justify-center size-12 border ${
                    isCheckedOut ? 'border-success-200 bg-success-50' : isCheckedIn ? 'border-primary-200 bg-primary-50' : 'border-gray-200 bg-gray-50'
                  }`}>
                    {isCheckedOut ? <CheckCircle className="h-6 w-6 text-success-600" /> : isCheckedIn ? <Timer className="h-6 w-6 text-primary-600" /> : <Clock className="h-6 w-6 text-gray-400" />}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">
                      {isCheckedOut ? 'Complete' : isCheckedIn ? 'Working' : 'Not Started'}
                    </p>
                    <p className="text-sm text-gray-500">Today&apos;s Status</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className="rounded-xl flex items-center justify-center size-12 border border-primary-200 bg-primary-50">
                    <Clock className="h-6 w-6 text-primary-600" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">
                      {todayAttendance?.work_hours ? formatDuration(todayAttendance.work_hours) : isCheckedIn ? elapsedTime : '0h'}
                    </p>
                    <p className="text-sm text-gray-500">Hours Today</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className="rounded-xl flex items-center justify-center size-12 border border-success-200 bg-success-50">
                    <TrendingUp className="h-6 w-6 text-success-600" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">{weekStats?.totalHours ? formatDuration(weekStats.totalHours) : '0h'}</p>
                    <p className="text-sm text-gray-500">This Week</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
            <motion.div variants={statCardVariants}>
              <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
                <div className="card-body flex flex-col gap-4">
                  <div className="rounded-xl flex items-center justify-center size-12 border border-warning-200 bg-warning-50">
                    <Calendar className="h-6 w-6 text-warning-600" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-2xl font-bold tracking-tight text-gray-900">{weekStats?.daysWorked ?? 0} days</p>
                    <p className="text-sm text-gray-500">Days Worked</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </motion.div>

      {/* Manager/Admin Section — Team Overview & Pending Leaves */}
      {(userRole === 'manager' || userRole === 'administrator') && (
        <motion.div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6" variants={statsContainerVariants}>
          <motion.div variants={statCardVariants}>
            <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
              <div className="card-header flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Team Overview</h3>
                <Link to="/team" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                  View All <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-success-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <UserCheck className="h-8 w-8 text-success-600" />
                      <div>
                        <p className="text-2xl font-bold text-success-700">{weekStats?.present ?? 0}</p>
                        <p className="text-sm text-success-600">Present</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-warning-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="h-8 w-8 text-warning-600" />
                      <div>
                        <p className="text-2xl font-bold text-warning-700">{weekStats?.late ?? 0}</p>
                        <p className="text-sm text-warning-600">Late</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
          <motion.div variants={statCardVariants}>
            <motion.div className="card h-full" whileHover={cardHover} whileTap={cardTap}>
              <div className="card-header flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Pending Leave Requests</h3>
                {userRole === 'manager' ? (
                  <Link to="/leave" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                    Manage <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link to="/team" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                    View in Team <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
              <div className="card-body">
                {pendingLeaves.length === 0 ? (
                  <div className="text-center py-6">
                    <CalendarClock className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">No pending requests</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingLeaves.slice(0, 3).map((leave) => (
                      <div key={leave.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <p className="font-medium text-gray-900 text-sm">
                            {new Date(leave.start_date).toLocaleDateString()} - {new Date(leave.end_date).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-gray-500 capitalize">{leave.leave_type} leave</p>
                        </div>
                        <span className="badge-warning">Pending</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}

      {/* Quick Links — admin: Team, Reports, Settings; employee/manager: Attendance, Leave, Reports */}
      <motion.div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4" variants={linksContainerVariants}>
        {isAdmin ? (
          <>
            <motion.div variants={linkCardVariants}>
              <Link to="/team">
                <motion.div className="card h-full min-h-[88px]" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-3">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-primary-200 bg-primary-50">
                      <Users className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div>
                        <h4 className="font-semibold text-gray-900">Team</h4>
                        <p className="text-sm text-gray-500 truncate">View all team members</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
            <motion.div variants={linkCardVariants}>
              <Link to="/reports">
                <motion.div className="card h-full min-h-[88px]" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-3">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-warning-200 bg-warning-50">
                      <TrendingUp className="h-6 w-6 text-warning-600" />
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div>
                        <h4 className="font-semibold text-gray-900">Reports</h4>
                        <p className="text-sm text-gray-500 truncate">Analyze attendance data</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
            <motion.div variants={linkCardVariants}>
              <Link to="/settings">
                <motion.div className="card h-full min-h-[88px]" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-3">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-slate-200 bg-slate-50">
                      <Settings className="h-6 w-6 text-slate-600" />
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div>
                        <h4 className="font-semibold text-gray-900">Settings</h4>
                        <p className="text-sm text-gray-500 truncate">System configuration</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          </>
        ) : (
          <>
            <motion.div variants={linkCardVariants}>
              <Link to="/attendance">
                <motion.div className="card h-full min-h-[88px]" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-3">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-primary-200 bg-primary-50">
                      <Clock className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div>
                        <h4 className="font-semibold text-gray-900">Attendance History</h4>
                        <p className="text-sm text-gray-500 truncate">View your attendance records</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
            <motion.div variants={linkCardVariants}>
              <Link to="/leave">
                <motion.div className="card h-full min-h-[88px]" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-3">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-success-200 bg-success-50">
                      <Calendar className="h-6 w-6 text-success-600" />
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div>
                        <h4 className="font-semibold text-gray-900">Request Leave</h4>
                        <p className="text-sm text-gray-500 truncate">Submit time off requests</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
            <motion.div variants={linkCardVariants}>
              <Link to="/reports">
                <motion.div className="card h-full min-h-[88px]" whileHover={cardHover} whileTap={cardTap}>
                  <div className="card-body flex flex-col gap-3">
                    <div className="rounded-xl flex items-center justify-center size-12 border border-warning-200 bg-warning-50">
                      <TrendingUp className="h-6 w-6 text-warning-600" />
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div>
                        <h4 className="font-semibold text-gray-900">View Reports</h4>
                        <p className="text-sm text-gray-500 truncate">Analyze attendance data</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          </>
        )}
      </motion.div>

      {/* Confirmation Dialogs — only for employee/manager */}
      {!isAdmin && (
        <>
          <ConfirmDialog
            isOpen={showCheckInDialog}
            onClose={() => setShowCheckInDialog(false)}
            onConfirm={handleCheckIn}
            title="Check In"
            message={`Are you sure you want to check in at ${currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}?`}
            confirmText="Check In"
            type="success"
            loading={processing}
          />
          <ConfirmDialog
            isOpen={showCheckOutDialog}
            onClose={() => setShowCheckOutDialog(false)}
            onConfirm={handleCheckOut}
            title="Check Out"
            message={`Are you sure you want to check out? You've been working for ${elapsedTime}.`}
            confirmText="Check Out"
            type="warning"
            loading={processing}
          />
        </>
      )}
      </div>
    </motion.div>
  )
}
