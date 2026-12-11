import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { authAPI } from '@/service/authAPI'
import { Button } from '@/components/ui/button'

export default function SignupPage({ onAuthSuccess }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)

    try {
      const user = await authAPI.register({ name, email, password })
      onAuthSuccess(user)
    } catch (err) {
      setError(
        err?.response?.data?.message || err.message || 'Could not create account'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 space-y-5">
        <div>
          <h1 className="text-xl font-semibold text-white">Create Account</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Start tracking your personal expenses
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="signup-name"
              className="block text-xs font-medium text-zinc-400 mb-1.5"
            >
              Name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block text-xs font-medium text-zinc-400 mb-1.5"
            >
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="block text-xs font-medium text-zinc-400 mb-1.5"
            >
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-400">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </Button>
        </form>

        <p className="text-xs text-zinc-400 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-white underline hover:text-zinc-200">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
