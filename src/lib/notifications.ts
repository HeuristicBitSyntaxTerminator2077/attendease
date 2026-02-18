export interface NotificationPayload {
  type: 'late_check_in' | 'leave_request' | 'leave_approved' | 'leave_rejected' | 'weekly_report'
  recipient: string
  recipientEmail: string
  data: Record<string, any>
}

export async function sendNotification(payload: NotificationPayload): Promise<boolean> {
  console.log('Notification would be sent:', payload)
  return true
}

export async function sendLateCheckInAlert(managerEmail: string, employeeName: string, checkInTime: string, expectedTime: string): Promise<boolean> {
  return sendNotification({ type: 'late_check_in', recipient: 'manager', recipientEmail: managerEmail, data: { employeeName, checkInTime, expectedTime } })
}

export async function sendLeaveRequestNotification(managerEmail: string, employeeName: string, leaveType: string, startDate: string, endDate: string, reason: string): Promise<boolean> {
  return sendNotification({ type: 'leave_request', recipient: 'manager', recipientEmail: managerEmail, data: { employeeName, leaveType, startDate, endDate, reason } })
}

export async function sendLeaveStatusNotification(employeeEmail: string, status: 'approved' | 'rejected', leaveType: string, startDate: string, endDate: string, approverName: string): Promise<boolean> {
  return sendNotification({ type: status === 'approved' ? 'leave_approved' : 'leave_rejected', recipient: 'employee', recipientEmail: employeeEmail, data: { status, leaveType, startDate, endDate, approverName } })
}

export async function sendWeeklyReport(recipientEmail: string, reportData: any): Promise<boolean> {
  return sendNotification({ type: 'weekly_report', recipient: 'admin', recipientEmail, data: reportData })
}
