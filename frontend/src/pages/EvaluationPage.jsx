import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  Play,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
  Info,
} from 'lucide-react'
import Layout from '../components/Layout'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { formatPct, formatDate, todayISO } from '../lib/formatters'

export default function EvaluationPage() {
  const [samples, setSamples] = useState([])
  const [history, setHistory] = useState([])
  const [title, setTitle] = useState('Benchmark Evaluation Run')
  const [meetingDate, setMeetingDate] = useState(todayISO())
  const [transcript, setTranscript] = useState('')
  const [gtDecisionsText, setGtDecisionsText] = useState('')
  const [gtActions, setGtActions] = useState([
    { description: '', owner: 'Owner not specified', deadline: 'Deadline not specified' },
  ])
  const [threshold, setThreshold] = useState(0.35)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState(null)
  const { notify } = useApp()

  const loadData = async () => {
    try {
      const [s, h] = await Promise.all([api.get('/api/samples'), api.get('/api/evaluation')])
      setSamples(s || [])
      setHistory(h || [])
      if (h?.length && !result) setResult(h[0])
    } catch (err) {
      notify(err.message || 'Failed to load evaluation data.', 'error')
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const loadSampleBenchmark = (s) => {
    setTitle(`${s.title} — Benchmark`)
    setMeetingDate(s.meeting_date)
    setTranscript(s.transcript)
    setGtDecisionsText((s.ground_truth?.decisions || []).join('\n'))
    setGtActions(s.ground_truth?.action_items || [])
    notify(`Loaded ground-truth benchmark: ${s.title}`, 'info')
  }

  const updateActionRow = (idx, field, value) => {
    setGtActions((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)))
  }

  const addActionRow = () => {
    setGtActions((prev) => [
      ...prev,
      { description: '', owner: 'Owner not specified', deadline: 'Deadline not specified' },
    ])
  }

  const removeActionRow = (idx) => {
    setGtActions((prev) => prev.filter((_, i) => i !== idx))
  }

  const runEvaluation = async (e) => {
    e.preventDefault()
    if (transcript.trim().length < 20) {
      notify('Please enter a sample meeting transcript.', 'error')
      return
    }
    setRunning(true)
    try {
      const payload = {
        title: title.trim() || 'Evaluation Run',
        meeting_date: meetingDate,
        transcript: transcript.trim(),
        ground_truth_decisions: gtDecisionsText
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean),
        ground_truth_action_items: gtActions.filter((a) => a.description.trim()),
        similarity_threshold: Number(threshold),
      }
      const res = await api.post('/api/evaluation/run', payload)
      setResult(res)
      notify('Evaluation completed! Precision, Recall, and F1 computed.')
      loadData()
    } catch (err) {
      notify(err.message || 'Evaluation failed.', 'error')
    } finally {
      setRunning(false)
    }
  }

  const m = result?.metrics

  return (
    <Layout
      title="Evaluation & Performance"
      subtitle="Measure Precision, Recall, F1 Score, Owner Accuracy, and Deadline Accuracy against manual annotations"
    >
      <div className="space-y-6">
        {/* Sample Benchmarks */}
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Pre-Annotated Sample Benchmarks
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Click to populate transcript + ground-truth decisions, owners &amp; deadlines
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {samples.map((s) => (
              <button
                key={s.id}
                onClick={() => loadSampleBenchmark(s)}
                className="text-left rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-indigo-500"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{s.title}</p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {s.ground_truth?.decisions?.length || 0} decisions •{' '}
                  {s.ground_truth?.action_items?.length || 0} action items annotated
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Input Form */}
          <form onSubmit={runEvaluation} className="card p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              1. Transcript &amp; Ground-Truth Annotations
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Evaluation name"
                className="input-field sm:col-span-2"
              />
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sample Meeting Transcript
              </label>
              <textarea
                rows={7}
                required
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste a transcript or select a pre-annotated sample above..."
                className="input-field font-mono text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ground-Truth Decisions (one per line)
              </label>
              <textarea
                rows={3}
                value={gtDecisionsText}
                onChange={(e) => setGtDecisionsText(e.target.value)}
                placeholder="Enter each manually annotated explicit decision on a new line..."
                className="input-field text-xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ground-Truth Action Items
                </label>
                <button
                  type="button"
                  onClick={addActionRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" /> Add row
                </button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {gtActions.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      value={row.description}
                      onChange={(e) => updateActionRow(idx, 'description', e.target.value)}
                      placeholder="Task description"
                      className="input-field col-span-5 py-2 text-xs"
                    />
                    <input
                      value={row.owner}
                      onChange={(e) => updateActionRow(idx, 'owner', e.target.value)}
                      placeholder="Owner"
                      className="input-field col-span-3 py-2 text-xs"
                    />
                    <input
                      value={row.deadline}
                      onChange={(e) => updateActionRow(idx, 'deadline', e.target.value)}
                      placeholder="Deadline"
                      className="input-field col-span-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeActionRow(idx)}
                      className="col-span-1 flex justify-center text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-2.5 text-xs dark:bg-slate-900/50">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Matching Threshold: <strong>{Number(threshold).toFixed(2)}</strong>
              </span>
              <input
                type="range"
                min="0.15"
                max="0.85"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-40 accent-indigo-600"
              />
            </div>

            <button type="submit" disabled={running} className="btn-primary w-full py-3">
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Running Evaluation...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Run Precision &amp; Recall Evaluation
                </>
              )}
            </button>
          </form>

          {/* Results Dashboard */}
          <div className="space-y-4">
            <div className="card p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-indigo-600" />
                  2. Evaluation Metrics
                </h2>
                {result && (
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {result.analysis_engine}
                  </span>
                )}
              </div>

              {!m ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Select a sample benchmark on the top and click <strong>Run Evaluation</strong> to compute Precision, Recall, and F1 Score.
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Overall Highlight */}
                  <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-5 text-white">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                      Overall Combined Metrics (Micro-Averaged)
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                      <div>
                        <p className="text-2xl font-extrabold">{formatPct(m.overall.precision)}</p>
                        <p className="text-[11px] text-indigo-100">Precision</p>
                      </div>
                      <div>
                        <p className="text-2xl font-extrabold">{formatPct(m.overall.recall)}</p>
                        <p className="text-[11px] text-indigo-100">Recall</p>
                      </div>
                      <div>
                        <p className="text-2xl font-extrabold">{formatPct(m.overall.f1_score)}</p>
                        <p className="text-[11px] text-indigo-100">F1 Score</p>
                      </div>
                    </div>
                  </div>

                  {/* Breakdown Grid */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <MetricBox title="Decision Extraction" data={m.decisions} />
                    <MetricBox title="Action-Item Extraction" data={m.action_items} />
                    <AccuracyBox
                      title="Owner Identification Accuracy"
                      correct={m.owner_accuracy.correct}
                      total={m.owner_accuracy.total}
                      accuracy={m.owner_accuracy.accuracy}
                    />
                    <AccuracyBox
                      title="Deadline Identification Accuracy"
                      correct={m.deadline_accuracy.correct}
                      total={m.deadline_accuracy.total}
                      accuracy={m.deadline_accuracy.accuracy}
                    />
                  </div>

                  {/* Item-level Match / Missed (FN) / Extra (FP) Inspector */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Matched Action Items — TP ({m.action_items.matches?.length || 0})
                    </h3>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {(m.action_items.matches || []).length === 0 ? (
                        <p className="text-xs text-slate-400">No matched action items.</p>
                      ) : (
                        (m.action_items.matches || []).map((mt, i) => (
                          <div key={i} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-900/50">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-slate-900 dark:text-white">{mt.ground_truth}</span>
                              <span className="shrink-0 font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                                sim {mt.similarity}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-3 text-[11px]">
                              <span className="inline-flex items-center gap-1">
                                {mt.owner_correct ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <XCircle className="h-3.5 w-3.5 text-rose-500" />}
                                Owner: <strong>{mt.pred_owner}</strong> (gt: {mt.gt_owner})
                              </span>
                              <span className="inline-flex items-center gap-1">
                                {mt.deadline_correct ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <XCircle className="h-3.5 w-3.5 text-rose-500" />}
                                Deadline: <strong>{mt.pred_deadline}</strong> (gt: {mt.gt_deadline})
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Missed Items (FN) & Incorrectly Extracted (FP) */}
                    {((m.decisions.false_negative_items?.length || 0) > 0 ||
                      (m.decisions.false_positive_items?.length || 0) > 0 ||
                      (m.action_items.false_negative_items?.length || 0) > 0 ||
                      (m.action_items.false_positive_items?.length || 0) > 0) && (
                      <div className="grid gap-3 sm:grid-cols-2 pt-1">
                        <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-xs space-y-1.5 dark:border-amber-900/60 dark:bg-amber-950/20">
                          <p className="font-bold text-amber-800 dark:text-amber-300">
                            Missed Items — FN ({(m.decisions.false_negative_items?.length || 0) + (m.action_items.false_negative_items?.length || 0)})
                          </p>
                          {(m.decisions.false_negative_items || []).map((d, i) => (
                            <p key={`dfn-${i}`} className="text-[11px] text-slate-700 dark:text-slate-300">• [Decision] {d}</p>
                          ))}
                          {(m.action_items.false_negative_items || []).map((a, i) => (
                            <p key={`afn-${i}`} className="text-[11px] text-slate-700 dark:text-slate-300">• [Task] {a.description}</p>
                          ))}
                        </div>
                        <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3 text-xs space-y-1.5 dark:border-rose-900/60 dark:bg-rose-950/20">
                          <p className="font-bold text-rose-800 dark:text-rose-300">
                            Extra / Incorrect — FP ({(m.decisions.false_positive_items?.length || 0) + (m.action_items.false_positive_items?.length || 0)})
                          </p>
                          {(m.decisions.false_positive_items || []).map((d, i) => (
                            <p key={`dfp-${i}`} className="text-[11px] text-slate-700 dark:text-slate-300">• [Decision] {d}</p>
                          ))}
                          {(m.action_items.false_positive_items || []).map((a, i) => (
                            <p key={`afp-${i}`} className="text-[11px] text-slate-700 dark:text-slate-300">• [Task] {a.description}</p>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Decision Matches */}
                    {(m.decisions.matches?.length || 0) > 0 && (
                      <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3 text-xs space-y-1 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                        <p className="font-bold text-emerald-800 dark:text-emerald-300">
                          Matched Decisions — TP ({m.decisions.matches.length})
                        </p>
                        {m.decisions.matches.map((dm, i) => (
                          <p key={`dm-${i}`} className="text-[11px] text-slate-700 dark:text-slate-300">
                            ✓ {dm.ground_truth} <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">(sim {dm.similarity})</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Formulas & Disclaimer */}
                  <div className="rounded-xl border border-blue-200/80 bg-blue-50/60 p-3.5 text-[11px] text-slate-700 space-y-1 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-300">
                    <div className="flex items-center gap-1.5 font-bold text-blue-800 dark:text-blue-300">
                      <Info className="h-3.5 w-3.5" /> Methodology &amp; Caveat
                    </div>
                    <p>Precision = TP / (TP + FP) • Recall = TP / (TP + FN) • F1 = 2 × (P × R) / (P + R)</p>
                    <p>{m.disclaimer}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Saved History */}
            {history.length > 0 && (
              <div className="card p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 dark:text-slate-400">
                  Saved Evaluation History ({history.length})
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      onClick={() => setResult(h)}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                        result?.id === h.id
                          ? 'border-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-white">{h.title}</p>
                        <p className="text-[10px] text-slate-500">{formatDate(h.created_at)}</p>
                      </div>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                        F1: {formatPct(h.metrics?.overall?.f1_score)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

function MetricBox({ title, data }) {
  return (
    <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{title}</p>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
        <div>
          <p className="font-extrabold text-indigo-600 dark:text-indigo-400">{formatPct(data.precision)}</p>
          <p className="text-[10px] text-slate-500">Prec</p>
        </div>
        <div>
          <p className="font-extrabold text-blue-600 dark:text-blue-400">{formatPct(data.recall)}</p>
          <p className="text-[10px] text-slate-500">Rec</p>
        </div>
        <div>
          <p className="font-extrabold text-purple-600 dark:text-purple-400">{formatPct(data.f1_score)}</p>
          <p className="text-[10px] text-slate-500">F1</p>
        </div>
      </div>
      <p className="mt-2 text-[10px] text-slate-500 text-center">
        TP: {data.true_positives} • FP: {data.false_positives} • FN: {data.false_negatives}
      </p>
    </div>
  )
}

function AccuracyBox({ title, correct, total, accuracy }) {
  return (
    <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{title}</p>
      <p className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
        {formatPct(accuracy)}
      </p>
      <p className="text-[11px] text-slate-500">
        {correct} of {total} matched tasks correct
      </p>
    </div>
  )
}
