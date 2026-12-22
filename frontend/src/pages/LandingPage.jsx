import React from 'react'
import { Link } from 'react-router-dom'
import {
  Brain,
  ArrowRight,
  ShieldCheck,
  Mic,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Clock,
  Sparkles,
  Sun,
  Moon,
  Link2,
  Edit3,
} from 'lucide-react'
import { BrandLogo } from '../components/Layout'
import { useApp } from '../context/AppContext'

const FEATURES = [
  {
    icon: Mic,
    title: 'Audio & Transcript Ingestion',
    desc: 'Upload TXT, PDF, DOCX transcripts or MP3/WAV/M4A/MP4 recordings with Whisper speech-to-text, preserving speaker labels and timestamps.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero-Fabrication Guardrails',
    desc: 'Mandatory rule-based validator ensures missing owners and deadlines are never invented and every insight links back to the source line.',
  },
  {
    icon: AlertTriangle,
    title: 'Explicit vs. Suggested Split',
    desc: 'Tentative statements are flagged as "Suggested interpretation – needs confirmation" and never auto-promoted to confirmed decisions.',
  },
  {
    icon: Link2,
    title: 'Clickable Transcript Evidence',
    desc: 'Jump directly from any extracted decision or action item to the exact highlighted transcript sentence with speaker and timestamp.',
  },
  {
    icon: Edit3,
    title: 'Human-in-the-Loop Review',
    desc: 'Confirm, edit, reassign, reject, add missed tasks manually, and regenerate a clean executive report straight from verified data.',
  },
  {
    icon: BarChart3,
    title: 'Precision & Recall Evaluation',
    desc: 'Benchmark extraction quality against manually annotated transcripts with Decision P/R/F1, Task P/R/F1, Owner & Deadline accuracy.',
  },
]

const RULES = [
  'Never invent a decision, task, owner, or deadline',
  'Distinguish explicit statements from AI interpretations',
  'Missing owner displays "Owner not specified"',
  'Missing deadline displays "Deadline not specified"',
  'Every item links to exact transcript evidence',
  'Uncertain items flagged "Needs Review"',
]

export default function LandingPage() {
  const { darkMode, toggleDarkMode } = useApp()

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-[#f4f7fc] to-white dark:from-[#080e1f] dark:via-[#0b1328] dark:to-[#080e1f]">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#080e1f]/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5">
          <BrandLogo />
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={toggleDarkMode}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login" className="btn-secondary hidden sm:inline-flex">
              Sign In
            </Link>
            <Link to="/dashboard" className="btn-primary">
              Launch App
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[520px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-400/20 via-indigo-400/20 to-purple-500/20 blur-3xl dark:from-blue-600/15 dark:to-purple-600/15" />

        <div className="mx-auto max-w-7xl px-5">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Evidence-Grounded Meeting Intelligence Platform
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl leading-[1.08] dark:text-white">
              Turn messy meetings into{' '}
              <span className="gradient-text">verified decisions &amp; action items</span>
            </h1>

            <p className="mt-6 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              MinuteXAI analyzes transcripts and recordings with speaker labels, separates explicit
              decisions from AI interpretations, refuses to invent missing owners or deadlines, and
              lets your team verify every item with one click.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/analyze" className="btn-primary px-6 py-3 text-base">
                Analyze New Meeting
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <Link to="/evaluation" className="btn-secondary px-6 py-3 text-base">
                Try Evaluation Suite
              </Link>
            </div>
          </div>

          {/* Interactive SaaS Preview Card */}
          <div className="mx-auto mt-14 max-w-5xl rounded-3xl border border-slate-200/90 bg-white/95 p-4 shadow-2xl shadow-indigo-900/10 backdrop-blur sm:p-6 dark:border-slate-800 dark:bg-[#0f172a]/95">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Q4 Product Launch Readiness Review • Verified Report Preview
                </span>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                100% Reference-Grounded
              </span>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Explicit Decision
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  Freeze new feature development effective immediately and focus strictly on stability.
                </p>
                <p className="mt-3 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                  [00:01:18] Priya Nair • View in Transcript →
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" /> Suggested Interpretation
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  Keep beta waitlist open through January — requires human confirmation before approval.
                </p>
                <p className="mt-3 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  Status: Needs Review • Never auto-confirmed
                </p>
              </div>

              <div className="rounded-2xl border border-blue-200/70 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300">
                  <Clock className="h-4 w-4" /> Action Item Guardrail
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  Update the pricing FAQ page with enterprise tier details before launch.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span className="rounded-full bg-white px-2 py-0.5 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                    Owner not specified
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                    Deadline not specified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Built for accuracy, accountability, and speed
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            Every workflow is designed around strict traceability and human verification.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6 hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-4 inline-flex rounded-xl bg-gradient-to-br from-blue-600/12 to-purple-600/12 p-3 text-indigo-600 dark:text-indigo-400">
                <Icon className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Accuracy Rules */}
      <section className="mx-auto max-w-7xl px-5 py-14">
        <div className="rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e1b4b] to-[#312e81] p-8 sm:p-12 text-white shadow-xl">
          <div className="grid gap-8 lg:grid-cols-2 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-indigo-100">
                <ShieldCheck className="h-3.5 w-3.5" /> Mandatory Guardrails
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight">
                AI that knows when to say &ldquo;not specified&rdquo;
              </h2>
              <p className="mt-3 text-indigo-100/90 leading-relaxed">
                Standard summarizers hallucinate owners and fake deadlines. MinuteXAI runs a
                deterministic validation engine on every output so your team can trust the report.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-900 shadow hover:bg-indigo-50 transition"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {RULES.map((rule) => (
                <div
                  key={rule}
                  className="flex items-start gap-2.5 rounded-xl bg-white/10 p-3.5 text-sm text-indigo-50 backdrop-blur-sm border border-white/10"
                >
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-300 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
            <Brain className="h-4 w-4 text-indigo-600" />
            MinuteXAI — Intelligent Meeting Analyzer
          </div>
          <div className="flex items-center gap-5">
            <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
            <Link to="/analyze" className="hover:text-indigo-600">Analyze</Link>
            <Link to="/evaluation" className="hover:text-indigo-600">Evaluation</Link>
            <Link to="/settings" className="hover:text-indigo-600">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
