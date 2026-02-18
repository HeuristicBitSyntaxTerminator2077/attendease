import React, { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useLeaveRequests } from '../hooks/useLeaveRequests'
import { useHolidays } from '../hooks/useEnhanced'
import { supabase } from '../lib/supabase'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { 
  Calendar, 
  Plus, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  Briefcase,
  Heart,
  User,
  MoreHorizontal,
  Trash2,
  Info,
  CalendarDays
} from 'lucide-react'
import { formatDate, calculateWorkDays } from '../lib/enhancedUtils'

export function Leave() {
  const { user } = useAuth()
  const {
    loading,
    requests,
    teamRequests,
    balance,
    submitting,
    submitRequest,
    approveRequest,
    rejectRequest,
    cancelRequest
  } = useLeaveRequests()
  const { holidays, loading: holidaysLoading } = useHolidays()

  const [showNewLeaveModal, setShowNewLeaveModal] = useState(false)
  const [newLeave, setNewLeave] = useState({
    start_date: '',
    end_date: '',
    leave_type: 'vacation' as const,
    reason: ''
  })
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [approveDialog, setApproveDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null })
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null })
  const [cancelDialog, setCancelDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null })
  const [activeTab, setActiveTab] = useState<'my' | 'team'>('my')
  const [userRole, setUserRole] = useState<'employee' | 'manager' | 'administrator' | null>(null)

  // Fetch user role from database on mount
  React.useEffect(() => {
    const fetchUserRole = async () => {
      if (!user) return
      
      try {
        const { data: userProfile } = await supabase
          .from('user_profiles')
          .select(`
            role_id,
            roles (
              name
            )
          `)
          .eq('user_id', user.id)
          .single()

        if (userProfile?.roles?.name) {
          setUserRole(userProfile.roles.name as 'employee' | 'manager' | 'administrator')
        } else {
          // Fallback to auth metadata
          setUserRole(user.user_metadata?.role as 'employee' | 'manager' | 'administrator' || null)
        }
      } catch (error) {
        // Fallback to auth metadata
        setUserRole(user.user_metadata?.role as 'employee' | 'manager' | 'administrator' || null)
      }
    }

    fetchUserRole()
  }, [user])

  const canManageLeaves = userRole === 'manager'

  // Administrator role is system admin only: no leave/check-in features
  if (userRole === 'administrator') {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault()
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmit = async () => {
    const success = await submitRequest(newLeave)
    if (success) {
      setNewLeave({ start_date: '', end_date: '', leave_type: 'vacation', reason: '' })
      setShowSubmitConfirm(false)
      setShowNewLeaveModal(false)
    }
  }

  const handleApprove = async () => {
    if (approveDialog.id) {
      await approveRequest(approveDialog.id)
      setApproveDialog({ open: false, id: null })
    }
  }

  const handleReject = async () => {
    if (rejectDialog.id) {
      await rejectRequest(rejectDialog.id)
      setRejectDialog({ open: false, id: null })
    }
  }

  const handleCancel = async () => {
    if (cancelDialog.id) {
      await cancelRequest(cancelDialog.id)
      setCancelDialog({ open: false, id: null })
    }
  }

  const getLeaveTypeIcon = (type: string) => {
    switch (type) {
      case 'vacation': return <Briefcase className="h-5 w-5" />
      case 'sick': return <Heart className="h-5 w-5" />
      case 'personal': return <User className="h-5 w-5" />
      default: return <MoreHorizontal className="h-5 w-5" />
    }
  }

  const getLeaveTypeColor = (type: string) => {
    switch (type) {
      case 'vacation': return 'bg-success-100 text-success-700'
      case 'sick': return 'bg-danger-100 text-danger-700'
      case 'personal': return 'bg-primary-100 text-primary-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return <span className="badge-success">Approved</span>
      case 'rejected': return <span className="badge-danger">Rejected</span>
      case 'pending': return <span className="badge-warning">Pending</span>
      default: return <span className="badge-primary">{status}</span>
    }
  }

  // Calculate days for new request preview
  const requestDays = newLeave.start_date && newLeave.end_date 
    ? calculateWorkDays(newLeave.start_date, newLeave.end_date)
    : 0

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-32 bg-gray-200 rounded-xl" />)}
          </div>
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Leave Management</h2>
          <p className="text-gray-600">Request and manage time off</p>
        </div>
        <button onClick={() => setShowNewLeaveModal(true)} className="btn-primary">
          <Plus className="h-5 w-5 mr-2" />
          Request Leave
        </button>
      </div>

      {/* Leave Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between mb-3">
              <div className="h-10 w-10 bg-success-100 rounded-xl flex items-center justify-center">
                <Briefcase className="h-5 w-5 text-success-600" />
              </div>
              <span className="text-sm text-gray-500">Vacation</span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-gray-900">{balance.vacation.remaining}</p>
                <p className="text-sm text-gray-500">days remaining</p>
              </div>
              <div className="text-right text-sm text-gray-500">
                <p>{balance.vacation.used} used</p>
                <p>{balance.vacation.total} total</p>
              </div>
            </div>
            <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-success-500 rounded-full transition-all"
                style={{ width: `${(balance.vacation.remaining / balance.vacation.total) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between mb-3">
              <div className="h-10 w-10 bg-danger-100 rounded-xl flex items-center justify-center">
                <Heart className="h-5 w-5 text-danger-600" />
              </div>
              <span className="text-sm text-gray-500">Sick Leave</span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-gray-900">{balance.sick.remaining}</p>
                <p className="text-sm text-gray-500">days remaining</p>
              </div>
              <div className="text-right text-sm text-gray-500">
                <p>{balance.sick.used} used</p>
                <p>{balance.sick.total} total</p>
              </div>
            </div>
            <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-danger-500 rounded-full transition-all"
                style={{ width: `${(balance.sick.remaining / balance.sick.total) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between mb-3">
              <div className="h-10 w-10 bg-primary-100 rounded-xl flex items-center justify-center">
                <User className="h-5 w-5 text-primary-600" />
              </div>
              <span className="text-sm text-gray-500">Personal</span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-gray-900">{balance.personal.remaining}</p>
                <p className="text-sm text-gray-500">days remaining</p>
              </div>
              <div className="text-right text-sm text-gray-500">
                <p>{balance.personal.used} used</p>
                <p>{balance.personal.total} total</p>
              </div>
            </div>
            <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary-500 rounded-full transition-all"
                style={{ width: `${(balance.personal.remaining / balance.personal.total) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs for Manager/Admin */}
      {canManageLeaves && (
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'my' 
                ? 'border-primary-600 text-primary-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Requests ({requests.filter(r => r.status === 'pending').length})
          </button>
          <button
            onClick={() => setActiveTab('team')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'team' 
                ? 'border-primary-600 text-primary-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Team Requests ({teamRequests.filter(r => r.status === 'pending').length} pending)
          </button>
        </div>
      )}

      {/* Leave Requests List */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-gray-900">
            {canManageLeaves && activeTab === 'team' ? 'Team Leave Requests' : 'My Leave Requests'}
          </h3>
        </div>
        <div className="card-body">
          {(activeTab === 'my' ? requests : teamRequests).length === 0 ? (
            <EmptyState 
              type="leave"
              action={activeTab === 'my' ? {
                label: 'Request Leave',
                onClick: () => setShowNewLeaveModal(true)
              } : undefined}
            />
          ) : (
            <div className="space-y-4">
              {(activeTab === 'my' ? requests : teamRequests).map((leave) => (
                <div key={leave.id} className="border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${getLeaveTypeColor(leave.leave_type)}`}>
                        {getLeaveTypeIcon(leave.leave_type)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-gray-900">
                            {formatDate(leave.start_date)} - {formatDate(leave.end_date)}
                          </p>
                          {getStatusBadge(leave.status)}
                        </div>
                        <p className="text-sm text-gray-500 capitalize mb-1">
                          {leave.leave_type} Leave • {calculateWorkDays(leave.start_date, leave.end_date)} days
                        </p>
                        {activeTab === 'team' && (
                          <p className="text-sm text-gray-600">
                            Requested by: {leave.user_name || 'Unknown'}
                          </p>
                        )}
                        <p className="text-sm text-gray-600 mt-1">{leave.reason}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-16 md:ml-0">
                      {leave.status === 'pending' && activeTab === 'my' && (
                        <button
                          onClick={() => setCancelDialog({ open: true, id: leave.id })}
                          className="btn-ghost text-danger-600 hover:text-danger-700 hover:bg-danger-50"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Cancel
                        </button>
                      )}
                      {leave.status === 'pending' && activeTab === 'team' && canManageLeaves && (
                        <>
                          <button
                            onClick={() => setApproveDialog({ open: true, id: leave.id })}
                            className="btn-success text-sm"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </button>
                          <button
                            onClick={() => setRejectDialog({ open: true, id: leave.id })}
                            className="btn-danger text-sm"
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Holidays */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Upcoming Holidays</h3>
          <CalendarDays className="h-5 w-5 text-gray-400" />
        </div>
        <div className="card-body">
          {holidaysLoading ? (
            <div className="animate-pulse space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-gray-200 rounded-xl" />
              ))}
            </div>
          ) : holidays.length === 0 ? (
            <div className="text-center py-6">
              <CalendarDays className="h-12 w-12 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No upcoming holidays</p>
            </div>
          ) : (
            <div className="space-y-3">
              {holidays.slice(0, 5).map((holiday) => (
                <div key={holiday.id} className="flex items-center gap-4 p-3 bg-info-50 rounded-xl">
                  <div className="h-10 w-10 bg-info-100 rounded-lg flex items-center justify-center">
                    <Calendar className="h-5 w-5 text-info-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{holiday.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatDate(holiday.date)}
                      {holiday.is_recurring && ' • Recurring annually'}
                    </p>
                  </div>
                  <span className="badge-info">
                    {holiday.is_paid ? 'Paid' : 'Unpaid'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Leave Request Modal */}
      <Modal
        isOpen={showNewLeaveModal}
        onClose={() => setShowNewLeaveModal(false)}
        title="Request Leave"
        size="lg"
      >
        <form onSubmit={handleSubmitLeave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Start Date *</label>
              <input
                type="date"
                required
                className="form-input"
                min={new Date().toISOString().split('T')[0]}
                value={newLeave.start_date}
                onChange={(e) => setNewLeave(prev => ({ ...prev, start_date: e.target.value }))}
              />
            </div>
            <div>
              <label className="form-label">End Date *</label>
              <input
                type="date"
                required
                className="form-input"
                min={newLeave.start_date || new Date().toISOString().split('T')[0]}
                value={newLeave.end_date}
                onChange={(e) => setNewLeave(prev => ({ ...prev, end_date: e.target.value }))}
              />
            </div>
          </div>

          {requestDays > 0 && (
            <div className="p-3 bg-primary-50 rounded-lg">
              <p className="text-primary-700 text-sm font-medium">
                📅 This request is for <strong>{requestDays} working day{requestDays > 1 ? 's' : ''}</strong>
              </p>
            </div>
          )}

          <div>
            <label className="form-label">Leave Type *</label>
            <div className="grid grid-cols-4 gap-2">
              {['vacation', 'sick', 'personal', 'other'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setNewLeave(prev => ({ ...prev, leave_type: type as any }))}
                  className={`p-3 rounded-xl border-2 text-center transition-all ${
                    newLeave.leave_type === type
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className={`h-8 w-8 rounded-lg mx-auto mb-1 flex items-center justify-center ${getLeaveTypeColor(type)}`}>
                    {getLeaveTypeIcon(type)}
                  </div>
                  <span className="text-xs font-medium capitalize">{type}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-label">Reason *</label>
            <textarea
              className="form-input"
              rows={3}
              required
              placeholder="Please provide a reason for your leave request..."
              value={newLeave.reason}
              onChange={(e) => setNewLeave(prev => ({ ...prev, reason: e.target.value }))}
            />
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setShowNewLeaveModal(false)}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={approveDialog.open}
        onClose={() => setApproveDialog({ open: false, id: null })}
        onConfirm={handleApprove}
        title="Approve Leave Request"
        message="Are you sure you want to approve this leave request?"
        confirmText="Approve"
        type="success"
      />

      <ConfirmDialog
        isOpen={rejectDialog.open}
        onClose={() => setRejectDialog({ open: false, id: null })}
        onConfirm={handleReject}
        title="Reject Leave Request"
        message="Are you sure you want to reject this leave request?"
        confirmText="Reject"
        type="danger"
      />

      <ConfirmDialog
        isOpen={cancelDialog.open}
        onClose={() => setCancelDialog({ open: false, id: null })}
        onConfirm={handleCancel}
        title="Cancel Leave Request"
        message="Are you sure you want to cancel this leave request?"
        confirmText="Yes, Cancel"
        type="danger"
      />

      <ConfirmDialog
        isOpen={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmit}
        title="Submit Leave Request"
        message={
          <div className="space-y-3">
            <p>Are you sure you want to submit this leave request?</p>
            <div className="p-3 bg-warning-50 rounded-lg border border-warning-200">
              <p className="text-warning-800 text-sm font-medium">
                ⚠️ <strong>Important:</strong> Once submitted, this request cannot be modified. Only your manager can approve or reject it. You can cancel it while it's still pending.
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
              <p><strong>Request Details:</strong></p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>{formatDate(newLeave.start_date)} - {formatDate(newLeave.end_date)} ({requestDays} day{requestDays > 1 ? 's' : ''})</li>
                <li>Type: {newLeave.leave_type}</li>
                <li>Reason: {newLeave.reason}</li>
              </ul>
            </div>
          </div>
        }
        confirmText="Yes, Submit"
        type="warning"
      />
    </div>
  )
}
