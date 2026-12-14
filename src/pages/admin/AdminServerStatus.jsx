import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarClock, CheckCircle2, LoaderCircle, Radio, Server, ShieldAlert, TriangleAlert } from 'lucide-react'
import { subscribeToServerStatus, updatePageMaintenance, updateServerStatus } from '@/firebase/firestore'
import { MAINTENANCE_PAGES } from '@/utils/maintenance'
import toast from 'react-hot-toast'

const toDateTimeInput = (timestamp) => {
  const value = timestamp?.toMillis ? timestamp.toMillis() : Number(timestamp)
  if (!Number.isFinite(value) || value <= 0) return ''
  const date = new Date(value)
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

const AdminServerStatus = () => {
  const [settings, setSettings] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false)
  const [startsAt, setStartsAt] = useState('')
  const [expectedLiveAt, setExpectedLiveAt] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [selectedPage, setSelectedPage] = useState(MAINTENANCE_PAGES[0].key)
  const [pageEnabled, setPageEnabled] = useState(false)
  const [pageStartsAt, setPageStartsAt] = useState('')
  const [pageExpectedLiveAt, setPageExpectedLiveAt] = useState('')
  const [pageMessage, setPageMessage] = useState('')
  const [savingPage, setSavingPage] = useState(false)

  useEffect(() => subscribeToServerStatus(
    (status) => {
      setSettings(status)
      setMaintenanceEnabled(Boolean(status.enabled))
      setStartsAt(toDateTimeInput(status.startsAt))
      setExpectedLiveAt(toDateTimeInput(status.expectedLiveAt))
      setMessage(status.message || '')
      setLoadError(false)
    },
    (error) => {
      console.error('[Admin] Could not load server status:', error)
      setLoadError(true)
    }
  ), [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const pageSettings = settings?.pages?.[selectedPage] || {}

  useEffect(() => {
    setPageEnabled(Boolean(pageSettings.enabled))
    setPageStartsAt(toDateTimeInput(pageSettings.startsAt))
    setPageExpectedLiveAt(toDateTimeInput(pageSettings.expectedLiveAt))
    setPageMessage(pageSettings.message || '')
  }, [
    selectedPage,
    pageSettings.enabled,
    pageSettings.startsAt,
    pageSettings.expectedLiveAt,
    pageSettings.message,
  ])

  const storedEnd = settings?.expectedLiveAt?.toMillis
    ? settings.expectedLiveAt.toMillis()
    : Number(settings?.expectedLiveAt)
  const storedStart = settings?.startsAt?.toMillis
    ? settings.startsAt.toMillis()
    : Number(settings?.startsAt)
  const hasScheduledEnd = Number.isFinite(storedEnd) && storedEnd > 0
  const hasScheduledStart = Number.isFinite(storedStart) && storedStart > 0
  const isScheduledLive = Boolean(settings?.enabled) && hasScheduledEnd && storedEnd <= now
  const isScheduledToStart = Boolean(settings?.enabled) && hasScheduledStart &&
    storedStart > now && (!hasScheduledEnd || storedEnd > now)
  const isPublicMaintenanceActive = Boolean(settings?.enabled) &&
    (!hasScheduledStart || now >= storedStart) && !isScheduledLive
  const pageStoredStart = pageSettings.startsAt?.toMillis
    ? pageSettings.startsAt.toMillis()
    : Number(pageSettings.startsAt)
  const pageStoredEnd = pageSettings.expectedLiveAt?.toMillis
    ? pageSettings.expectedLiveAt.toMillis()
    : Number(pageSettings.expectedLiveAt)
  const pageHasStart = Number.isFinite(pageStoredStart) && pageStoredStart > 0
  const pageHasEnd = Number.isFinite(pageStoredEnd) && pageStoredEnd > 0
  const pageIsScheduledLive = Boolean(pageSettings.enabled) && pageHasEnd && pageStoredEnd <= now
  const pageIsScheduledToStart = Boolean(pageSettings.enabled) && pageHasStart &&
    pageStoredStart > now && (!pageHasEnd || pageStoredEnd > now)
  const pageIsInMaintenance = Boolean(pageSettings.enabled) &&
    (!pageHasStart || now >= pageStoredStart) && !pageIsScheduledLive

  useEffect(() => {
    if (isScheduledLive) setMaintenanceEnabled(false)
  }, [isScheduledLive])

  useEffect(() => {
    if (pageIsScheduledLive) setPageEnabled(false)
  }, [pageIsScheduledLive])

  const handleSave = async (event) => {
    event.preventDefault()
    const startTime = startsAt ? new Date(startsAt).getTime() : null
    const liveTime = expectedLiveAt ? new Date(expectedLiveAt).getTime() : null

    if ((startsAt && !Number.isFinite(startTime)) || (expectedLiveAt && !Number.isFinite(liveTime))) {
      toast.error('Choose valid maintenance dates and times.')
      return
    }

    if (maintenanceEnabled && liveTime && liveTime <= Date.now()) {
      toast.error('Choose a future live date and time, or clear the schedule.')
      return
    }

    if (maintenanceEnabled && startTime && liveTime && liveTime <= startTime) {
      toast.error('The live time must be after the maintenance start time.')
      return
    }

    setSaving(true)
    try {
      await updateServerStatus({
        enabled: maintenanceEnabled,
        startsAt: startTime,
        expectedLiveAt: liveTime,
        message: message.trim(),
      })
      toast.success(maintenanceEnabled
        ? (startTime && startTime > Date.now() ? 'Maintenance is scheduled.' : 'Maintenance settings are live.')
        : 'The website is live for visitors.')
    } catch (error) {
      console.error('[Admin] Could not save server status:', error)
      toast.error('Could not save server settings. Check your connection and permissions.')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePage = async (event) => {
    event.preventDefault()
    const startTime = pageStartsAt ? new Date(pageStartsAt).getTime() : null
    const liveTime = pageExpectedLiveAt ? new Date(pageExpectedLiveAt).getTime() : null

    if ((pageStartsAt && !Number.isFinite(startTime)) ||
        (pageExpectedLiveAt && !Number.isFinite(liveTime))) {
      toast.error('Choose valid maintenance dates and times.')
      return
    }

    if (pageEnabled && liveTime && liveTime <= Date.now()) {
      toast.error('Choose a future live date and time, or clear the schedule.')
      return
    }

    if (pageEnabled && startTime && liveTime && liveTime <= startTime) {
      toast.error('The live time must be after the maintenance start time.')
      return
    }

    setSavingPage(true)
    try {
      await updatePageMaintenance(selectedPage, {
        enabled: pageEnabled,
        startsAt: startTime,
        expectedLiveAt: liveTime,
        message: pageMessage.trim(),
      })
      const pageLabel = MAINTENANCE_PAGES.find(page => page.key === selectedPage)?.label
      toast.success(pageEnabled
        ? `${pageLabel} maintenance settings saved.`
        : `${pageLabel} is available to visitors.`)
    } catch (error) {
      console.error('[Admin] Could not save page maintenance:', error)
      toast.error('Could not save page maintenance. Check your connection and permissions.')
    } finally {
      setSavingPage(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-5xl space-y-6 pb-12"
    >
      <section className="relative overflow-hidden rounded-3xl border border-indigo-800/40 bg-gradient-to-br from-indigo-950 via-slate-950 to-slate-950 p-6 text-white shadow-2xl md:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-300/10 px-3 py-1 text-xs font-bold text-indigo-200">
              <Server className="h-3.5 w-3.5" /> Website availability
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight">Server status</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              Temporarily block the student website while you work on it. Visitors see only the maintenance page; admin routes remain available.
            </p>
          </div>
          <div className={`inline-flex shrink-0 items-center gap-2 self-start rounded-2xl border px-4 py-3 text-sm font-extrabold sm:self-auto ${
            isPublicMaintenanceActive
              ? 'border-amber-400/20 bg-amber-400/10 text-amber-200'
              : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
          }`}>
            {isPublicMaintenanceActive
              ? <ShieldAlert className="h-4 w-4" />
              : isScheduledToStart ? <CalendarClock className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {isPublicMaintenanceActive
              ? 'Maintenance mode'
              : isScheduledToStart ? 'Maintenance scheduled' : 'Website is live'}
          </div>
        </div>
      </section>

      {loadError && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <p>Server settings could not be loaded. Check your Firestore connection and permissions before changing availability.</p>
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-8">
        <div className="flex flex-col gap-5 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-white">Visitor access</h3>
            <p className="mt-1 text-sm text-slate-400">Choose whether the public website is available.</p>
          </div>
          <div className="flex rounded-2xl border border-slate-700 bg-slate-950 p-1.5" role="group" aria-label="Website availability">
            <button
              type="button"
              onClick={() => setMaintenanceEnabled(false)}
              aria-pressed={!maintenanceEnabled}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                !maintenanceEnabled ? 'bg-emerald-500/15 text-emerald-300 shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2"><Radio className="h-4 w-4" /> Live</span>
            </button>
            <button
              type="button"
              onClick={() => setMaintenanceEnabled(true)}
              aria-pressed={maintenanceEnabled}
              className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                maintenanceEnabled ? 'bg-amber-400/15 text-amber-200 shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Maintenance</span>
            </button>
          </div>
        </div>

        <div className="grid gap-6 py-6 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-200">
              <CalendarClock className="h-4 w-4 text-indigo-300" /> Maintenance start date and time
            </span>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white [color-scheme:dark] focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20"
            />
            <span className="mt-2 block text-xs leading-5 text-slate-500">
              Optional. Leave blank to start maintenance as soon as you save. You can schedule it for later today.
            </span>
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-200">
              <CalendarClock className="h-4 w-4 text-indigo-300" /> Expected live date and time
            </span>
            <input
              type="datetime-local"
              value={expectedLiveAt}
              onChange={(event) => setExpectedLiveAt(event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white [color-scheme:dark] focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20"
            />
            <span className="mt-2 block text-xs leading-5 text-slate-500">
              Optional. The public website automatically becomes available at this time.
            </span>
          </label>

          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-bold text-slate-200">Message for visitors</span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={240}
              rows={3}
              placeholder="We’re making improvements and will be back shortly."
              className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20"
            />
            <span className="mt-2 block text-right text-xs text-slate-500">{message.length}/240</span>
          </label>
        </div>

        {isScheduledLive && (
          <div className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
            The scheduled return time has passed. The public website is live automatically.
          </div>
        )}
        {isScheduledToStart && (
          <div className="mb-5 rounded-2xl border border-indigo-400/20 bg-indigo-400/10 px-4 py-3 text-sm text-indigo-200">
            Maintenance is scheduled to begin {new Date(storedStart).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}. The website remains available until then.
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-slate-500">
            Changes apply to visitors in real time. Your admin portal stays accessible.
          </p>
          <button
            type="submit"
            disabled={saving || loadError || settings === null}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {saving ? 'Saving…' : 'Save server settings'}
          </button>
        </div>
      </form>

      <form onSubmit={handleSavePage} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-8">
        <div className="flex flex-col gap-5 border-b border-slate-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-3 py-1 text-xs font-bold text-cyan-200">
              <Server className="h-3.5 w-3.5" /> Individual page control
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-white">Page maintenance</h3>
            <p className="mt-1 max-w-xl text-sm leading-6 text-slate-400">
              Take one client page offline while the rest of the website stays available.
            </p>
          </div>
          <div className={`inline-flex items-center gap-2 self-start rounded-xl border px-3 py-2 text-xs font-extrabold ${
            pageIsInMaintenance
              ? 'border-amber-400/20 bg-amber-400/10 text-amber-200'
              : pageIsScheduledToStart
                ? 'border-cyan-400/20 bg-cyan-400/10 text-cyan-200'
                : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
          }`}>
            {pageIsInMaintenance
              ? 'Page in maintenance'
              : pageIsScheduledToStart ? 'Maintenance scheduled' : 'Page is live'}
          </div>
        </div>

        <div className="grid gap-6 py-6 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-slate-200">Choose a client page</span>
            <select
              value={selectedPage}
              onChange={(event) => setSelectedPage(event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            >
              {MAINTENANCE_PAGES.map(page => (
                <option key={page.key} value={page.key}>{page.label}</option>
              ))}
            </select>
            <span className="mt-2 block text-xs leading-5 text-slate-500">
              Subject units and lecture pages can be managed separately.
            </span>
          </label>

          <div>
            <span className="mb-2 block text-sm font-bold text-slate-200">Selected page availability</span>
            <div className="flex w-fit rounded-2xl border border-slate-700 bg-slate-950 p-1.5" role="group" aria-label="Selected page availability">
              <button
                type="button"
                onClick={() => setPageEnabled(false)}
                aria-pressed={!pageEnabled}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  !pageEnabled ? 'bg-emerald-500/15 text-emerald-300 shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2"><Radio className="h-4 w-4" /> Live</span>
              </button>
              <button
                type="button"
                onClick={() => setPageEnabled(true)}
                aria-pressed={pageEnabled}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  pageEnabled ? 'bg-amber-400/15 text-amber-200 shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Maintenance</span>
              </button>
            </div>
          </div>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-200">
              <CalendarClock className="h-4 w-4 text-cyan-300" /> Maintenance start date and time
            </span>
            <input
              type="datetime-local"
              value={pageStartsAt}
              onChange={(event) => setPageStartsAt(event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white [color-scheme:dark] focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
            <span className="mt-2 block text-xs leading-5 text-slate-500">
              Optional. Leave blank to take the page offline immediately after saving.
            </span>
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-200">
              <CalendarClock className="h-4 w-4 text-cyan-300" /> Expected live date and time
            </span>
            <input
              type="datetime-local"
              value={pageExpectedLiveAt}
              onChange={(event) => setPageExpectedLiveAt(event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white [color-scheme:dark] focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
            <span className="mt-2 block text-xs leading-5 text-slate-500">
              Optional. The selected page returns automatically at this time.
            </span>
          </label>

          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-bold text-slate-200">Message for this page</span>
            <textarea
              value={pageMessage}
              onChange={(event) => setPageMessage(event.target.value)}
              maxLength={240}
              rows={3}
              placeholder="This page is being updated. Please visit again soon."
              className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
            <span className="mt-2 block text-right text-xs text-slate-500">{pageMessage.length}/240</span>
          </label>
        </div>

        {pageIsScheduledToStart && (
          <div className="mb-5 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-200">
            This page stays available until {new Date(pageStoredStart).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}.
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-slate-500">
            Page maintenance affects only the selected client page. Admin routes and other pages remain available.
          </p>
          <button
            type="submit"
            disabled={savingPage || loadError || settings === null}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-cyan-950/30 transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingPage ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {savingPage ? 'Saving…' : 'Save page maintenance'}
          </button>
        </div>
      </form>

      <div className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 text-xs leading-5 text-slate-400">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        Scheduled return is enforced by the website client. If the site is deployed with a service worker or a CDN cache, ensure those layers do not serve stale app files.
      </div>
    </motion.div>
  )
}

export default AdminServerStatus
