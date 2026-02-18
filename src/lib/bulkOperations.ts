import { supabase } from './supabase'

export interface BulkOperationResult { success: number; failed: number; errors: string[] }

export async function bulkApproveLeaves(leaveIds: string[], approverId: string): Promise<BulkOperationResult> {
  const result: BulkOperationResult = { success: 0, failed: 0, errors: [] }
  for (const id of leaveIds) {
    const { error } = await supabase.from('leave_requests').update({ status: 'approved', approved_by: approverId }).eq('id', id).eq('status', 'pending')
    if (error) { result.failed++; result.errors.push(`Failed to approve ${id}: ${error.message}`) } else result.success++
  }
  return result
}

export async function bulkRejectLeaves(leaveIds: string[], approverId: string): Promise<BulkOperationResult> {
  const result: BulkOperationResult = { success: 0, failed: 0, errors: [] }
  for (const id of leaveIds) {
    const { error } = await supabase.from('leave_requests').update({ status: 'rejected', approved_by: approverId }).eq('id', id).eq('status', 'pending')
    if (error) { result.failed++; result.errors.push(`Failed to reject ${id}: ${error.message}`) } else result.success++
  }
  return result
}

export async function exportAttendanceData(startDate: string, endDate: string, userIds?: string[]): Promise<any[]> {
  let query = supabase.from('attendance').select('*').gte('check_in', startDate).lte('check_in', endDate + 'T23:59:59').order('check_in', { ascending: true })
  if (userIds?.length) query = query.in('user_id', userIds)
  const { data, error } = await query
  if (error) throw error
  return data || []
}
