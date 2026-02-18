import React, { useState, useEffect, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useAnalytics } from '../hooks/useEnhanced'
import { EmptyState } from '../components/ui/EmptyState'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
  Area,
  AreaChart
} from 'recharts'
import { Calendar, TrendingUp, Download, Filter, Clock, Users, AlertCircle, FileSpreadsheet, Activity, BarChart3 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { downloadCSV, formatDate, formatDuration } from '../lib/enhancedUtils'

export function Reports() {
  const { user } = useAuth()
  const { success, error: showError } = useToast()
  const [loading, setLoading] = useState(true)
  const [attendanceData, setAttendanceData] = useState<any[]>([])
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  })
  const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly'>('daily')

  const userRole = user?.user_metadata?.role

  useEffect(() => {
    if (user) {
      fetchReportData()
    }
  }, [user, dateRange])

  const fetchReportData = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('attendance')
        .select('*')
        .gte('check_in', dateRange.start)
        .lte('check_in', dateRange.end + 'T23:59:59')
        .order('check_in', { ascending: true })

      // Filter for employees to only see their own data
      if (userRole === 'employee') {
        query = query.eq('user_id', user?.id)
      }

      const { data, error } = await query

      if (error) throw error
      setAttendanceData(data || [])
    } catch (error) {
      showError('Failed to load reports', 'Please try refreshing the page')
    } finally {
      setLoading(false)
    }
  }

  // Process data for charts
  const processedData = useMemo(() => {
    if (!attendanceData.length) return null

    // Daily stats
    const dailyStats = attendanceData.reduce((acc: any, record) => {
      const date = formatDate(record.check_in, { month: 'short', day: 'numeric' })
      if (!acc[date]) {
        acc[date] = { date, present: 0, late: 0, absent: 0, totalHours: 0 }
      }
      acc[date][record.status]++
      if (record.work_hours) {
        acc[date].totalHours += record.work_hours
      }
      return acc
    }, {})

    const dailyArray = Object.values(dailyStats)

    // Status distribution
    const statusCounts = {
      present: attendanceData.filter(r => r.status === 'present').length,
      late: attendanceData.filter(r => r.status === 'late').length,
      absent: attendanceData.filter(r => r.status === 'absent').length
    }

    // Hourly distribution (when people check in)
    const hourlyDistribution = attendanceData.reduce((acc: any, record) => {
      const hour = new Date(record.check_in).getHours()
      const hourLabel = `${hour.toString().padStart(2, '0')}:00`
      if (!acc[hourLabel]) {
        acc[hourLabel] = { hour: hourLabel, count: 0 }
      }
      acc[hourLabel].count++
      return acc
    }, {})

    const hourlyArray = Object.values(hourlyDistribution).sort((a: any, b: any) => 
      parseInt(a.hour) - parseInt(b.hour)
    )

    // Weekly hours trend
    const weeklyHours = attendanceData.reduce((acc: any, record) => {
      const date = new Date(record.check_in)
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay())
      const weekKey = formatDate(weekStart, { month: 'short', day: 'numeric' })
      
      if (!acc[weekKey]) {
        acc[weekKey] = { week: weekKey, hours: 0, days: 0 }
      }
      acc[weekKey].hours += record.work_hours || 0
      acc[weekKey].days++
      return acc
    }, {})

    const weeklyArray = Object.values(weeklyHours)

    // Summary stats
    const totalHours = attendanceData.reduce((sum, r) => sum + (r.work_hours || 0), 0)
    const avgHoursPerDay = attendanceData.length > 0 ? totalHours / attendanceData.length : 0
    const onTimeRate = attendanceData.length > 0 
      ? (statusCounts.present / attendanceData.length) * 100 
      : 0

    return {
      dailyStats: dailyArray,
      statusCounts,
      hourlyDistribution: hourlyArray,
      weeklyHours: weeklyArray,
      summary: {
        totalRecords: attendanceData.length,
        totalHours,
        avgHoursPerDay,
        onTimeRate,
        present: statusCounts.present,
        late: statusCounts.late
      }
    }
  }, [attendanceData])

  const handleExport = () => {
    if (!attendanceData.length) {
      showError('No data to export', 'Please adjust your date range')
      return
    }

    const exportData = attendanceData.map(record => ({
      Date: formatDate(record.check_in),
      'Check In': new Date(record.check_in).toLocaleTimeString(),
      'Check Out': record.check_out ? new Date(record.check_out).toLocaleTimeString() : '-',
      'Work Hours': record.work_hours?.toFixed(2) || '-',
      Status: record.status,
      Notes: record.notes || '-'
    }))

    downloadCSV(exportData, `attendance-report-${dateRange.start}-to-${dateRange.end}`)
    success('Export successful', 'Your report has been downloaded')
  }

  const COLORS = {
    present: '#22c55e',
    late: '#f59e0b',
    absent: '#ef4444'
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-16 bg-gray-200 rounded-xl" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-gray-200 rounded-xl" />)}
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="h-80 bg-gray-200 rounded-xl" />
            <div className="h-80 bg-gray-200 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reports & Analytics</h2>
          <p className="text-gray-600">Comprehensive attendance insights and trends</p>
        </div>
        <button onClick={handleExport} className="btn-primary">
          <FileSpreadsheet className="h-5 w-5 mr-2" />
          Export to CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">Date Range:</span>
            </div>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="form-input w-auto"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={dateRange.end}
              max={new Date().toISOString().split('T')[0]}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="form-input w-auto"
            />
            <div className="flex gap-1 ml-auto">
              {(['daily', 'weekly', 'monthly'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setReportType(type)}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors capitalize ${
                    reportType === type
                      ? 'bg-primary-100 text-primary-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {!processedData ? (
        <EmptyState 
          type="reports"
          message="No attendance records found for the selected date range. Try adjusting your filters."
        />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Records</p>
                    <p className="text-3xl font-bold text-gray-900">{processedData.summary.totalRecords}</p>
                  </div>
                  <div className="h-12 w-12 bg-primary-100 rounded-xl flex items-center justify-center">
                    <Calendar className="h-6 w-6 text-primary-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Hours</p>
                    <p className="text-3xl font-bold text-gray-900">{formatDuration(processedData.summary.totalHours)}</p>
                  </div>
                  <div className="h-12 w-12 bg-success-100 rounded-xl flex items-center justify-center">
                    <Clock className="h-6 w-6 text-success-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">On-Time Rate</p>
                    <p className="text-3xl font-bold text-gray-900">{processedData.summary.onTimeRate.toFixed(0)}%</p>
                  </div>
                  <div className="h-12 w-12 bg-warning-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-warning-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Avg Hours/Day</p>
                    <p className="text-3xl font-bold text-gray-900">{processedData.summary.avgHoursPerDay.toFixed(1)}h</p>
                  </div>
                  <div className="h-12 w-12 bg-danger-100 rounded-xl flex items-center justify-center">
                    <AlertCircle className="h-6 w-6 text-danger-600" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Trend */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Daily Attendance Trend</h3>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={processedData.dailyStats}>
                    <defs>
                      <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.present} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={COLORS.present} stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorLate" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.late} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={COLORS.late} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="present" stroke={COLORS.present} fillOpacity={1} fill="url(#colorPresent)" />
                    <Area type="monotone" dataKey="late" stroke={COLORS.late} fillOpacity={1} fill="url(#colorLate)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Status Distribution */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Status Distribution</h3>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'On Time', value: processedData.statusCounts.present, color: COLORS.present },
                        { name: 'Late', value: processedData.statusCounts.late, color: COLORS.late },
                        { name: 'Absent', value: processedData.statusCounts.absent, color: COLORS.absent }
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {[COLORS.present, COLORS.late, COLORS.absent].map((color, index) => (
                        <Cell key={`cell-${index}`} fill={color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Check-in Time Distribution */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Check-in Time Distribution</h3>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={processedData.hourlyDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Weekly Hours */}
            <div className="card">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">Weekly Hours Trend</h3>
              </div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={processedData.weeklyHours}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="hours" 
                      stroke="#8b5cf6" 
                      strokeWidth={3}
                      dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">Detailed Records</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check In</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check Out</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {attendanceData.slice(0, 10).map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatDate(record.check_in)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(record.check_in).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.check_out 
                          ? new Date(record.check_out).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.work_hours ? formatDuration(record.work_hours) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`badge capitalize ${
                          record.status === 'present' ? 'badge-success' :
                          record.status === 'late' ? 'badge-warning' : 'badge-danger'
                        }`}>
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {attendanceData.length > 10 && (
                <div className="px-6 py-3 bg-gray-50 text-center text-sm text-gray-500">
                  Showing 10 of {attendanceData.length} records. Export to see all data.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
