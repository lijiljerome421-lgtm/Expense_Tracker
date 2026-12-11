import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '@/service/authAPI'

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)

    try {
      const user = await authAPI.login({ email, password })
      setEmail('')
      setPassword('')
      if (onLoginSuccess) onLoginSuccess(user)
      navigate('/')
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Login failed. Check your email and password.'
      setErrorMsg(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-xl">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Login to your account</h2>
          <Link to="/signup" className="text-sm font-medium text-zinc-300 hover:text-white">
            Sign Up
          </Link>
        </div>
        <p className="mb-5 text-sm text-zinc-400">
          Enter your email below to login to your account
        </p>

        {errorMsg && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-2 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-zinc-200">Password</label>
              <span className="text-xs text-zinc-400">Forgot your password?</span>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500"
            />
          </div>

          <div className="rounded-xl bg-zinc-800/80 p-3 pt-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-60"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}