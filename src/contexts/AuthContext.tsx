import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type UserRole = 'employee' | 'manager' | 'administrator'
interface AuthUser extends User { user_metadata: { name: string; role: UserRole; department: string } }
interface AuthContextType { user: AuthUser | null; loading: boolean; signIn: (email: string, password: string) => Promise<{ error: any }>; signOut: () => Promise<void>; refreshUser: () => Promise<void> }

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setUser(session.user as AuthUser)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) setUser(session.user as AuthUser)
      else setUser(null)
      setLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error || null }
  }
  const signOut = async () => { await supabase.auth.signOut() }
  const refreshUser = async () => {
    const { data: { user: u } } = await supabase.auth.getUser()
    if (u) setUser(u as AuthUser)
  }
  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
