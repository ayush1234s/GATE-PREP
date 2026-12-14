import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock3, Mail, MessageSquareText, UserCheck, UserRound, UserX } from 'lucide-react'
import {
  resolveAccountConcern,
  setUserDisabled,
  subscribeToAccountConcerns,
} from '@/firebase/firestore'
import toast from 'react-hot-toast'

const formatDateTime = (timestamp) => {
  if (!timestamp) return '—'
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const AdminAccountConcerns = () => {
  const [concerns, setConcerns] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [activatingId, setActivatingId] = useState(null)

  useEffect(() => subscribeToAccountConcerns(
    (items) => {
      setConcerns(items)
      setLoadError(false)
      setLoading(false)
    },
    (error) => {
      console.error('[Admin] Could not load account concerns:', error)
      setLoadError(true)
      setLoading(false)
    }
  ), [])

  const handleActivate = async (concern) => {
    if (!concern.uid) {
      toast.error('This concern has no linked account ID; activate the user from Users Control.')
      return
    }

    setActivatingId(concern.id)
    try {
      await setUserDisabled(concern.uid, false)
    } catch (error) {
      console.error('[Admin] Could not activate account from concern:', error)
      toast.error('Could not activate this account: ' + error.message)
      setActivatingId(null)
      return
    }

    try {
      await resolveAccountConcern(concern.id)
      toast.success(`${concern.name || 'User'} account activated and concern resolved.`)
    } catch (error) {
      console.error('[Admin] Account activated, but concern could not be resolved:', error)
      toast.error('Account activated, but the concern could not be marked resolved.')
    } finally {
      setActivatingId(null)
    }
  }

  const openCount = concerns.filter(concern => concern.status !== 'resolved').length

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-5xl space-y-6 pb-12"
    >
      <header className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-300/[0.08] px-3 py-1 text-xs font-bold text-indigo-200">
              <MessageSquareText className="h-3.5 w-3.5" /> Account support
            </span>
            <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">User concerns</h1>
            <p className="mt-2 text-sm text-slate-400">Review account deactivation requests and reactivate users when appropriate.</p>
          </div>
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm font-bold text-amber-200">
            {openCount} open {openCount === 1 ? 'concern' : 'concerns'}
          </div>
        </div>
      </header>

      {loadError && (
        <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
          Could not load concerns. Check Firestore access and try refreshing this page.
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-12 text-center text-sm text-slate-400">
          Loading user concerns…
        </div>
      ) : concerns.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-12 text-center">
          <MessageSquareText className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 font-bold text-slate-300">No concerns received</p>
          <p className="mt-1 text-sm text-slate-500">Messages from deactivated users will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {concerns.map((concern) => {
            const isResolved = concern.status === 'resolved'
            return (
              <motion.article
                key={concern.id}
                layout
                className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-lg sm:p-6"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                        isResolved
                          ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
                          : 'border-amber-400/20 bg-amber-400/10 text-amber-200'
                      }`}>
                        {isResolved ? <CheckCircle2 className="h-3 w-3" /> : <Clock3 className="h-3 w-3" />}
                        {isResolved ? 'Resolved' : 'Open'}
                      </span>
                      <span className="text-xs text-slate-500">Received {formatDateTime(concern.createdAt)}</span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      <span className="inline-flex items-center gap-2 font-bold text-white">
                        <UserRound className="h-4 w-4 text-indigo-300" /> {concern.name || 'Student'}
                      </span>
                      <span className="inline-flex items-center gap-2 text-slate-300">
                        <Mail className="h-4 w-4 text-slate-500" /> {concern.email || 'No email'}
                      </span>
                      {concern.studentId && (
                        <span className="font-mono text-xs text-purple-300">{concern.studentId}</span>
                      )}
                    </div>

                    <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{concern.message}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleActivate(concern)}
                    disabled={isResolved || activatingId === concern.id || !concern.uid}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isResolved ? <CheckCircle2 className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                    {activatingId === concern.id ? 'Activating…' : isResolved ? 'User activated' : 'Activate user'}
                  </button>
                </div>
                {!concern.uid && !isResolved && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-amber-300">
                    <UserX className="h-3.5 w-3.5" />
                    No linked account ID was included. Find and activate the account from Users Control.
                  </p>
                )}
              </motion.article>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}

export default AdminAccountConcerns
