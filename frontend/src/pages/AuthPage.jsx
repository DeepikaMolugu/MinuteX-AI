import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Briefcase, ArrowRight, ShieldCheck, Loader2 } from 'lucide-react'
import { BrandLogo } from '../components/Layout'
import { api } from '../lib/api'
import { useApp } from '../context/AppContext'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'Product Lead',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { loginSuccess, notify } = useApp()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup'
      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : form
      const res = await api.post(endpoint, payload)
      loginSuccess(res.token, res.user)
      notify(mode === 'login' ? 'Welcome back!' : 'Account created successfully!')
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-5 dark:from-[#080e1f] dark:via-[#0b1224] dark:to-[#131032]">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl md:grid-cols-2 dark:border-slate-800 dark:bg-[#0f172a]">
        {/* Left Brand Panel */}
        <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 p-10 text-white">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5 text-white font-extrabold text-xl">
              <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              MinuteXAI
            </Link>
            <h2 className="mt-10 text-3xl font-extrabold leading-tight">
              Never lose a decision or follow-up again.
            </h2>
            <p className="mt-4 text-sm text-indigo-100 leading-relaxed">
              Sign in to save your analyzed reports, review extracted tasks, manage ownership, and
              track precision/recall evaluation runs in the database.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 text-xs text-indigo-50 backdrop-blur border border-white/15">
            Secure salted scrypt password hashing &amp; HMAC-signed session tokens powered by the
            FastAPI backend.
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-7 sm:p-10">
          <div className="md:hidden mb-6">
            <BrandLogo />
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => { setMode('login'); setError('') }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError('') }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="mt-6 text-2xl font-extrabold text-slate-900 dark:text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? 'Access your saved meeting reports and action items.'
              : 'Get started with MinuteXAI in seconds.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      placeholder="Priya Nair"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Role
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      placeholder="Product Manager"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@company.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/dashboard"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Continue directly to Dashboard →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
