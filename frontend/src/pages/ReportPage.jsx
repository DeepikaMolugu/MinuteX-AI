import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  FileDown,
  Table2,
  RefreshCw,
  Check,
  X,
  Edit3,
  Plus,
  AlertTriangle,
  ShieldCheck,
  HelpCircle,
  Link2,
  Users,
  Calendar,
  ArrowLeft,
  Save,
  Trash2,
  CheckCircle2,
  Cpu,
} from 'lucide-react'
import Layout from '../components/Layout'
import { StatusBadge, PriorityBadge, LoadingSpinner } from '../components/Badges'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { formatDate } from '../lib/formatters'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'summary', label: 'Summary' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'actions', label: 'Action Items' },
  { id: 'unresolved', label: 'Unresolved Points' },
  { id: 'transcript', label: 'Transcript' },
]

export default function ReportPage() {
  const { id } = useParams()
  const [meeting, setMeeting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [highlightSegId, setHighlightSegId] = useState(null)
  const [regenerating, setRegenerating] = useState(false)
  const [editingDecision, setEditingDecision] = useState(null)
  const [editingAction, setEditingAction] = useState(null)
  const [newTaskOpen, setNewTaskOpen] = useState(false)
  const [newDecisionOpen, setNewDecisionOpen] = useState(false)
  const [newTask, setNewTask] = useState({
    description: '',
    owner: 'Owner not specified',
    deadline: 'Deadline not specified',
    priority: 'Medium',
    status: 'Pending',
  })
  const [newDecision, setNewDecision] = useState({
    description: '',
    classification: 'explicit',
    status: 'Confirmed',
    transcript_reference: '',
  })
  const { notify } = useApp()

  const loadMeeting = async () => {
    setLoading(true)
    try {
      const data = await api.get(`/api/meetings/${id}`)
      setMeeting(data)
    } catch (err) {
      notify(err.message || 'Failed to load meeting report.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMeeting()
  }, [id])

  const jumpToTranscript = (segmentId) => {
    if (!segmentId) {
      notify('Reference unavailable – needs review', 'info')
      return
    }
    setActiveTab('transcript')
    setHighlightSegId(segmentId)
    setTimeout(() => {
      const el = document.getElementById(segmentId)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    setTimeout(() => setHighlightSegId(null), 4000)
  }

  const updateDecisionStatus = async (dec, status) => {
    try {
      await api.patch(`/api/decisions/${dec.id}`, { status })
      notify(`Decision marked as ${status}.`)
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const saveDecisionEdit = async () => {
    try {
      await api.patch(`/api/decisions/${editingDecision.id}`, {
        description: editingDecision.description,
        classification: editingDecision.classification,
        status: editingDecision.status,
        notes: editingDecision.notes,
      })
      setEditingDecision(null)
      notify('Decision updated.')
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const addManualDecision = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/api/meetings/${id}/decisions`, newDecision)
      setNewDecisionOpen(false)
      setNewDecision({ description: '', classification: 'explicit', status: 'Confirmed', transcript_reference: '' })
      notify('Decision added manually.')
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const updateActionQuick = async (item, patch) => {
    try {
      await api.patch(`/api/action-items/${item.id}`, patch)
      notify('Action item updated.')
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const saveActionEdit = async () => {
    try {
      await api.patch(`/api/action-items/${editingAction.id}`, {
        description: editingAction.description,
        owner: editingAction.owner,
        deadline: editingAction.deadline,
        priority: editingAction.priority,
        status: editingAction.status,
      })
      setEditingAction(null)
      notify('Action item saved.')
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const deleteAction = async (itemId) => {
    try {
      await api.del(`/api/action-items/${itemId}`)
      notify('Action item deleted.')
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const addManualTask = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/action-items', { ...newTask, meeting_id: Number(id) })
      setNewTaskOpen(false)
      setNewTask({
        description: '',
        owner: 'Owner not specified',
        deadline: 'Deadline not specified',
        priority: 'Medium',
        status: 'Pending',
      })
      notify('Action item added manually.')
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const updateUnresolved = async (u, status) => {
    try {
      await api.patch(`/api/unresolved/${u.id}`, { status })
      notify(`Point marked as ${status}.`)
      loadMeeting()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleRegenerate = async () => {
    setRegenerating(true)
    try {
      const updated = await api.post(`/api/meetings/${id}/regenerate`, { refresh_summary: true })
      setMeeting(updated)
      notify('Report regenerated from your reviewed decisions and tasks!')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setRegenerating(false)
    }
  }

  const downloadPdf = async () => {
    try {
      await api.downloadFile(`/api/meetings/${id}/export/pdf`, `MinuteXAI_${meeting.title.slice(0, 30)}.pdf`)
      notify('PDF report downloaded.')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const downloadCsv = async () => {
    try {
      await api.downloadFile(`/api/meetings/${id}/export/csv`, `MinuteXAI_Actions_${meeting.title.slice(0, 30)}.csv`)
      notify('Action items CSV exported.')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  if (loading) {
    return (
      <Layout title="Meeting Report">
        <LoadingSpinner label="Loading structured meeting report..." />
      </Layout>
    )
  }

  if (!meeting) {
    return (
      <Layout title="Report Not Found">
        <div className="card p-8 text-center">
          <p className="text-slate-600 dark:text-slate-400">This meeting report does not exist.</p>
          <Link to="/history" className="btn-primary mt-4">Back to Meeting History</Link>
        </div>
      </Layout>
    )
  }

  const explicitDecisions = meeting.decisions.filter((d) => d.classification === 'explicit')
  const interpretations = meeting.decisions.filter((d) => d.classification === 'interpretation')

  return (
    <Layout
      title={meeting.title}
      subtitle={`${formatDate(meeting.meeting_date)} • ${meeting.analysis_mode_label}`}
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={handleRegenerate}
            disabled={regenerating}
            className="btn-secondary text-xs py-2 px-3"
            title="Regenerate report from human-reviewed records"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Regenerate</span>
          </button>
          <button onClick={downloadCsv} className="btn-secondary text-xs py-2 px-3">
            <Table2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button onClick={downloadPdf} className="btn-primary text-xs py-2 px-3">
            <FileDown className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">PDF Report</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to History
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge status={meeting.status} />
            {meeting.is_demo && (
              <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 font-semibold text-purple-700 dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-300">
                Demo Sample Transcript
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Cpu className="h-3 w-3" /> {meeting.analysis_engine}
            </span>
          </div>
        </div>

        {/* Validator Warnings */}
        {meeting.warnings?.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2 font-bold mb-1">
              <AlertTriangle className="h-4 w-4" />
              Accuracy Guardrail Notes ({meeting.warnings.length})
            </div>
            <ul className="space-y-0.5 list-disc pl-5">
              {meeting.warnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          {TABS.map((t) => {
            const count =
              t.id === 'decisions'
                ? meeting.decisions.length
                : t.id === 'actions'
                ? meeting.action_items.length
                : t.id === 'unresolved'
                ? meeting.unresolved_points.length
                : null
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {t.label}
                {count !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      activeTab === t.id
                        ? 'bg-white/25 text-white'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Explicit Decisions</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{explicitDecisions.length}</p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  {explicitDecisions.filter((d) => d.status === 'Confirmed').length} confirmed by human
                </p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">AI Interpretations</p>
                <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400">{interpretations.length}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Require confirmation</p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Action Items</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{meeting.action_items.length}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {meeting.action_items.filter((a) => a.owner === 'Owner not specified').length} missing owner
                </p>
              </div>
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Unresolved Points</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{meeting.unresolved_points.length}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Questions &amp; pending topics</p>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="lg:col-span-2 card p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Executive Summary</h2>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {meeting.short_summary}
                </p>
                {meeting.highlights?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 dark:text-slate-400">
                      Key Highlights
                    </h3>
                    <ul className="space-y-1.5">
                      {meeting.highlights.map((h, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="card p-6 space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5" /> Metadata
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {formatDate(meeting.meeting_date)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {meeting.transcript?.word_count || 0} words • {meeting.transcript?.segments?.length || 0} segments
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 dark:text-slate-400">
                    <Users className="h-3.5 w-3.5" /> Participants ({meeting.participants?.length || 0})
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {meeting.participants?.length ? (
                      meeting.participants.map((p) => (
                        <span
                          key={p}
                          className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-300"
                        >
                          {p}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No speaker labels detected</span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Discussion Topics
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(meeting.topics || []).map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUMMARY TAB */}
        {activeTab === 'summary' && (
          <div className="card p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Short Summary</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {meeting.short_summary}
              </p>
            </div>
            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Detailed Summary</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {meeting.detailed_summary}
              </p>
            </div>
            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Main Topics Discussed</h3>
              <div className="flex flex-wrap gap-2">
                {(meeting.topics || []).map((t) => (
                  <span key={t} className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DECISIONS TAB */}
        {activeTab === 'decisions' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Review and confirm explicit decisions separately from AI interpretations.
              </p>
              <button onClick={() => setNewDecisionOpen(true)} className="btn-primary text-xs py-2">
                <Plus className="h-3.5 w-3.5" /> Add Decision
              </button>
            </div>

            {newDecisionOpen && (
              <form onSubmit={addManualDecision} className="card p-5 space-y-3 border-indigo-200 dark:border-indigo-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add Decision Manually</h3>
                <textarea
                  required
                  rows={2}
                  value={newDecision.description}
                  onChange={(e) => setNewDecision({ ...newDecision, description: e.target.value })}
                  placeholder="Describe the confirmed decision..."
                  className="input-field"
                />
                <input
                  type="text"
                  value={newDecision.transcript_reference}
                  onChange={(e) => setNewDecision({ ...newDecision, transcript_reference: e.target.value })}
                  placeholder="Supporting transcript quote (optional)"
                  className="input-field"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setNewDecisionOpen(false)} className="btn-secondary text-xs py-1.5">Cancel</button>
                  <button type="submit" className="btn-primary text-xs py-1.5">Save Decision</button>
                </div>
              </form>
            )}

            {/* Explicit Decisions */}
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />
                Explicit Decisions ({explicitDecisions.length})
              </h3>
              {explicitDecisions.length === 0 ? (
                <div className="card p-6 text-sm text-slate-500 dark:text-slate-400">
                  No explicit decisions were extracted from this transcript.
                </div>
              ) : (
                explicitDecisions.map((d) => (
                  <DecisionCard
                    key={d.id}
                    decision={d}
                    onConfirm={() => updateDecisionStatus(d, 'Confirmed')}
                    onReject={() => updateDecisionStatus(d, 'Rejected')}
                    onEdit={() => setEditingDecision({ ...d })}
                    onView={() => jumpToTranscript(d.segment_id)}
                  />
                ))
              )}
            </div>

            {/* AI Interpretations */}
            <div className="space-y-3 pt-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4.5 w-4.5" />
                AI Interpretations Requiring Confirmation ({interpretations.length})
              </h3>
              {interpretations.length === 0 ? (
                <div className="card p-6 text-sm text-slate-500 dark:text-slate-400">
                  No tentative interpretations flagged.
                </div>
              ) : (
                interpretations.map((d) => (
                  <DecisionCard
                    key={d.id}
                    decision={d}
                    isInterpretation
                    onConfirm={() => updateDecisionStatus(d, 'Confirmed')}
                    onReject={() => updateDecisionStatus(d, 'Rejected')}
                    onEdit={() => setEditingDecision({ ...d })}
                    onView={() => jumpToTranscript(d.segment_id)}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* ACTION ITEMS TAB */}
        {activeTab === 'actions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit owners, deadlines, priorities, or reject incorrect AI-extracted tasks.
              </p>
              <button onClick={() => setNewTaskOpen(true)} className="btn-primary text-xs py-2">
                <Plus className="h-3.5 w-3.5" /> Add Task Manually
              </button>
            </div>

            {newTaskOpen && (
              <form onSubmit={addManualTask} className="card p-5 space-y-3 border-indigo-200 dark:border-indigo-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add Missing Action Item</h3>
                <input
                  required
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Task description..."
                  className="input-field"
                />
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    value={newTask.owner}
                    onChange={(e) => setNewTask({ ...newTask, owner: e.target.value })}
                    placeholder="Responsible owner"
                    className="input-field"
                  />
                  <input
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                    placeholder="YYYY-MM-DD or Deadline not specified"
                    className="input-field"
                  />
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="input-field"
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setNewTaskOpen(false)} className="btn-secondary text-xs py-1.5">Cancel</button>
                  <button type="submit" className="btn-primary text-xs py-1.5">Save Task</button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {meeting.action_items.length === 0 ? (
                <div className="card p-6 text-sm text-slate-500 dark:text-slate-400">
                  No action items identified yet. You can add tasks manually above.
                </div>
              ) : (
                meeting.action_items.map((a) => (
                  <div
                    key={a.id}
                    className={`card p-5 space-y-3 ${
                      a.is_overdue ? 'border-rose-300 dark:border-rose-800' : ''
                    } ${a.status === 'Rejected' ? 'opacity-60' : ''}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={a.status} />
                          <PriorityBadge priority={a.priority} />
                          {a.is_overdue && (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                              Overdue
                            </span>
                          )}
                          {a.is_ai_suggested && (
                            <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300">
                              Suggested – needs confirmation
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {a.description}
                        </p>
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                          <span>
                            <strong>Owner:</strong>{' '}
                            <span className={a.owner === 'Owner not specified' ? 'text-amber-700 dark:text-amber-400 font-semibold' : ''}>
                              {a.owner}
                            </span>
                          </span>
                          <span>
                            <strong>Deadline:</strong>{' '}
                            <span className={a.deadline === 'Deadline not specified' ? 'text-amber-700 dark:text-amber-400 font-semibold' : ''}>
                              {a.deadline}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {a.status !== 'Completed' && (
                          <button
                            onClick={() => updateActionQuick(a, { status: 'Completed' })}
                            title="Mark Completed"
                            className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setEditingAction({ ...a })}
                          title="Edit Task"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {a.status !== 'Rejected' && (
                          <button
                            onClick={() => updateActionQuick(a, { status: 'Rejected' })}
                            title="Reject Item"
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteAction(a.id)}
                          title="Delete Permanently"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-900/60">
                      <p className="italic text-slate-600 dark:text-slate-400 flex-1 min-w-[200px]">
                        {a.speaker ? <strong>{a.speaker}</strong> : 'Transcript'}{' '}
                        {a.timestamp ? `[${a.timestamp}]` : ''}:{' '}
                        {a.transcript_reference ? `“${a.transcript_reference}”` : a.reference_status}
                      </p>
                      <button
                        onClick={() => jumpToTranscript(a.segment_id)}
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400 shrink-0"
                      >
                        <Link2 className="h-3.5 w-3.5" /> View in Transcript
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* UNRESOLVED POINTS TAB */}
        {activeTab === 'unresolved' && (
          <div className="space-y-3">
            {meeting.unresolved_points.length === 0 ? (
              <div className="card p-6 text-sm text-slate-500 dark:text-slate-400">
                No unresolved discussion points, disagreements, or open questions were detected.
              </div>
            ) : (
              meeting.unresolved_points.map((u) => (
                <div key={u.id} className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:bg-purple-950/50 dark:border-purple-800 dark:text-purple-300">
                          <HelpCircle className="h-3 w-3" /> {u.point_type}
                        </span>
                        <StatusBadge status={u.status} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{u.description}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => updateUnresolved(u, 'Resolved')}
                        className="btn-secondary text-xs py-1 px-2.5"
                      >
                        Mark Resolved
                      </button>
                      <button
                        onClick={() => updateUnresolved(u, 'Rejected')}
                        className="btn-secondary text-xs py-1 px-2.5 text-rose-600"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs dark:bg-slate-900/60">
                    <span className="italic text-slate-600 dark:text-slate-400">
                      {u.speaker ? `${u.speaker} ` : ''}{u.timestamp ? `[${u.timestamp}]: ` : ''}“{u.transcript_reference || u.reference_status}”
                    </span>
                    <button
                      onClick={() => jumpToTranscript(u.segment_id)}
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Link2 className="h-3.5 w-3.5" /> View in Transcript
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TRANSCRIPT TAB */}
        {activeTab === 'transcript' && (
          <div className="card p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Source Transcript ({meeting.transcript?.segments?.length || 0} segments)
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {meeting.transcript?.has_timestamps ? 'Timestamps preserved' : 'No timestamps detected'} •{' '}
                {meeting.transcript?.transcription_engine || 'Uploaded / pasted text'}
              </span>
            </div>
            <div className="space-y-2.5">
              {(meeting.transcript?.segments || []).map((seg) => (
                <div
                  key={seg.segment_id}
                  id={seg.segment_id}
                  className={`rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5 transition dark:border-slate-800 dark:bg-slate-900/40 ${
                    highlightSegId === seg.segment_id ? 'highlight-segment ring-2 ring-indigo-500/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">{seg.speaker}</span>
                    {seg.timestamp && (
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {seg.timestamp}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400 font-mono ml-auto">{seg.segment_id}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">{seg.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Decision Modal */}
      {editingDecision && (
        <Modal title="Edit Decision" onClose={() => setEditingDecision(null)}>
          <div className="space-y-3">
            <textarea
              rows={3}
              value={editingDecision.description}
              onChange={(e) => setEditingDecision({ ...editingDecision, description: e.target.value })}
              className="input-field"
            />
            <div className="grid gap-3 grid-cols-2">
              <select
                value={editingDecision.classification}
                onChange={(e) => setEditingDecision({ ...editingDecision, classification: e.target.value })}
                className="input-field"
              >
                <option value="explicit">Explicit Decision</option>
                <option value="interpretation">Suggested Interpretation</option>
              </select>
              <select
                value={editingDecision.status}
                onChange={(e) => setEditingDecision({ ...editingDecision, status: e.target.value })}
                className="input-field"
              >
                <option>Confirmed</option>
                <option>Needs Review</option>
                <option>Rejected</option>
              </select>
            </div>
            <input
              value={editingDecision.notes || ''}
              onChange={(e) => setEditingDecision({ ...editingDecision, notes: e.target.value })}
              placeholder="Reviewer notes (optional)"
              className="input-field"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditingDecision(null)} className="btn-secondary text-xs">Cancel</button>
              <button onClick={saveDecisionEdit} className="btn-primary text-xs">
                <Save className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Action Item Modal */}
      {editingAction && (
        <Modal title="Edit Action Item" onClose={() => setEditingAction(null)}>
          <div className="space-y-3">
            <input
              value={editingAction.description}
              onChange={(e) => setEditingAction({ ...editingAction, description: e.target.value })}
              className="input-field"
              placeholder="Task description"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={editingAction.owner}
                onChange={(e) => setEditingAction({ ...editingAction, owner: e.target.value })}
                className="input-field"
                placeholder="Responsible person"
              />
              <input
                value={editingAction.deadline}
                onChange={(e) => setEditingAction({ ...editingAction, deadline: e.target.value })}
                className="input-field"
                placeholder="YYYY-MM-DD or Deadline not specified"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={editingAction.priority}
                onChange={(e) => setEditingAction({ ...editingAction, priority: e.target.value })}
                className="input-field"
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
              <select
                value={editingAction.status}
                onChange={(e) => setEditingAction({ ...editingAction, status: e.target.value })}
                className="input-field"
              >
                <option>Pending</option>
                <option>Confirmed</option>
                <option>Needs Review</option>
                <option>Completed</option>
                <option>Rejected</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditingAction(null)} className="btn-secondary text-xs">Cancel</button>
              <button onClick={saveActionEdit} className="btn-primary text-xs">
                <Save className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  )
}

function DecisionCard({ decision: d, isInterpretation, onConfirm, onReject, onEdit, onView }) {
  return (
    <div
      className={`card p-5 space-y-3 ${
        isInterpretation
          ? 'border-amber-200/90 bg-amber-50/25 dark:border-amber-900/60 dark:bg-amber-950/10'
          : ''
      } ${d.status === 'Rejected' ? 'opacity-60' : ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={d.status} />
            {isInterpretation ? (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Suggested interpretation – needs confirmation
              </span>
            ) : (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                Explicit Decision
              </span>
            )}
            <span className="text-[11px] text-slate-400">
              Confidence: {Math.round((d.confidence || 0) * 100)}%
            </span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">{d.description}</p>
          {d.notes && <p className="text-xs text-slate-500 dark:text-slate-400">Note: {d.notes}</p>}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {d.status !== 'Confirmed' && (
            <button onClick={onConfirm} className="btn-secondary text-xs py-1 px-2.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50">
              <Check className="h-3.5 w-3.5" /> Confirm
            </button>
          )}
          <button onClick={onEdit} className="btn-secondary text-xs py-1 px-2.5">
            <Edit3 className="h-3.5 w-3.5" /> Edit
          </button>
          {d.status !== 'Rejected' && (
            <button onClick={onReject} className="btn-secondary text-xs py-1 px-2.5 text-rose-600 border-rose-200 hover:bg-rose-50">
              <X className="h-3.5 w-3.5" /> Reject
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-900/60">
        <p className="italic text-slate-600 dark:text-slate-400 flex-1 min-w-[200px]">
          {d.speaker ? <strong>{d.speaker}</strong> : 'Transcript'}{' '}
          {d.timestamp ? `[${d.timestamp}]` : ''}:{' '}
          {d.transcript_reference ? `“${d.transcript_reference}”` : d.reference_status}
        </p>
        <button
          onClick={onView}
          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400 shrink-0"
        >
          <Link2 className="h-3.5 w-3.5" /> View in Transcript
        </button>
      </div>
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="card w-full max-w-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
