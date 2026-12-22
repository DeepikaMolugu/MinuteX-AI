import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckSquare,
  Search,
  Download,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Save,
  AlertCircle,
} from 'lucide-react'
import Layout from '../components/Layout'
import { StatusBadge, PriorityBadge, EmptyState, LoadingSpinner } from '../components/Badges'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'

export default function ActionItemsPage() {
  const [items, setItems] = useState([])
  const [owners, setOwners] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    owner: 'All',
    priority: 'All',
    status: 'All',
    search: '',
    sort_by: 'deadline_asc',
  })
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [newTask, setNewTask] = useState({
    description: '',
    owner: 'Owner not specified',
    deadline: 'Deadline not specified',
    priority: 'Medium',
    status: 'Pending',
  })
  const { notify } = useApp()

  const loadItems = async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (filters.owner !== 'All') qs.set('owner', filters.owner)
      if (filters.priority !== 'All') qs.set('priority', filters.priority)
      if (filters.status !== 'All') qs.set('status', filters.status)
      if (filters.search.trim()) qs.set('search', filters.search.trim())
      qs.set('sort_by', filters.sort_by)
      const res = await api.get(`/api/action-items?${qs.toString()}`)
      setItems(res.items || [])
      setOwners(res.owners || [])
    } catch (err) {
      notify(err.message || 'Failed to load action items.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadItems()
  }, [filters.owner, filters.priority, filters.status, filters.sort_by])

  const handleSearch = (e) => {
    e.preventDefault()
    loadItems()
  }

  const toggleComplete = async (item) => {
    const nextStatus = item.status === 'Completed' ? 'Pending' : 'Completed'
    try {
      await api.patch(`/api/action-items/${item.id}`, { status: nextStatus })
      notify(`Task marked as ${nextStatus}.`)
      loadItems()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const saveEdit = async () => {
    try {
      await api.patch(`/api/action-items/${editing.id}`, {
        description: editing.description,
        owner: editing.owner,
        deadline: editing.deadline,
        priority: editing.priority,
        status: editing.status,
      })
      setEditing(null)
      notify('Task updated.')
      loadItems()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleDelete = async (id) => {
    try {
      await api.del(`/api/action-items/${id}`)
      notify('Action item deleted.')
      loadItems()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/action-items', newTask)
      setAdding(false)
      setNewTask({
        description: '',
        owner: 'Owner not specified',
        deadline: 'Deadline not specified',
        priority: 'Medium',
        status: 'Pending',
      })
      notify('Task added.')
      loadItems()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const exportCsv = async () => {
    try {
      await api.downloadFile('/api/action-items/export/csv', 'MinuteXAI_All_Action_Items.csv')
      notify('Exported action items to CSV.')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <Layout
      title="Action Item Management"
      subtitle="Track ownership, deadlines, priorities, and overdue follow-ups across all meetings"
      actions={
        <div className="flex gap-2">
          <button onClick={exportCsv} className="btn-secondary text-xs py-2 px-3">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button onClick={() => setAdding(true)} className="btn-primary text-xs py-2 px-3">
            <Plus className="h-3.5 w-3.5" /> New Task
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="card p-4">
          <div className="grid gap-3 md:grid-cols-5">
            <form onSubmit={handleSearch} className="md:col-span-2 relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search tasks..."
                className="input-field pl-10"
              />
            </form>
            <select
              value={filters.owner}
              onChange={(e) => setFilters({ ...filters, owner: e.target.value })}
              className="input-field"
            >
              <option value="All">All Owners</option>
              {owners.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              className="input-field"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <div className="flex gap-2">
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="input-field"
              >
                <option value="All">All Statuses</option>
                <option>Needs Review</option>
                <option>Pending</option>
                <option>Confirmed</option>
                <option>Completed</option>
                <option>Rejected</option>
              </select>
              <select
                value={filters.sort_by}
                onChange={(e) => setFilters({ ...filters, sort_by: e.target.value })}
                className="input-field"
              >
                <option value="deadline_asc">Due Soonest</option>
                <option value="deadline_desc">Due Latest</option>
                <option value="priority">Priority</option>
              </select>
            </div>
          </div>
        </div>

        {/* Add Task Form */}
        {adding && (
          <form onSubmit={handleAdd} className="card p-5 space-y-3 border-indigo-200 dark:border-indigo-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add New Action Item</h3>
              <button type="button" onClick={() => setAdding(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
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
                placeholder="Responsible person"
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
              <button type="button" onClick={() => setAdding(false)} className="btn-secondary text-xs py-1.5">Cancel</button>
              <button type="submit" className="btn-primary text-xs py-1.5">Create Task</button>
            </div>
          </form>
        )}

        {/* Table / List */}
        {loading ? (
          <LoadingSpinner label="Loading action items..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No matching action items"
            description="Analyze a meeting or adjust your filters to see tasks here."
            action={<Link to="/analyze" className="btn-primary">Analyze New Meeting</Link>}
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                  <tr>
                    <th className="py-3.5 px-4">Task</th>
                    <th className="py-3.5 px-4">Owner</th>
                    <th className="py-3.5 px-4">Deadline</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((a) => (
                    <tr
                      key={a.id}
                      className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                        a.is_overdue ? 'bg-rose-50/40 dark:bg-rose-950/15' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 max-w-sm">
                        <div className="flex items-start gap-2.5">
                          <button
                            onClick={() => toggleComplete(a)}
                            title={a.status === 'Completed' ? 'Mark Pending' : 'Mark Completed'}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              a.status === 'Completed'
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-300 hover:border-indigo-500 dark:border-slate-600'
                            }`}
                          >
                            {a.status === 'Completed' && <Check className="h-3.5 w-3.5" />}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`font-semibold ${
                                a.status === 'Completed'
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {a.description}
                            </p>
                            <Link
                              to={`/reports/${a.meeting_id}`}
                              className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                              {a.meeting_title}
                            </Link>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                        <span className={a.owner === 'Owner not specified' ? 'text-amber-700 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'}>
                          {a.owner}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                        <div className="flex items-center gap-1.5">
                          {a.is_overdue && <AlertCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                          <span
                            className={
                              a.is_overdue
                                ? 'font-bold text-rose-600 dark:text-rose-400'
                                : a.deadline === 'Deadline not specified'
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {a.deadline}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PriorityBadge priority={a.priority} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setEditing({ ...a })}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(a.id)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Edit Action Item</h3>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <input
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="input-field"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={editing.owner}
                onChange={(e) => setEditing({ ...editing, owner: e.target.value })}
                className="input-field"
                placeholder="Owner"
              />
              <input
                value={editing.deadline}
                onChange={(e) => setEditing({ ...editing, deadline: e.target.value })}
                className="input-field"
                placeholder="Deadline"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={editing.priority}
                onChange={(e) => setEditing({ ...editing, priority: e.target.value })}
                className="input-field"
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                className="input-field"
              >
                <option>Pending</option>
                <option>Confirmed</option>
                <option>Needs Review</option>
                <option>Completed</option>
                <option>Rejected</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="btn-secondary text-xs">Cancel</button>
              <button onClick={saveEdit} className="btn-primary text-xs">
                <Save className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
