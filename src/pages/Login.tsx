import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { Clock, Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [rippleNonce, setRippleNonce] = useState(0)
  const [demoOpen, setDemoOpen] = useState(false)
  const { signIn, user } = useAuth()
  const { error: showError } = useToast()
  const prefersReducedMotion = useReducedMotion()

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  const enablePointerFX =
    !prefersReducedMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer:fine)').matches

  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const mxSpring = useSpring(mx, { stiffness: 160, damping: 22, mass: 0.6 })
  const mySpring = useSpring(my, { stiffness: 160, damping: 22, mass: 0.6 })

  const cardRotateX = useTransform(mySpring, [-0.5, 0.5], [8, -8])
  const cardRotateY = useTransform(mxSpring, [-0.5, 0.5], [-10, 10])
  const orbX = useTransform(mxSpring, [-0.5, 0.5], [18, -18])
  const orbY = useTransform(mySpring, [-0.5, 0.5], [14, -14])
  const glowX = useTransform(mxSpring, [-0.5, 0.5], ['35%', '65%'])
  const glowY = useTransform(mySpring, [-0.5, 0.5], ['30%', '70%'])

  const ctaRef = useRef<HTMLButtonElement | null>(null)
  const ctaMX = useMotionValue(0)
  const ctaMY = useMotionValue(0)
  const ctaX = useSpring(ctaMX, { stiffness: 260, damping: 18, mass: 0.4 })
  const ctaY = useSpring(ctaMY, { stiffness: 260, damping: 18, mass: 0.4 })

  const onPointerMove = (e: React.PointerEvent) => {
    if (!enablePointerFX) return
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    mx.set(px)
    my.set(py)
    const btn = ctaRef.current
    if (btn) {
      const br = btn.getBoundingClientRect()
      const bx = (e.clientX - br.left) / br.width - 0.5
      const by = (e.clientY - br.top) / br.height - 0.5
      const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v))
      ctaMX.set(clamp(bx) * 10)
      ctaMY.set(clamp(by) * 8)
    }
  }

  const onPointerLeave = () => {
    mx.set(0)
    my.set(0)
    ctaMX.set(0)
    ctaMY.set(0)
  }

  const easeOut: [number, number, number, number] = [0.22, 1, 0.36, 1]
  const container = { hidden: {}, show: { transition: prefersReducedMotion ? {} : { staggerChildren: 0.11, delayChildren: 0.06 } } }
  const fadeUp = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: prefersReducedMotion ? { duration: 0 } : { duration: 0.65, ease: easeOut } } }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { showError('Missing credentials', 'Please enter both email and password'); return }
    setRippleNonce((n) => n + 1)
    setLoading(true)
    const { error } = await signIn(email, password)
    if (error) showError('Login failed', error.message || 'Invalid email or password')
    setLoading(false)
  }

  const demoAccounts = [
    { email: 'admin@company.com', label: 'Administrator', color: 'bg-purple-100 text-purple-700 border-purple-200' },
    { email: 'manager@company.com', label: 'Manager', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    { email: 'employee@company.com', label: 'Employee', color: 'bg-green-100 text-green-700 border-green-200' },
  ]

  const shimmerText = useMemo(() => ({ backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0.92), rgba(255,255,255,0.92), rgba(148,163,184,0.85), rgba(255,255,255,0.92))', backgroundSize: '200% 100%' }), [])
  const portalCoreStyle = useMemo(() => ({ backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.26), rgba(59,130,246,0.14) 26%, rgba(99,102,241,0.10) 42%, transparent 66%)' }), [])

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const starsRef = useRef<Array<{ x: number; y: number; z: number; r: number; vx: number; vy: number; tw: number }>>([])

  useEffect(() => {
    if (prefersReducedMotion) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const resize = () => {
      const { innerWidth: w, innerHeight: h } = window
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    const W = () => window.innerWidth
    const H = () => window.innerHeight
    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const count = Math.min(220, Math.floor((W() * H()) / 9000))
    starsRef.current = Array.from({ length: count }).map(() => ({ x: rand(0, W()), y: rand(0, H()), z: rand(0.15, 1), r: rand(0.7, 1.8), vx: rand(-0.18, 0.18), vy: rand(-0.12, 0.12), tw: rand(0, Math.PI * 2) }))
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(0.033, (t - last) / 1000)
      last = t
      ctx.clearRect(0, 0, W(), H())
      const px = (mxSpring.get() || 0) * 20
      const py = (mySpring.get() || 0) * 14
      for (const s of starsRef.current) {
        s.tw += dt * (0.8 + s.z)
        s.x += (s.vx + px * 0.01) * (40 * dt) * s.z
        s.y += (s.vy + py * 0.01) * (40 * dt) * s.z
        if (s.x < -40) s.x = W() + 40
        if (s.x > W() + 40) s.x = -40
        if (s.y < -40) s.y = H() + 40
        if (s.y > H() + 40) s.y = -40
        const twinkle = 0.65 + 0.35 * Math.sin(s.tw)
        const a = 0.10 + 0.22 * s.z * twinkle
        ctx.beginPath()
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => { window.removeEventListener('resize', resize); if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [prefersReducedMotion, mxSpring, mySpring])

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-6 sm:py-8 overflow-hidden" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <div className="fixed inset-0 pointer-events-none">
        {!prefersReducedMotion && <canvas ref={canvasRef} className="absolute inset-0 opacity-[0.55]" />}
        <div className="absolute inset-0 landing-gradient-shift" style={{ backgroundImage: 'linear-gradient(135deg, rgba(37,99,235,0.45), rgba(2,6,23,1), rgba(67,56,202,0.55))' }} />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: `linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)`, backgroundSize: '70px 70px' }} />
        <motion.div className="absolute inset-0 cosmic-noise" animate={prefersReducedMotion ? undefined : { opacity: [0.16, 0.24, 0.18] }} transition={prefersReducedMotion ? { duration: 0 } : { duration: 6, ease: 'easeInOut', repeat: Infinity }} />
        <motion.div className="absolute inset-0 cosmic-scanlines" animate={prefersReducedMotion ? undefined : { y: [0, 10, 0] }} transition={prefersReducedMotion ? { duration: 0 } : { duration: 3.6, ease: 'easeInOut', repeat: Infinity }} />
        <motion.div className="absolute -top-24 -right-24 w-[420px] h-[420px] bg-primary-500/20 rounded-full blur-[120px]" initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.92 }} animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: [0, -20, 10, 0], y: [0, 12, -10, 0], scale: [1, 1.06, 0.98, 1] }} transition={prefersReducedMotion ? { duration: 0 } : { duration: 14, ease: 'easeInOut', repeat: Infinity }} style={enablePointerFX ? { x: orbX, y: orbY } : undefined} />
        <motion.div className="absolute -bottom-28 -left-28 w-[520px] h-[520px] bg-indigo-500/18 rounded-full blur-[130px]" initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.92 }} animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: [0, 18, -14, 0], y: [0, -14, 16, 0], scale: [1, 1.08, 0.97, 1] }} transition={prefersReducedMotion ? { duration: 0 } : { duration: 18, ease: 'easeInOut', repeat: Infinity, delay: 0.6 }} style={enablePointerFX ? { x: orbX, y: orbY } : undefined} />
        <motion.div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[260px] h-[260px] bg-sky-500/10 rounded-full blur-[90px]" animate={prefersReducedMotion ? undefined : { y: [0, -10, 0, 12, 0] }} transition={prefersReducedMotion ? { duration: 0 } : { duration: 10, ease: 'easeInOut', repeat: Infinity }} style={enablePointerFX ? { x: orbX } : undefined} />
      </div>
      <motion.div className="relative w-full max-w-md sm:max-w-[460px] max-h-[calc(100vh-3rem)] sm:max-h-[calc(100vh-4rem)]" variants={container} initial="hidden" animate="show">
        {!prefersReducedMotion && (
          <motion.div aria-hidden="true" className="pointer-events-none absolute -inset-10 -z-10" style={portalCoreStyle} animate={{ opacity: [0.25, 0.55, 0.25], scale: [0.92, 1.05, 0.92], rotate: [0, 8, 0] }} transition={{ duration: 7.5, ease: 'easeInOut', repeat: Infinity }} />
        )}
        <motion.div variants={fadeUp} className="text-center mb-5 sm:mb-6">
          <div className="mx-auto relative h-14 w-14 sm:h-16 sm:w-16">
            <div className="absolute -inset-2 rounded-[22px] bg-gradient-to-r from-primary-500/40 via-indigo-500/30 to-primary-500/40 blur-lg opacity-60 animate-pulse-slow" />
            <div className="relative h-14 w-14 sm:h-16 sm:w-16 bg-white/5 rounded-2xl flex items-center justify-center ring-1 ring-white/10 shadow-strong shadow-primary-500/10">
              <Clock className="h-8 w-8 sm:h-9 sm:w-9 text-primary-200" />
            </div>
          </div>
          <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">Welcome back to <span className="bg-clip-text text-transparent landing-text-shine" style={shimmerText}>AttendEase</span></h2>
          <p className="mt-1.5 text-slate-400 leading-relaxed text-sm sm:text-base">Check-ins, leave, and team visibility—powered by a cosmic UI.</p>
        </motion.div>
        <motion.div variants={fadeUp} className="cosmic-border cosmic-glow rounded-3xl bg-white/[0.06] border border-white/10 shadow-strong shadow-black/40 backdrop-blur-xl overflow-hidden" style={enablePointerFX ? { transformStyle: 'preserve-3d', rotateX: cardRotateX, rotateY: cardRotateY } : undefined} whileHover={enablePointerFX ? { scale: 1.01 } : undefined} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
          <div className="pointer-events-none absolute inset-0 opacity-70">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.20),transparent_55%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_75%,rgba(99,102,241,0.18),transparent_60%)]" />
          </div>
          {!prefersReducedMotion && (
            <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-80" style={{ backgroundImage: 'radial-gradient(circle at var(--gx) var(--gy), rgba(56,189,248,0.22), rgba(59,130,246,0.12) 28%, transparent 58%)', '--gx': glowX, '--gy': glowY }} />
          )}
          <div className="p-5 sm:p-7">
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-200 mb-2">Email address</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Mail className="h-5 w-5 text-slate-400" /></div>
                  <motion.input whileFocus={prefersReducedMotion ? undefined : { scale: 1.01 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-2xl bg-black/25 border border-white/10 px-4 py-3 pl-10 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-primary-400/55 focus:ring-2 focus:ring-primary-500/25" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-200 mb-2">Password</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Lock className="h-5 w-5 text-slate-400" /></div>
                  <motion.input whileFocus={prefersReducedMotion ? undefined : { scale: 1.01 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required className="w-full rounded-2xl bg-black/25 border border-white/10 px-4 py-3 pl-10 pr-11 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-primary-400/55 focus:ring-2 focus:ring-primary-500/25" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button type="button" className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white transition-colors" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                </div>
              </div>
              <motion.button type="submit" disabled={loading} whileHover={prefersReducedMotion || loading ? undefined : { scale: 1.03 }} whileTap={prefersReducedMotion || loading ? undefined : { scale: 0.98 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }} className="landing-cta w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary-500 hover:bg-primary-400 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3.5 shadow-lg shadow-primary-500/25 hover:shadow-primary-500/55 transition-all" ref={ctaRef} style={enablePointerFX ? { x: ctaX, y: ctaY } : undefined}>
                {!prefersReducedMotion && (
                  <motion.span aria-hidden="true" className="absolute inset-0 rounded-2xl ring-1 ring-white/10" animate={loading ? undefined : { boxShadow: ['0 0 0 rgba(0,0,0,0)', '0 0 24px rgba(59,130,246,0.38)', '0 0 0 rgba(0,0,0,0)'] }} transition={loading ? { duration: 0 } : { duration: 2.0, ease: 'easeInOut', repeat: Infinity }} />
                )}
                {!prefersReducedMotion && (
                  <motion.span key={rippleNonce} className="portal-ripple" initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: [0, 0.28, 0], scale: [0.3, 1.25, 1.8] }} transition={{ duration: 1.1, ease: easeOut }} />
                )}
                {loading ? (
                  <span className="flex items-center justify-center"><span className="animate-spin rounded-full h-5 w-5 border-2 border-white/70 border-t-transparent mr-2" />Signing in...</span>
                ) : (
                  <><span>Sign in</span><motion.span className="inline-flex" initial={false} whileHover={prefersReducedMotion ? undefined : { x: 3 }} transition={{ type: 'spring', stiffness: 520, damping: 30 }}><ArrowRight className="h-5 w-5" /></motion.span></>
                )}
              </motion.button>
            </form>
            <div className="mt-6 pt-4 border-t border-white/10">
              <button type="button" onClick={() => setDemoOpen((v) => !v)} className="w-full flex items-center justify-between text-sm text-slate-300 hover:text-white transition-colors" aria-expanded={demoOpen}>
                <span className="font-medium">Demo accounts</span>
                <span className="text-xs text-slate-400">{demoOpen ? 'Hide' : 'Show'}</span>
              </button>
              <AnimatePresence initial={false}>
                {demoOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.35, ease: easeOut }} className="overflow-hidden">
                    <div className="mt-3 space-y-2">
                      {demoAccounts.map((account, i) => (
                        <motion.button key={account.email} onClick={() => { setEmail(account.email); setPassword('demo123') }} whileHover={prefersReducedMotion ? undefined : { y: -2 }} whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }} transition={{ type: 'spring', stiffness: 420, damping: 30, delay: prefersReducedMotion ? 0 : i * 0.02 }} className="w-full flex items-center justify-between px-4 py-2.5 text-sm border rounded-2xl bg-white/[0.04] border-white/10 hover:border-primary-400/30 hover:bg-white/[0.06] transition-all">
                          <span className="font-semibold text-white">{account.label}</span>
                          <span className="text-xs text-slate-400">{account.email}</span>
                        </motion.button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 text-center mt-3">Password: <code className="bg-white/10 px-1.5 py-0.5 rounded">demo123</code></p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
        <motion.p variants={fadeUp} className="text-center text-slate-500 text-xs sm:text-sm mt-5">© {new Date().getFullYear()} AttendEase. All rights reserved.</motion.p>
      </motion.div>
    </div>
  )
}
