import { motion } from 'framer-motion'
import { AlertTriangle, Clock3, Cog, HeartHandshake, Sparkles, Wrench } from 'lucide-react'

const MaintenancePage = ({ expectedLiveAt, message }) => {
  const expectedDate = expectedLiveAt
    ? new Date(expectedLiveAt).toLocaleString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
    : null

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080b16] px-5 py-12 text-white selection:bg-indigo-400/30">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(99,102,241,0.2),transparent_55%)]" />
      <div className="pointer-events-none absolute -left-32 top-1/3 h-72 w-72 rounded-full bg-indigo-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />

      <motion.section
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className="relative w-full max-w-3xl text-center"
      >
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-red-300/20 bg-red-400/[0.08] px-4 py-2 font-mono text-xs font-bold tracking-[0.16em] text-red-200">
          <AlertTriangle className="h-4 w-4" />
          ERROR 500 · INTERNAL SERVER ERROR
        </div>

        <div className="relative mx-auto mb-9 flex h-36 w-36 items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.12, 0.35] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-indigo-500/30 blur-2xl"
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-2 rounded-full border border-dashed border-indigo-300/30"
          />
          <motion.div
            animate={{ y: [0, -8, 0], rotate: [-3, 3, -3] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="relative flex h-24 w-24 items-center justify-center rounded-[2rem] border border-indigo-300/20 bg-gradient-to-br from-indigo-500/25 to-violet-500/10 shadow-[0_0_60px_rgba(99,102,241,0.2)]"
          >
            <Wrench className="h-11 w-11 text-indigo-200" strokeWidth={1.5} />
            <motion.span
              animate={{ rotate: [0, 25, 0], scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -right-1 -top-1 text-amber-300"
            >
              <Sparkles className="h-6 w-6" />
            </motion.span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-200"
        >
          <Cog className="h-4 w-4 animate-spin" style={{ animationDuration: '8s' }} />
          Server maintenance
        </motion.div>

        <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-6xl">
          Oh no! Something
          <span className="mt-1 block bg-gradient-to-r from-indigo-300 via-violet-300 to-sky-300 bg-clip-text text-transparent">
            went wrong.
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
          Our server hit an unexpected issue and is temporarily unavailable.
          Our team is working to get everything back up as soon as possible.
        </p>
        {message && (
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">{message}</p>
        )}

        {expectedLiveAt ? (
          <div className="mx-auto mt-9 max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl backdrop-blur-sm">
            <div className="mb-2 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
              <Clock3 className="h-4 w-4 text-indigo-300" />
              Expected to be back
            </div>
            <p className="text-lg font-extrabold text-white sm:text-xl">{expectedDate}</p>
          </div>
        ) : (
          <div className="mx-auto mt-9 max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-5 text-sm font-medium leading-6 text-slate-300 shadow-2xl backdrop-blur-sm">
            The expected restoration time is not available yet. Please check back soon.
          </div>
        )}

        <div className="mt-9 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
          <HeartHandshake className="h-4 w-4 text-indigo-300/80" />
          Thanks for your patience and understanding
        </div>
        <div className="mt-12 flex items-center justify-center gap-2 text-xs font-extrabold tracking-[0.28em] text-slate-600">
          GATE<span className="text-indigo-400">-PREP</span>
        </div>
      </motion.section>
    </main>
  )
}

export default MaintenancePage
