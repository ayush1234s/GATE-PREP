import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarClock, CheckCircle2, Mail, MessageSquareText, ShieldAlert, UserX, X } from 'lucide-react'
import { submitAccountConcern } from '@/firebase/firestore'

const DisabledAccountModal = ({ isOpen, userDetails }) => {
  const [concernOpen, setConcernOpen] = useState(false)
  const [concern, setConcern] = useState('')
  const [sending, setSending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleConcernSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      await submitAccountConcern({
        uid: userDetails?.uid,
        name: userDetails?.name,
        email: userDetails?.email,
        studentId: userDetails?.studentId,
        message: concern,
      })
      setSubmitted(true)
      setConcernOpen(false)
      setConcern('')
    } catch (submitError) {
      console.error('[Account] Could not submit deactivation concern:', submitError)
      setError(submitError.message || 'Could not send your message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const disabledUntil = userDetails?.disabledUntil
    ? new Date(userDetails.disabledUntil).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
    : null

  return (
    <>
      <main className="fixed inset-0 z-[90] flex min-h-screen items-center justify-center overflow-y-auto bg-[#080b16] px-5 py-10 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(239,68,68,0.16),transparent_55%)]" />
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-xl rounded-3xl border border-red-400/15 bg-slate-900/90 p-6 text-center shadow-2xl backdrop-blur-xl sm:p-9"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-400/20 bg-red-400/10 text-red-300">
            <UserX className="h-8 w-8" />
          </div>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-red-300/20 bg-red-300/[0.08] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-red-200">
            <ShieldAlert className="h-3.5 w-3.5" /> Account access restricted
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Your account is deactivated</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-300">
            Student website access is temporarily unavailable. If you think this happened by mistake, send your concern to our admin team.
          </p>

          {userDetails && (
            <div className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-950/70 p-4 text-left">
              <p className="font-bold text-white">{userDetails.name || 'Student'}</p>
              <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
                <Mail className="h-4 w-4 shrink-0" /> {userDetails.email}
              </p>
              {userDetails.disabledReason && (
                <p className="mt-4 border-t border-slate-800 pt-3 text-sm leading-6 text-slate-300">
                  <span className="font-bold text-slate-200">Admin note: </span>
                  {userDetails.disabledReason}
                </p>
              )}
              {disabledUntil && (
                <p className="mt-3 flex items-center gap-2 border-t border-slate-800 pt-3 text-sm text-amber-200">
                  <CalendarClock className="h-4 w-4 shrink-0" />
                  Access is scheduled to return {disabledUntil}.
                </p>
              )}
            </div>
          )}

          {submitted && (
            <div role="status" className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4" /> Your concern was sent to the admin team.
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setError('')
              setConcernOpen(true)
            }}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400"
          >
            <MessageSquareText className="h-4 w-4" />
            Send a concern
          </button>
        </motion.section>
      </main>

      <AnimatePresence>
        {concernOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="concern-title">
            <motion.section
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setConcernOpen(false)}
                className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="Close concern form"
              >
                <X className="h-4 w-4" />
              </button>
              <h2 id="concern-title" className="pr-10 text-xl font-black text-white">Tell us about your concern</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Your name and account email will be included so the admin team can review your request.
              </p>
              <form onSubmit={handleConcernSubmit} className="mt-5 space-y-4">
                <label className="block">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Your message</span>
                  <textarea
                    value={concern}
                    onChange={(event) => setConcern(event.target.value)}
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={6}
                    placeholder="Explain why you believe your account should be reactivated..."
                    className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm leading-6 text-white placeholder:text-slate-600 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/20"
                  />
                  <span className="mt-1 block text-right text-xs text-slate-500">{concern.length}/2000</span>
                </label>
                {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? 'Sending…' : 'Send to admin'}
                </button>
              </form>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

export default DisabledAccountModal
