import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { subscribeToServerStatus } from '@/firebase/firestore'
import MaintenancePage from '@/pages/MaintenancePage'
import { getMaintenancePageKey } from '@/utils/maintenance'

const LiveTransition = () => (
  <main className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-hidden bg-[#080b16] px-6 text-white">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(16,185,129,0.16),transparent_55%)]" />
    <motion.section
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative text-center"
      aria-live="polite"
    >
      <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.08] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        Service restored
      </div>
      <div aria-label="LIVE" className="flex justify-center gap-2 font-mono text-7xl font-black tracking-[0.18em] text-emerald-300 sm:text-9xl">
        {'LIVE'.split('').map((letter, index) => (
          <motion.span
            key={letter}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.22, duration: 0.2 }}
          >
            {letter}
          </motion.span>
        ))}
      </div>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.95, duration: 0.35 }}
        className="mt-4 text-lg font-semibold text-slate-300"
      >
        Website is live
      </motion.p>
      <div className="mx-auto mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 2.4, ease: 'linear' }}
          className="h-full rounded-full bg-emerald-400"
        />
      </div>
    </motion.section>
  </main>
)

const MaintenanceGate = ({ children }) => {
  const location = useLocation()
  const { isAccountDisabled } = useAuth()
  const [serverStatus, setServerStatus] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [retry, setRetry] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [showLiveTransition, setShowLiveTransition] = useState(false)
  const previousMaintenanceKey = useRef(null)
  const isAdminRoute = location.pathname.startsWith('/admin')
  const pageKey = getMaintenancePageKey(location.pathname)
  const startsAt = serverStatus?.startsAt?.toMillis
    ? serverStatus.startsAt.toMillis()
    : Number(serverStatus?.startsAt)
  const expectedLiveAt = serverStatus?.expectedLiveAt?.toMillis
    ? serverStatus.expectedLiveAt.toMillis()
    : Number(serverStatus?.expectedLiveAt)
  const hasScheduledStart = Number.isFinite(startsAt) && startsAt > 0
  const hasScheduledEnd = Number.isFinite(expectedLiveAt) && expectedLiveAt > 0
  const maintenanceIsActive = Boolean(serverStatus?.enabled) &&
    (!hasScheduledStart || now >= startsAt) &&
    (!hasScheduledEnd || now < expectedLiveAt)
  const pageSettings = pageKey ? serverStatus?.pages?.[pageKey] : null
  const pageStartsAt = pageSettings?.startsAt?.toMillis
    ? pageSettings.startsAt.toMillis()
    : Number(pageSettings?.startsAt)
  const pageExpectedLiveAt = pageSettings?.expectedLiveAt?.toMillis
    ? pageSettings.expectedLiveAt.toMillis()
    : Number(pageSettings?.expectedLiveAt)
  const pageHasScheduledStart = Number.isFinite(pageStartsAt) && pageStartsAt > 0
  const pageHasScheduledEnd = Number.isFinite(pageExpectedLiveAt) && pageExpectedLiveAt > 0
  const pageMaintenanceIsActive = Boolean(pageSettings?.enabled) &&
    (!pageHasScheduledStart || now >= pageStartsAt) &&
    (!pageHasScheduledEnd || now < pageExpectedLiveAt)
  const activeMaintenanceKey = maintenanceIsActive
    ? 'global'
    : pageMaintenanceIsActive ? `page:${pageKey}` : null
  const activeMaintenance = maintenanceIsActive ? serverStatus : pageSettings

  useEffect(() => {
    setServerStatus(null)
    setLoadError(null)
    return subscribeToServerStatus(
      (status) => {
        setServerStatus(status)
        setNow(Date.now())
      },
      (error) => {
        console.error('[Maintenance] Could not load server status:', error)
        setLoadError(error)
      }
    )
  }, [retry])

  useEffect(() => {
    const globalHasSchedule = serverStatus?.enabled &&
      (serverStatus.startsAt || serverStatus.expectedLiveAt)
    const pageHasSchedule = pageSettings?.enabled &&
      (pageSettings.startsAt || pageSettings.expectedLiveAt)
    if (!globalHasSchedule && !pageHasSchedule) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [serverStatus, pageSettings])

  useEffect(() => {
    if (isAdminRoute) {
      previousMaintenanceKey.current = null
      setShowLiveTransition(false)
    } else if (activeMaintenanceKey) {
      previousMaintenanceKey.current = activeMaintenanceKey
      setShowLiveTransition(false)
    } else if (previousMaintenanceKey.current) {
      const previousKey = previousMaintenanceKey.current
      previousMaintenanceKey.current = null
      if (previousKey === 'global' || previousKey === `page:${pageKey}`) {
        setShowLiveTransition(true)
      }
    }
  }, [activeMaintenanceKey, isAdminRoute, pageKey])

  useEffect(() => {
    if (!showLiveTransition) return undefined
    const timer = window.setTimeout(() => setShowLiveTransition(false), 2700)
    return () => window.clearTimeout(timer)
  }, [showLiveTransition])

  if (isAdminRoute) return children
  if (isAccountDisabled) return null

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md rounded-3xl border border-amber-400/20 bg-slate-900 p-8 text-center shadow-2xl"
        >
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-black">We can’t check the server status</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Please try again in a moment. The site will remain unavailable until its status can be confirmed.
          </p>
          <button
            type="button"
            onClick={() => setRetry(value => value + 1)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-400"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </motion.section>
      </main>
    )
  }

  if (serverStatus === null) {
    return <LoadingSpinner fullScreen label="Checking server status…" />
  }

  if (activeMaintenanceKey) {
    return (
      <MaintenancePage
        expectedLiveAt={maintenanceIsActive
          ? (hasScheduledEnd ? expectedLiveAt : null)
          : (pageHasScheduledEnd ? pageExpectedLiveAt : null)}
        message={activeMaintenance.message}
      />
    )
  }

  if (showLiveTransition) {
    return <LiveTransition />
  }

  return children
}

export default MaintenanceGate
