import React from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Clock, Calendar, Users, CheckCircle, ArrowRight } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'

export function Landing() {
  const { user, loading } = useAuth()
  const prefersReducedMotion = useReducedMotion()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-primary-500 border-t-transparent" />
      </div>
    )
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  const features = [
    {
      icon: Clock,
      title: 'One-tap check-in',
      description: 'Clock in and out in seconds. Late check-ins tracked automatically.',
    },
    {
      icon: Calendar,
      title: 'Leave in one place',
      description: 'Request time off and get manager approval without the paperwork.',
    },
    {
      icon: Users,
      title: 'Team visibility',
      description: 'Managers see who's in, who's late, and who's on leave—in real time.',
    },
  ]

  const easeOut: [number, number, number, number] = [0.22, 1, 0.36, 1]

  const fadeUp = {
    hidden: { opacity: 0, y: 18 },
    show: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion ? { duration: 0 } : { duration: 0.65, ease: easeOut },
    },
  }

  const container = {
    hidden: {},
    show: {
      transition: prefersReducedMotion ? {} : { staggerChildren: 0.12, delayChildren: 0.05 },
    },
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white overflow-hidden">
      {/* Animated gradient mesh */}
      <div className="fixed inset-0 pointer-events-none">
        <div
          className="absolute inset-0 landing-gradient-shift"
          style={{
            backgroundImage:
              'linear-gradient(135deg, rgba(30,64,175,0.42), rgba(2,6,23,1), rgba(67,56,202,0.45))',
          }}
        />
        <motion.div
          className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary-500/20 rounded-full blur-[120px]"
          initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.9 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  x: [0, 26, -18, 0],
                  y: [0, -16, 18, 0],
                  scale: [1, 1.06, 0.98, 1],
                }
          }
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 14, ease: 'easeInOut', repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/15 rounded-full blur-[100px]"
          initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.9 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  x: [0, -32, 14, 0],
                  y: [0, -20, 12, 0],
                  scale: [1, 1.08, 0.97, 1],
                }
          }
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 18, ease: 'easeInOut', repeat: Infinity, delay: 0.6 }}
        />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative z-10">
        {/* Nav */}
        <nav className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-5 md:py-6">
          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-primary-500/40 via-indigo-500/30 to-primary-500/40 blur-md opacity-60 animate-pulse-slow" />
              <div className="relative h-9 w-9 rounded-xl bg-white/5 flex items-center justify-center ring-1 ring-primary-400/30">
                <Clock className="h-5 w-5 text-primary-300" />
              </div>
            </div>
            <span className="font-semibold text-white text-lg tracking-tight">AttendEase</span>
          </div>
          <Link
            to="/login"
            className="text-sm font-medium text-slate-300 hover:text-white transition-colors py-2 px-4 rounded-lg hover:bg-white/5"
          >
            Sign in
          </Link>
        </nav>

        {/* Hero */}
        <section className="px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 md:pt-24 pb-16 md:pb-24">
          <motion.div className="max-w-4xl mx-auto text-center" variants={container} initial="hidden" animate="show">
            <motion.div
              variants={fadeUp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-slate-300 text-sm font-medium mb-8"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Built for modern teams
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6"
            >
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-400 landing-text-shine">
                AttendEase
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="text-lg sm:text-xl md:text-2xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              Clock in smarter. Leave managed. Team visible.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <motion.div
                whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="w-full sm:w-auto"
              >
                <Link
                  to="/login"
                  className="landing-cta group inline-flex items-center justify-center gap-2 w-full px-8 py-4 rounded-2xl bg-primary-500 hover:bg-primary-400 text-white font-semibold text-base shadow-lg shadow-primary-500/25 hover:shadow-primary-500/50 transition-all duration-300"
                >
                  Get started
                  <motion.span
                    className="inline-flex"
                    initial={false}
                    whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 30 }}
                  >
                    <ArrowRight className="h-5 w-5" />
                  </motion.span>
                </Link>
              </motion.div>
              <span className="text-slate-500 text-sm">No signup required for demo</span>
            </motion.div>
          </motion.div>
        </section>

        {/* Features */}
        <section className="px-4 sm:px-6 lg:px-8 py-16 md:py-24 border-t border-white/5">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-white mb-4">
              Everything in one place
            </h2>
            <p className="text-slate-400 text-center max-w-xl mx-auto mb-12">
              Check-in, leave requests, and team overview—without the spreadsheets.
            </p>

            <div className="grid sm:grid-cols-3 gap-6 md:gap-8">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                  whileInView={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.55, ease: easeOut, delay: 0.06 * i }}
                  whileHover={prefersReducedMotion ? undefined : { y: -6 }}
                  className="group relative p-6 md:p-8 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-primary-400/40 hover:bg-white/[0.06] transition-all duration-400 hover:shadow-strong hover:shadow-primary-500/10"
                >
                  <div className="h-12 w-12 rounded-xl bg-primary-500/20 flex items-center justify-center mb-5 ring-1 ring-primary-400/20 group-hover:bg-primary-500/30 transition-colors">
                    <feature.icon className="h-6 w-6 text-primary-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
                  <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                    <CheckCircle className="h-5 w-5 text-emerald-500" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 sm:px-6 lg:px-8 py-16 md:py-20 border-t border-white/5">
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-slate-400 mb-6">Ready to simplify attendance?</p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold transition-all duration-300 hover:scale-[1.02]"
            >
              Sign in to AttendEase
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </section>

        <footer className="px-4 py-6 text-center text-slate-500 text-sm border-t border-white/5">
          © {new Date().getFullYear()} AttendEase. Attendance that just works.
        </footer>
      </div>
    </div>
  )
}
