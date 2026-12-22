import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FileText,
  CheckCircle2,
  ListTodo,
  Clock,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Play,
  Calendar,
  Users,
  ShieldCheck,
} from 'lucide-react'
import Layout from '../components/Layout'
import { MetricCard, StatusBadge, EmptyState, LoadingSpinner } from '../components/Badges'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { formatDate } from '../lib/formatters'

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [runningDemo, setRunningDemo] = useState(false)
  const [error, setError] = useState('')
  const { notify } = useApp()
  const navigate = useNavigate()

  const loadDashboard = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/api/dashboard')
      setData(res)
    } catch (err) {
      setError(err.message || 'Unable to connect to MinuteXAI API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const launchDemo = async () => {
    setRunningDemo(true)
    try {
      const report = await api.post('/api/meetings/demo?sample_id=q4-product-launch', {})
      notify('Sample transcript analyzed using MinuteXAI Demo Mode!')
      navigate(`/reports/${report.id}`)
    } catch (err) {
      notify(err.message || 'Failed to launch demo mode.', 'error')
    } finally {
      setRunningDemo(false)
    }
  }

  const m = data?.metrics || {
    total_meetings: 0,
    total_decisions: 0,
    confirmed_decisions: 0,
    total_action_items: 0,
    pending_tasks: 0,
    completed_tasks: 0,
    needs_review: 0,
    overdue_tasks: 0,
  }

  return (
    <Layout
      title="Dashboard"
      subtitle="Overview of analyzed meetings, decisions, and action-item progress"
      actions={
        <Link to="/analyze" className="btn-primary">
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">Analyze New Meeting</span>
          <span className="sm:hidden">Analyze</span>
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading workspace metrics..." />
      ) : error ? (
        <div className="card p-6 border-rose-200 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/30">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-rose-800 dark:text-rose-200">Backend Connection Error</h3>
              <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{error}</p>
              <button onClick={loadDashboard} className="btn-secondary mt-3 text-xs py-1.5 px-3">
                Retry
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <MetricCard
              label="Meetings Analyzed"
              value={m.total_meetings}
              icon={FileText}
              accent="blue"
            />
            <MetricCard
              label="Decisions Identified"
              value={m.total_decisions}
              icon={ShieldCheck}
              accent="indigo"
              sub={`${m.confirmed_decisions} confirmed`}
            />
            <MetricCard
              label="Total Action Items"
              value={m.total_action_items}
              icon={ListTodo}
              accent="purple"
            />
            <MetricCard
              label="Pending Tasks"
              value={m.pending_tasks}
              icon={Clock}
              accent="amber"
              sub={m.overdue_tasks > 0 ? `${m.overdue_tasks} overdue` : 'On track'}
            />
            <MetricCard
              label="Completed Tasks"
              value={m.completed_tasks}
              icon={CheckCircle2}
              accent="emerald"
            />
          </div>

          {/* Review Callout Banner */}
          {m.needs_review > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50/70 px-5 py-4 dark:border-amber-900/60 dark:from-amber-950/40 dark:to-orange-950/20">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-amber-100 p-2 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    {m.needs_review} extracted item{m.needs_review === 1 ? '' : 's'} waiting for human review
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-300/90">
                    AI interpretations and missing owners/deadlines are never auto-confirmed.
                  </p>
                </div>
              </div>
              <Link to="/action-items" className="btn-secondary text-xs py-2">
                Review Items
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Recent Meetings + Quick Start */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 card p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Recent Meeting Reports
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click any meeting to review, edit, verify transcript links, or export PDF/CSV
                  </p>
                </div>
                <Link
                  to="/history"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View all →
                </Link>
              </div>

              {data.recent_meetings.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No meetings analyzed yet"
                  description="Upload a transcript, paste meeting notes, or launch Demo Mode with a realistic sample transcript to see MinuteXAI in action."
                  action={
                    <div className="flex flex-wrap justify-center gap-3">
                      <Link to="/analyze" className="btn-primary">
                        <Sparkles className="h-4 w-4" />
                        Analyze New Meeting
                      </Link>
                      <button
                        onClick={launchDemo}
                        disabled={runningDemo}
                        className="btn-secondary"
                      >
                        <Play className="h-4 w-4" />
                        {runningDemo ? 'Running Demo...' : 'Run Demo Sample'}
                      </button>
                    </div>
                  }
                />
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recent_meetings.map((mtg) => (
                    <Link
                      key={mtg.id}
                      to={`/reports/${mtg.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 group hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition dark:text-white dark:group-hover:text-indigo-400 truncate">
                            {mtg.title}
                          </h3>
                          <StatusBadge status={mtg.status} />
                          {mtg.is_demo && (
                            <span className="rounded-full bg-purple-50 border border-purple-200 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:bg-purple-950/50 dark:border-purple-800 dark:text-purple-300">
                              Demo Sample
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" /> {formatDate(mtg.meeting_date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" /> {mtg.participants?.length || 0} speakers
                          </span>
                          <span>{mtg.decisions_count} decisions</span>
                          <span>{mtg.action_items_count} tasks</span>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right Action Card */}
            <div className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 p-6 text-white shadow-glow">
                <Sparkles className="h-7 w-7 text-blue-100" />
                <h3 className="mt-3 text-lg font-extrabold">Analyze New Meeting</h3>
                <p className="mt-1.5 text-sm text-indigo-100 leading-relaxed">
                  Paste text, upload TXT/PDF/DOCX, or submit an MP3/WAV/M4A/MP4 recording for
                  structured decision and task extraction.
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Link
                    to="/analyze"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-900 shadow hover:bg-indigo-50 transition"
                  >
                    Start Analysis
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={launchDemo}
                    disabled={runningDemo}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
                  >
                    <Play className="h-4 w-4" />
                    {runningDemo ? 'Analyzing Sample...' : 'Try Sample Meeting (Demo)'}
                  </button>
                </div>
              </div>

              <div className="card p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Measure Extraction Accuracy
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Compare MinuteXAI against manually annotated ground-truth decisions, owners,
                  and deadlines using Precision, Recall, and F1 Score.
                </p>
                <Link
                  to="/evaluation"
                  className="btn-secondary mt-4 w-full text-xs py-2"
                >
                  Open Evaluation Module
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
