import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  History,
  Trash2,
  ArrowRight,
  Calendar,
  Users,
  Sparkles,
  FileText,
} from 'lucide-react'
import Layout from '../components/Layout'
import { StatusBadge, EmptyState, LoadingSpinner } from '../components/Badges'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { formatDate } from '../lib/formatters'

export default function HistoryPage() {
  const [meetings, setMeetings] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const { notify } = useApp()

  const loadMeetings = async (q = '') => {
    setLoading(true)
    try {
      const qs = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ''
      const res = await api.get(`/api/meetings${qs}`)
      setMeetings(res || [])
    } catch (err) {
      notify(err.message || 'Failed to load meeting history.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMeetings()
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    loadMeetings(search)
  }

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}" and all extracted decisions/tasks?`)) return
    try {
      await api.del(`/api/meetings/${id}`)
      notify('Meeting deleted.')
      loadMeetings(search)
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <Layout
      title="Meeting History"
      subtitle="Search, reopen, review, or delete saved meeting reports"
      actions={
        <Link to="/analyze" className="btn-primary text-xs py-2 px-3.5">
          <Sparkles className="h-3.5 w-3.5" /> Analyze New Meeting
        </Link>
      }
    >
      <div className="space-y-5">
        <form onSubmit={handleSearch} className="card p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by meeting title, summary, topic, or speaker..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-secondary px-5">Search</button>
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                loadMeetings('')
              }}
              className="btn-secondary px-4"
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <LoadingSpinner label="Searching meeting archive..." />
        ) : meetings.length === 0 ? (
          <EmptyState
            icon={History}
            title="No meetings found"
            description="Your analyzed meetings will appear here automatically and persist in the database."
            action={<Link to="/analyze" className="btn-primary">Analyze Your First Meeting</Link>}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {meetings.map((m) => (
              <div key={m.id} className="card p-5 flex flex-col justify-between gap-4 hover:shadow-md">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/reports/${m.id}`}
                        className="text-base font-bold text-slate-900 hover:text-indigo-600 transition dark:text-white dark:hover:text-indigo-400"
                      >
                        {m.title}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" /> {formatDate(m.meeting_date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> {m.participants?.length || 0} speakers
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3.5 w-3.5" /> {m.source_type}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                    {m.short_summary}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                      {m.decisions_count} Decisions
                    </span>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                      {m.action_items_count} Tasks ({m.completed_tasks_count} done)
                    </span>
                    <span className="rounded-lg bg-purple-50 px-2.5 py-1 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300">
                      {m.unresolved_count} Unresolved
                    </span>
                    {m.is_demo && (
                      <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        Demo
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    onClick={() => handleDelete(m.id, m.title)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                  <Link
                    to={`/reports/${m.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Open Report <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
