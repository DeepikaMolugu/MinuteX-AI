import React, { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UploadCloud,
  FileText,
  Mic,
  Video,
  Type,
  Sparkles,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Play,
  X,
} from 'lucide-react'
import Layout from '../components/Layout'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'
import { todayISO, formatBytes } from '../lib/formatters'

const TRANSCRIPT_EXTS = ['.txt', '.pdf', '.docx', '.vtt', '.srt', '.md']
const AUDIO_EXTS = ['.mp3', '.wav', '.m4a', '.mp4']
const MAX_MB = 50

export default function AnalyzePage() {
  const [tab, setTab] = useState('paste') // paste | file | audio
  const [title, setTitle] = useState('')
  const [meetingDate, setMeetingDate] = useState(todayISO())
  const [transcript, setTranscript] = useState('')
  const [provider, setProvider] = useState('auto')
  const [selectedFile, setSelectedFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [samples, setSamples] = useState([])
  const fileInputRef = useRef(null)
  const audioInputRef = useRef(null)
  const videoInputRef = useRef(null)
  const navigate = useNavigate()
  const { notify, systemStatus } = useApp()

  useEffect(() => {
    api.get('/api/samples').then(setSamples).catch(() => {})
  }, [])

  const validateAndSetFile = (file, mode) => {
    setError(null)
    if (!file) return
    const dot = file.name.lastIndexOf('.')
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : ''
    const allowed = mode === 'video' ? ['.mp4'] : mode === 'audio' ? AUDIO_EXTS : TRANSCRIPT_EXTS
    if (!allowed.includes(ext)) {
      setError({
        message: `Unsupported file type "${ext || 'unknown'}". Allowed for this tab: ${allowed.join(', ')}`,
      })
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError({ message: `File size exceeds the ${MAX_MB} MB limit.` })
      return
    }
    if (ext === '.mp4') setTab('video')
    else if (['.mp3', '.wav', '.m4a'].includes(ext)) setTab('audio')
    setSelectedFile(file)
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '))
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    validateAndSetFile(file, tab)
  }

  const loadSample = (s) => {
    setTab('paste')
    setTitle(s.title)
    setMeetingDate(s.meeting_date)
    setTranscript(s.transcript)
    setError(null)
    notify(`Loaded sample: ${s.title}`, 'info')
  }

  const runDemoMode = async (sampleId = 'q4-product-launch') => {
    setSubmitting(true)
    setError(null)
    setStage('Running Demo Mode with sample transcript...')
    setProgress(55)
    try {
      const report = await api.post(`/api/meetings/demo?sample_id=${sampleId}`, {})
      setProgress(100)
      notify('Demo meeting report generated!')
      navigate(`/reports/${report.id}`)
    } catch (err) {
      setError({ message: err.message })
    } finally {
      setSubmitting(false)
      setStage('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError({ message: 'Please enter a meeting title.' })
      return
    }

    setSubmitting(true)
    setProgress(10)

    try {
      let report
      if (tab === 'paste') {
        if (transcript.trim().length < 20) {
          throw new Error('Please paste at least 20 characters of meeting transcript.')
        }
        setStage('Parsing speaker labels & extracting decisions/tasks...')
        setProgress(45)
        report = await api.post('/api/meetings/analyze-text', {
          title: title.trim(),
          meeting_date: meetingDate,
          transcript: transcript.trim(),
          provider,
        })
        setProgress(100)
      } else if (tab === 'file') {
        if (!selectedFile) throw new Error('Please select a TXT, PDF, or DOCX transcript file.')
        setStage('Uploading transcript file...')
        const fd = new FormData()
        fd.append('title', title.trim())
        fd.append('meeting_date', meetingDate)
        fd.append('provider', provider)
        fd.append('file', selectedFile)
        report = await api.uploadForm('/api/meetings/analyze-file', fd, (pct) => {
          setProgress(Math.min(80, Math.max(15, pct)))
          if (pct >= 99) setStage('Extracting text & analyzing decisions/tasks...')
        })
        setProgress(100)
      } else {
        if (!selectedFile) throw new Error('Please select an MP3, WAV, M4A, or MP4 recording.')
        setStage(selectedFile.name.toLowerCase().endsWith('.mp4') ? 'Uploading MP4 video for automatic audio extraction...' : 'Uploading recording & invoking Whisper speech-to-text...')
        const fd = new FormData()
        fd.append('title', title.trim())
        fd.append('meeting_date', meetingDate)
        fd.append('provider', provider)
        fd.append('file', selectedFile)
        report = await api.uploadForm('/api/meetings/analyze-audio', fd, (pct) => {
          setProgress(Math.min(70, Math.max(15, pct)))
          if (pct >= 99) setStage(selectedFile.name.toLowerCase().endsWith('.mp4') ? 'Extracting audio with FFmpeg & transcribing with Whisper...' : 'Transcribing audio with Whisper...')
        })
        setProgress(100)
      }

      notify('Meeting analysis complete! Please review flagged items.')
      navigate(`/reports/${report.id}`)
    } catch (err) {
      const isWhisperError = err?.detail?.code === 'WHISPER_UNAVAILABLE'
      setError({
        message: err.message || 'Analysis failed.',
        isWhisperError,
      })
    } finally {
      setSubmitting(false)
      setStage('')
      setProgress(0)
    }
  }

  return (
    <Layout
      title="Analyze New Meeting"
      subtitle="Upload a transcript, drop an audio/video recording, or paste meeting notes"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="lg:col-span-2 card p-5 sm:p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80">
            {[
              { id: 'paste', label: 'Paste Text', icon: Type },
              { id: 'file', label: 'Transcript', icon: FileText },
              { id: 'audio', label: 'Upload Audio', icon: Mic },
              { id: 'video', label: 'Upload Video', icon: Video },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id)
                  setSelectedFile(null)
                  setError(null)
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-2 text-xs sm:text-sm font-semibold transition ${
                  tab === id
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Meeting Metadata */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Meeting Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q4 Product Launch Readiness Review"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Meeting Date *
              </label>
              <input
                type="date"
                required
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {/* Engine selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-900/50">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Extraction Engine:
            </span>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="auto">
                Auto ({systemStatus?.active_llm_engine === 'nlp_local' ? 'Guarded Rule-based NLP' : systemStatus?.active_llm_engine?.toUpperCase() || 'Auto'})
              </option>
              <option value="nlp_local">Local Rule-based NLP (Zero API cost)</option>
              <option value="openai" disabled={!systemStatus?.openai_configured}>
                OpenAI LLM {!systemStatus?.openai_configured ? '(API key not set)' : ''}
              </option>
              <option value="gemini" disabled={!systemStatus?.gemini_configured}>
                Google Gemini {!systemStatus?.gemini_configured ? '(API key not set)' : ''}
              </option>
            </select>
          </div>

          {/* Input Zone */}
          {tab === 'paste' ? (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Meeting Transcript (speaker labels &amp; timestamps supported)
              </label>
              <textarea
                rows={11}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder={`[00:00:15] Priya Nair: Good morning everyone. Let's review the launch plan.\n[00:01:02] David Kim: I will finish the load testing benchmark by 2026-12-24.\n[00:01:45] Priya Nair: We decided to freeze new features until release.`}
                className="input-field font-mono text-xs sm:text-sm leading-relaxed"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {transcript.trim().split(/\s+/).filter(Boolean).length} words pasted
              </p>
            </div>
          ) : (
            <div>
              {(tab === 'audio' || tab === 'video') && !systemStatus?.whisper?.available && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Whisper speech-to-text is not configured on this server.</p>
                    <p className="mt-0.5">
                      You can still validate your audio upload below (it will show an honest error
                      without fabricating transcripts), configure <code className="font-mono">OPENAI_API_KEY</code> or local <code className="font-mono">faster-whisper</code> in <code className="font-mono">backend/.env</code>, or use Demo Mode on the right.
                    </p>
                  </div>
                </div>
              )}

              {(tab === 'audio' || tab === 'video') && (
                <div className="mb-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition hover:border-blue-400 hover:bg-blue-50/40 dark:bg-slate-900/50 dark:hover:border-blue-500 ${
                      tab === 'audio'
                        ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/20 dark:border-blue-500'
                        : 'border-slate-200 bg-slate-50/80 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                      <Mic className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">Upload Audio</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">MP3, WAV, M4A (Max {MAX_MB} MB)</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition hover:border-purple-400 hover:bg-purple-50/40 dark:bg-slate-900/50 dark:hover:border-purple-500 ${
                      tab === 'video'
                        ? 'border-purple-500 bg-purple-50/50 ring-2 ring-purple-500/20 dark:border-purple-500'
                        : 'border-slate-200 bg-slate-50/80 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300">
                      <Video className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">Upload Video</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">MP4 (Max {MAX_MB} MB)</p>
                    </div>
                  </button>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept=".mp3,.wav,.m4a"
                    onChange={(e) => validateAndSetFile(e.target.files?.[0], 'audio')}
                    className="hidden"
                  />
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept=".mp4"
                    onChange={(e) => validateAndSetFile(e.target.files?.[0], 'video')}
                    className="hidden"
                  />
                </div>
              )}

              <div
                onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed ${tab === 'audio' || tab === 'video' ? 'p-7' : 'p-10'} text-center transition ${
                  dragActive
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                    : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={tab === 'video' ? '.mp4' : tab === 'audio' ? AUDIO_EXTS.join(',') : TRANSCRIPT_EXTS.join(',')}
                  onChange={(e) => validateAndSetFile(e.target.files?.[0], tab)}
                  className="hidden"
                />
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/15 to-purple-600/15 text-indigo-600 dark:text-indigo-400">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {dragActive ? 'Drop file here' : tab === 'video' ? 'Drag & drop an MP4 video here, or click Upload Video' : tab === 'audio' ? 'Or drag & drop an audio or MP4 video file here' : 'Drag & drop your file here, or click to browse'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {tab === 'video'
                    ? `Video: MP4 • Audio extracted automatically via FFmpeg (Max ${MAX_MB} MB)`
                    : tab === 'audio'
                    ? `Audio: MP3, WAV, M4A • Video: MP4 (Max ${MAX_MB} MB)`
                    : `Supports TXT, PDF, DOCX, SRT, VTT, MD (Max ${MAX_MB} MB)`}
                </p>
              </div>

              {selectedFile && (
                <>
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {selectedFile.name.toLowerCase().endsWith('.mp4') ? (
                        <Video className="h-4.5 w-4.5 text-purple-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatBytes(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedFile(null)
                      }}
                      className="rounded-lg p-1 text-slate-500 hover:bg-white dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {selectedFile.name.toLowerCase().endsWith('.mp4') && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-blue-800 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-200">
                      <Video className="h-4 w-4 shrink-0" />
                      <span>Video uploaded. Audio will be extracted automatically for transcription.</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="font-bold">Could not complete analysis</p>
                  <p className="text-xs leading-relaxed">{error.message}</p>
                  {error.isWhisperError && (
                    <button
                      type="button"
                      onClick={() => runDemoMode()}
                      className="btn-secondary text-xs py-1.5 px-3"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Launch Working Demo Mode (Sample Transcript)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          {submitting && (
            <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {stage || 'Processing meeting...'}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-200/70 dark:bg-indigo-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Conversation...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze Meeting &amp; Generate Report
              </>
            )}
          </button>
        </form>

        {/* Right Sidebar: Sample Transcripts */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Sample Transcripts (Quick Test)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Load a realistic transcript containing explicit decisions, tentative interpretations,
              missing owners, missing deadlines, and open questions.
            </p>
            <div className="mt-4 space-y-3">
              {samples.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{s.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {s.description}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => loadSample(s)}
                      className="btn-secondary flex-1 py-1.5 text-[11px]"
                    >
                      Load Text
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => runDemoMode(s.id)}
                      className="btn-primary flex-1 py-1.5 text-[11px]"
                    >
                      <Play className="h-3 w-3" />
                      Demo Run
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mandatory Accuracy Rules
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li>• Explicit statements separated from AI interpretations</li>
              <li>• Missing owner → <strong>Owner not specified</strong></li>
              <li>• Missing deadline → <strong>Deadline not specified</strong></li>
              <li>• Every item links to a verified transcript reference</li>
              <li>• Suggestions never auto-confirm without human review</li>
            </ul>
          </div>
        </div>
      </div>
    </Layout>
  )
}
