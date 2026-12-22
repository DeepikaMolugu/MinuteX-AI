import React from 'react'
import {
  Sun,
  Moon,
  Cpu,
  Mic,
  Database,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import Layout from '../components/Layout'
import { useApp } from '../context/AppContext'

export default function SettingsPage() {
  const { darkMode, toggleDarkMode, systemStatus, refreshSystemStatus, user, notify } = useApp()

  return (
    <Layout
      title="Settings"
      subtitle="Appearance, backend AI engine status, Whisper speech-to-text, and database configuration"
      actions={
        <button
          onClick={async () => {
            await refreshSystemStatus()
            notify('System status refreshed.', 'info')
          }}
          className="btn-secondary text-xs py-2 px-3"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
        </button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appearance */}
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Appearance</h2>
          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex items-center gap-3">
              {darkMode ? (
                <Moon className="h-5 w-5 text-indigo-400" />
              ) : (
                <Sun className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Dark Mode</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between light SaaS theme and deep navy dark mode
                </p>
              </div>
            </div>
            <button onClick={toggleDarkMode} className="btn-secondary text-xs py-2 px-4">
              {darkMode ? 'Use Light Mode' : 'Use Dark Mode'}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Signed-in Account
            </p>
            {user ? (
              <div className="mt-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{user.full_name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user.email} • {user.role}
                </p>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Using guest workspace mode. API keys are never exposed in the frontend.
              </p>
            )}
          </div>
        </div>

        {/* Engine Status */}
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Backend AI &amp; Infrastructure Status
          </h2>

          <div className="space-y-3">
            <StatusRow
              icon={Cpu}
              title="Active Analysis Engine"
              value={systemStatus?.active_llm_engine || 'nlp_local'}
              ok={true}
              sub={
                systemStatus?.active_llm_engine === 'nlp_local'
                  ? 'Running local rule-based NLP engine (set OPENAI_API_KEY or GEMINI_API_KEY in backend/.env for LLM mode)'
                  : 'External LLM API configured securely on backend'
              }
            />
            <StatusRow
              icon={Mic}
              title="Whisper Speech-to-Text"
              value={systemStatus?.whisper?.available ? systemStatus.whisper.backend : 'Not configured'}
              ok={Boolean(systemStatus?.whisper?.available)}
              sub="Set OPENAI_API_KEY or install faster-whisper + ffmpeg locally for MP3/WAV/M4A/MP4 audio transcription."
            />
            <StatusRow
              icon={Database}
              title="Database Dialect"
              value={(systemStatus?.database_dialect || 'sqlite').toUpperCase()}
              ok={true}
              sub="Default SQLite for instant startup. Set DATABASE_URL in backend/.env to connect PostgreSQL or Supabase."
            />
          </div>
        </div>

        {/* Mandatory Guardrails */}
        <div className="lg:col-span-2 card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Mandatory Accuracy Guardrails (Always Enforced)
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(systemStatus?.accuracy_guardrails || []).map((rule) => (
              <div
                key={rule}
                className="flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 text-xs text-slate-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-slate-200"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}

function StatusRow({ icon: Icon, title, value, ok, sub }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
      <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
        <Icon className="h-4.5 w-4.5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              ok
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            {ok ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
            {value}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
      </div>
    </div>
  )
}
