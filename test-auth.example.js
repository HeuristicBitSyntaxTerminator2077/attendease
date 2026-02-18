/**
 * Local auth test. Copy to test-auth.js, never commit test-auth.js.
 * Usage: node --env-file=.env test-auth.example.js
 */
import { createClient } from '@supabase/supabase-js'
const supabaseUrl = process.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || ''
if (!supabaseUrl || !supabaseAnonKey) { console.error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY'); process.exit(1) }
const supabase = createClient(supabaseUrl, supabaseAnonKey)
async function testAuth() {
  console.log('Testing authentication...')
  const email = process.env.TEST_ADMIN_EMAIL, password = process.env.TEST_ADMIN_PASSWORD
  if (!email || !password) { console.log('Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD for login test'); return }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    console.log('Login:', error ? error : 'Success', data?.user?.email)
  } catch (e) { console.error(e) }
}
testAuth()
