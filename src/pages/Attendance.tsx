import React, { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useAttendance } from '../hooks/useAttendance'
import { supabase } from '../lib/supabase'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import {
  Clock,
  Calendar,
  CheckCircle,
  Timer,
  LogOut,
  TrendingUp,
  AlertCircle
} from 'lucide-react'
import { formatTime, formatDate, formatDuration } from '../lib/enhancedUtils'

export function Attendance() {
  const { user } = useAuth()
  const {
    loading,
    todayAttendance,
    history,
    isCheckedIn,
    checkingIn,
    checkingOut,
    checkIn,
    checkOut
  } = useAttendance()

  const [notes, setNotes] = useState('')
  const [showCheckInDialog, setShowCheckInDialog] = useState(false)
  const [showCheckOutDialog, setShowCheckOutDialog] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [userRole, setUserRole] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    const loadRole = async () => {
      const { data } = await supabase
        .from('user_profiles')
        .select('roles(name)')
        .eq('user_id', user.id)
        .single()
      const role = (data as any)?.roles?.name ?? user.user_metadata?.role
      setUserRole(role)
    }
    loadRole()
  }, [user])

  if (userRole === 'administrator') {
    return <Navigate to="/dashboard" replace />
  }

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleCheckIn = async () => {
    const success = await checkIn(notes)
    if (success) { setNotes(''); setShowCheckInDialog(false) }
  }

  const handleCheckOut = async () => {
    const success = await checkOut(notes)
    if (success) { setNotes(''); setShowCheckOutDialog(false) }
  }

  let elapsedTime = ''
  let elapsedHours = 0
  if (isCheckedIn && todayAttendance) {
    const checkInTime = new Date(todayAttendance.check_in)
    elapsedHours = (currentTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60)
    elapsedTime = formatDuration(elapsedHours)
  }

  const weekStats = React.useMemo(() => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const weekRecords = history.filter(r => new Date(r.check_in) >= weekAgo)
    const totalHours = weekRecords.reduce((sum, r) => sum + (r.work_hours || 0), 0)
    const presentDays = weekRecords.filter(r => r.status === 'present').length
    const lateDays = weekRecords.filter(r => r.status === 'late').length
    return { totalHours, presentDays, lateDays, totalDays: weekRecords.length }
  }, [history])

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-64 bg-gray-200 rounded-xl" />
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Attendance</h2>
        <p className="text-gray-600">Track your daily check-ins and check-outs</p>
      </div>
      <div className="card overflow-visible">
        <div className="card-body">
          <div className="flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                <div className={`h-16 w-16 rounded-2xl flex items-center justify-center ${isCheckedIn ? 'bg-success-100' : todayAttendance?.check_out ? 'bg-primary-100' : 'bg-gray-100'}`}>
                  {isCheckedIn ? <Timer className="h-8 w-8 text-success-600 animate-pulse" /> : todayAttendance?.check_out ? <CheckCircle className="h-8 w-8 text-primary-600" /> : <Clock className="h-8 w-8 text-gray-400" />}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{isCheckedIn ? 'Currently Working' : todayAttendance?.check_out ? 'Day Complete' : 'Not Checked In'}</h3>
                  <p className="text-sm text-gray-500">{formatDate(currentTime)}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-gray-50 rounded-xl"><p className="text-xs font-medium text-gray-500 mb-1">Check In</p><p className="text-lg font-bold text-gray-900">{todayAttendance?.check_in ? formatTime(todayAttendance.check_in) : '--:--'}</p></div>
                <div className="p-4 bg-gray-50 rounded-xl"><p className="text-xs font-medium text-gray-500 mb-1">Check Out</p><p className="text-lg font-bold text-gray-900">{todayAttendance?.check_out ? formatTime(todayAttendance.check_out) : '--:--'}</p></div>
                <div className="p-4 bg-gray-50 rounded-xl"><p className="text-xs font-medium text-gray-500 mb-1">Duration</p><p className="text-lg font-bold text-gray-900">{todayAttendance?.work_hours ? formatDuration(todayAttendance.work_hours) : isCheckedIn ? elapsedTime : '0h'}</p></div>
              </div>
            </div>
            <div className="lg:w-72 lg:border-l lg:pl-6">
              <div className="text-center mb-4">
                <p className="text-4xl font-bold text-gray-900 font-mono">{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                <p className="text-sm text-gray-500">Current Time</p>
              </div>
              {!todayAttendance ? (
                <button onClick={() => setShowCheckInDialog(true)} className="btn-success w-full py-4 text-lg font-semibold"><CheckCircle className="h-6 w-6 mr-2" />Check In</button>
              ) : isCheckedIn ? (
                <button onClick={() => setShowCheckOutDialog(true)} className="btn-danger w-full py-4 text-lg font-semibold"><LogOut className="h-6 w-6 mr-2" />Check Out</button>
              ) : (
                <div className="p-4 bg-success-50 rounded-xl text-center">
                  <CheckCircle className="h-8 w-8 text-success-600 mx-auto mb-2" />
                  <p className="text-success-700 font-medium">Day Complete</p>
                  <p className="text-success-600 text-sm">Worked {formatDuration(todayAttendance.work_hours || 0)} today</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card"><div className="card-body flex items-center gap-4"><div className="h-12 w-12 bg-primary-100 rounded-xl flex items-center justify-center"><TrendingUp className="h-6 w-6 text-primary-600" /></div><div><p className="text-2xl font-bold text-gray-900">{formatDuration(weekStats.totalHours)}</p><p className="text-sm text-gray-500">Hours This Week</p></div></div></div>
        <div className="card"><div className="card-body flex items-center gap-4"><div className="h-12 w-12 bg-success-100 rounded-xl flex items-center justify-center"><CheckCircle className="h-6 w-6 text-success-600" /></div><div><p className="text-2xl font-bold text-gray-900">{weekStats.presentDays}</p><p className="text-sm text-gray-500">On-Time Days</p></div></div></div>
        <div className="card"><div className="card-body flex items-center gap-4"><div className="h-12 w-12 bg-warning-100 rounded-xl flex items-center justify-center"><AlertCircle className="h-6 w-6 text-warning-600" /></div><div><p className="text-2xl font-bold text-gray-900">{weekStats.lateDays}</p><p className="text-sm text-gray-500">Late Days</p></div></div></div>
        <div className="card"><div className="card-body flex items-center gap-4"><div className="h-12 w-12 bg-gray-100 rounded-xl flex items-center justify-center"><Calendar className="h-6 w-6 text-gray-600" /></div><div><p className="text-2xl font-bold text-gray-900">{weekStats.totalDays}</p><p className="text-sm text-gray-500">Total Days</p></div></div></div>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="text-lg font-semibold text-gray-900">Recent Attendance</h3></div>
        <div className="card-body">
          {history.length === 0 ? (
            <EmptyState type="attendance" action={{ label: 'Check In Now', onClick: () => setShowCheckInDialog(true) }} />
          ) : (
            <div className="space-y-3">
              {history.slice(0, 10).map((record) => (
                <div key={record.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${record.status === 'present' ? 'bg-success-100' : record.status === 'late' ? 'bg-warning-100' : 'bg-danger-100'}`}>
                      {record.status === 'present' ? <CheckCircle className="h-6 w-6 text-success-600" /> : record.status === 'late' ? <AlertCircle className="h-6 w-6 text-warning-600" /> : <AlertCircle className="h-6 w-6 text-danger-600" />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{formatDate(record.check_in)}</p>
                      <p className="text-sm text-gray-500">{formatTime(record.check_in)}{record.check_out && ` - ${formatTime(record.check_out)}`}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`badge capitalize ${record.status === 'present' ? 'badge-success' : record.status === 'late' ? 'badge-warning' : 'badge-danger'}`}>{record.status}</span>
                    {record.work_hours && <p className="text-sm text-gray-600 mt-1 font-medium">{formatDuration(record.work_hours)}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <ConfirmDialog isOpen={showCheckInDialog} onClose={() => { setShowCheckInDialog(false); setNotes(''); }} onConfirm={handleCheckIn} title="Check In" message="" confirmText="Check In" type="success" loading={checkingIn}>
        <div className="space-y-4 text-left">
          <p className="text-gray-600">You're about to check in at <strong>{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</strong></p>
          {currentTime.getHours() >= 9 && (
            <div className="p-3 bg-warning-50 border border-warning-200 rounded-lg">
              <p className="text-warning-700 text-sm">You're checking in after 9:00 AM. This will be marked as late.</p>
            </div>
          )}
          <div>
            <label className="form-label">Notes (Optional)</label>
            <textarea className="form-input" rows={2} placeholder="Add any notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      </ConfirmDialog>
      <ConfirmDialog isOpen={showCheckOutDialog} onClose={() => { setShowCheckOutDialog(false); setNotes(''); }} onConfirm={handleCheckOut} title="Check Out" message="" confirmText="Check Out" type="warning" loading={checkingOut}>
        <div className="space-y-4 text-left">
          <p className="text-gray-600">You've been working for <strong>{elapsedTime}</strong> since {todayAttendance && formatTime(todayAttendance.check_in)}.</p>
          <div>
            <label className="form-label">Notes (Optional)</label>
            <textarea className="form-input" rows={2} placeholder="Add any notes about your day..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
