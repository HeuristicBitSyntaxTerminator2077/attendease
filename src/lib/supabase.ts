import { createClient } from '@supabase/supabase-js'
import type { UserRole } from '../types'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
export async function getUserInfo(userId: string) {
  const { data, error } = await supabase.from('user_profiles').select('first_name, last_name, department, role_id, roles(name)').eq('user_id', userId).single()
  if (error || !data) return null
  const roleName = (data.roles as { name: string } | null)?.name as UserRole | undefined
  return { name: [data.first_name, data.last_name].filter(Boolean).join(' ') || 'Unknown', role: roleName ?? 'employee', department: data.department ?? '', email: '' }
}
