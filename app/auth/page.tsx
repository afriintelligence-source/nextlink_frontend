'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth/AuthContext'
import PasswordInput from './PasswordInput'

type Mode = 'login' | 'signup' | 'forgot'

const titles: Record<Mode, string> = {
  login: 'Sign in to Nextlink',
  signup: 'Create your account',
  forgot: 'Reset your password',
}

export default function AuthPage() {
  const { user, hasProfile, loading, signIn, signUp, sendPasswordReset, signingIn, signingUp, sendingReset } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading || hasProfile === null) return
    if (user && hasProfile) router.replace('/dashboard')
    else if (user && !hasProfile) router.replace('/onboarding')
  }, [user, hasProfile, loading, router])

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const submitting = signingIn || signingUp || sendingReset

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (mode === 'login') {
      const { error } = await signIn(email, password)
      if (error) setError(error)
    } else if (mode === 'signup') {
      const { error } = await signUp(email, password)
      if (error) setError(error)
    } else {
      const { error } = await sendPasswordReset(email)
      if (error) setError(error)
      else setMessage('Check your email for a password reset link.')
    }
  }

  function switchMode(next: Mode) {
    setError(null)
    setMessage(null)
    setMode(next)
  }

  const submitLabel =
    mode === 'login' ? (signingIn ? 'Signing in…' : 'Sign in')
    : mode === 'signup' ? (signingUp ? 'Creating account…' : 'Create account')
    : (sendingReset ? 'Sending…' : 'Send reset link')

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-8 shadow-sm border border-zinc-200 dark:border-zinc-800">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {titles[mode]}
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </div>

          {mode !== 'forgot' && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
            </div>
          )}

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {message && <p className="text-sm text-green-600 dark:text-green-400">{message}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 transition-colors hover:bg-zinc-700 dark:hover:bg-zinc-200 disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          {mode === 'forgot' ? (
            <p>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-medium text-zinc-900 dark:text-zinc-50 underline underline-offset-2"
              >
                Back to sign in
              </button>
            </p>
          ) : (
            <p className="text-center">
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                className="font-medium text-zinc-900 dark:text-zinc-50 underline underline-offset-2"
              >
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
