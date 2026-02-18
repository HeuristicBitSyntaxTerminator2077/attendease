import React, { useState, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useTeamMembers } from '../hooks/useTeamMembers'
import { useDepartments } from '../hooks/useEnhanced'
import { useShiftSchedules } from '../hooks/useEnhanced'
import { useToast } from '../contexts/ToastContext'
import { Modal } from '../components/ui/Modal'
import { EmptyState } from '../components/ui/EmptyState'
import { DataTable } from '../components/ui/DataTable'
import {
  Eye,
  AlertCircle,
  CheckCircle,
  Timer,
  CalendarClock,
  Building2,
  Search,
  User,
  UserCheck,
  UserX,
  Mail,
  Calendar,
  Filter,
  Users,
  Clock
} from 'lucide-react'
import { formatTime, formatDate } from '../lib/enhancedUtils'

export function Team() {
  const { user } = useAuth()
  const { loading, members, stats, refetch } = useTeamMembers()
  const { departments, loading: departmentsLoading } = useDepartments()
  const { schedules: shiftSchedules, loading: shiftsLoading } = useShiftSchedules()
  const { info } = useToast()

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedMember, setSelectedMember] = useState<any>(null)
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [activeTab, setActiveTab] = useState<'members' | 'departments' | 'shifts'>('members')

  const userRole = user?.user_metadata?.role
  const userDepartment = user?.user_metadata?.department

  // Filter members based on search and status
  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const matchesSearch = member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesStatus = statusFilter === 'all' || member.todayStatus === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [members, searchQuery, statusFilter])

  const handleViewMember = (member: any) => {
    setSelectedMember(member)
    setShowMemberModal(true)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present': return <CheckCircle className="h-5 w-5 text-success-600" />
      case 'late': return <AlertCircle className="h-5 w-5 text-warning-600" />
      case 'on_leave': return <Calendar className="h-5 w-5 text-primary-600" />
      case 'not_checked_in': return <Clock className="h-5 w-5 text-gray-400" />
      default: return <UserX className="h-5 w-5 text-danger-600" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present': return <span className="badge-success">Present</span>
      case 'late': return <span className="badge-warning">Late</span>
      case 'on_leave': return <span className="badge-primary">On Leave</span>
      case 'not_checked_in': return <span className="badge bg-gray-100 text-gray-600">Not Checked In</span>
      default: return <span className="badge-danger">Absent</span>
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
          </div>
          <div className="h-16 bg-gray-200 rounded-xl" />
          <div className="h-96 bg-gray-200 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Team Management</h2>
        <p className="text-gray-600">
          {userRole === 'administrator' ? 'Manage all employees' : `Managing ${userDepartment} team`}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Members</p>
                <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="h-12 w-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <Users className="h-6 w-6 text-primary-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Present Today</p>
                <p className="text-3xl font-bold text-success-600">{stats.present}</p>
              </div>
              <div className="h-12 w-12 bg-success-100 rounded-xl flex items-center justify-center">
                <UserCheck className="h-6 w-6 text-success-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Late Today</p>
                <p className="text-3xl font-bold text-warning-600">{stats.late}</p>
              </div>
              <div className="h-12 w-12 bg-warning-100 rounded-xl flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-warning-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">On Leave</p>
                <p className="text-3xl font-bold text-primary-600">{stats.onLeave}</p>
              </div>
              <div className="h-12 w-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <Calendar className="h-6 w-6 text-primary-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="card">
        <div className="card-body">
          <div className="flex gap-2 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('members')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'members'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Members
                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                  {stats.total}
                </span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('departments')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'departments'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Departments
                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                  {departments.length}
                </span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('shifts')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'shifts'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4" />
                Shift Schedules
                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                  {shiftSchedules.length}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Filters - Only show for Members tab */}
      {activeTab === 'members' && (
        <div className="card">
          <div className="card-body">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  className="form-input pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-gray-400" />
                <select
                  className="form-input w-auto"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="not_checked_in">Not Checked In</option>
                  <option value="on_leave">On Leave</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'members' && (
        /* Team Members List */
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Team Members</h3>
          </div>
          <div className="card-body p-0">
            {filteredMembers.length === 0 ? (
              <div className="p-6">
                <EmptyState 
                  type="team"
                  title={searchQuery || statusFilter !== 'all' ? 'No Results Found' : undefined}
                  message={searchQuery || statusFilter !== 'all' 
                    ? 'Try adjusting your search or filter criteria'
                    : undefined}
                />
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredMembers.map((member) => (
                  <div 
                    key={member.id}
                    className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {member.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{member.name}</p>
                        <p className="text-sm text-gray-500">{member.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="hidden md:block text-right">
                        <p className="text-sm text-gray-500">Department</p>
                        <p className="font-medium text-gray-900">{member.department}</p>
                      </div>

                      <div className="hidden lg:block text-right">
                        <p className="text-sm text-gray-500">Check In</p>
                        <p className="font-medium text-gray-900">
                          {member.checkInTime ? formatTime(member.checkInTime) : '-'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {getStatusIcon(member.todayStatus || 'not_checked_in')}
                        {getStatusBadge(member.todayStatus || 'not_checked_in')}
                      </div>

                      <button
                        onClick={() => handleViewMember(member)}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <Eye className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'departments' && (
        /* Departments List */
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Departments</h3>
          </div>
          <div className="card-body p-0">
            {departmentsLoading ? (
              <div className="p-6">
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-20 bg-gray-200 rounded-xl" />
                  ))}
                </div>
              </div>
            ) : departments.length === 0 ? (
              <div className="p-6">
                <EmptyState 
                  type="team"
                  title="No Departments Found"
                  message="Create departments to organize your team members"
                />
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {departments.map((dept) => {
                  const memberCount = members.filter(m => m.department === dept.name).length
                  return (
                    <div 
                      key={dept.id}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center text-white">
                          <Building2 className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{dept.name}</p>
                          <p className="text-sm text-gray-500">{dept.description || 'No description'}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm text-gray-500">Manager</p>
                          <p className="font-medium text-gray-900">{dept.manager_id ? 'Assigned' : 'Not assigned'}</p>
                        </div>

                        <div className="text-right">
                          <p className="text-sm text-gray-500">Members</p>
                          <p className="font-medium text-gray-900">{memberCount}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="badge-success">Active</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'shifts' && (
        /* Shift Schedules List */
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900">Shift Schedules</h3>
          </div>
          <div className="card-body p-0">
            {shiftsLoading ? (
              <div className="p-6">
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-20 bg-gray-200 rounded-xl" />
                  ))}
                </div>
              </div>
            ) : shiftSchedules.length === 0 ? (
              <div className="p-6">
                <EmptyState 
                  type="team"
                  title="No Shift Schedules Found"
                  message="Create shift schedules to manage working hours"
                />
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {shiftSchedules.map((shift) => (
                  <div 
                    key={shift.id}
                    className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center text-white">
                        <CalendarClock className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{shift.name}</p>
                        <p className="text-sm text-gray-500">{shift.description || 'No description'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Working Hours</p>
                        <p className="font-medium text-gray-900">
                          {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-sm text-gray-500">Break</p>
                        <p className="font-medium text-gray-900">{shift.break_duration_minutes} min</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`badge ${shift.is_active ? 'badge-success' : 'badge-danger'}`}>
                          {shift.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Member Detail Modal */}
      <Modal
        isOpen={showMemberModal}
        onClose={() => setShowMemberModal(false)}
        title="Team Member Details"
        size="lg"
      >
        {selectedMember && (
          <div className="space-y-6">
            {/* Profile Header */}
            <div className="flex items-center gap-4 pb-4 border-b">
              <div className="h-16 w-16 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white text-xl font-semibold">
                {selectedMember.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{selectedMember.name}</h3>
                <p className="text-gray-500 capitalize">{selectedMember.role} • {selectedMember.department}</p>
              </div>
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <Mail className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900">{selectedMember.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <Calendar className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Joined</p>
                  <p className="text-sm font-medium text-gray-900">{formatDate(selectedMember.joined_at)}</p>
                </div>
              </div>
            </div>

            {/* Today's Status */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Today's Attendance</h4>
              <div className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(selectedMember.todayStatus || 'not_checked_in')}
                    <div>
                      <p className="font-medium text-gray-900">
                        {selectedMember.todayStatus === 'present' ? 'Checked In On Time' :
                         selectedMember.todayStatus === 'late' ? 'Checked In Late' :
                         selectedMember.todayStatus === 'on_leave' ? 'On Leave' :
                         'Not Checked In Yet'}
                      </p>
                      {selectedMember.checkInTime && (
                        <p className="text-sm text-gray-500">
                          Check-in: {formatTime(selectedMember.checkInTime)}
                        </p>
                      )}
                    </div>
                  </div>
                  {getStatusBadge(selectedMember.todayStatus || 'not_checked_in')}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">This Week</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-success-50 rounded-xl">
                  <p className="text-2xl font-bold text-success-700">3</p>
                  <p className="text-xs text-success-600">On Time</p>
                </div>
                <div className="text-center p-3 bg-warning-50 rounded-xl">
                  <p className="text-2xl font-bold text-warning-700">1</p>
                  <p className="text-xs text-warning-600">Late</p>
                </div>
                <div className="text-center p-3 bg-primary-50 rounded-xl">
                  <p className="text-2xl font-bold text-primary-700">32h</p>
                  <p className="text-xs text-primary-600">Total Hours</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
