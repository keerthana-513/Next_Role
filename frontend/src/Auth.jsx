import { useState } from 'react'
import { supabase } from './supabase.js'

const views = {
  signin: ['Sign in', 'Sign in'],
  signup: ['Create your account', 'Sign up'],
  forgot: ['Forgot password', 'Send reset link'],
  reset: ['Set a new password', 'Save password'],
}
const input = 'mt-1 w-full rounded-lg border border-burgundy/30 bg-white px-3 py-2'
const link = 'cursor-pointer text-sm text-burgundy underline'

export default function Auth({ mode, setMode, onDone, initialMessage = '' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState(initialMessage)
  const [busy, setBusy] = useState(false)
  const [title, action] = views[mode]
  const go = (next) => { setMessage(''); setPassword(''); setMode(next) }

  async function submit(e) {
    e.preventDefault()
    if (!supabase) return setMessage('Supabase is not set up. Add the keys to .env and restart.')
    setBusy(true)
    setMessage('')
    const { auth } = supabase
    const home = window.location.origin
    try {
      const { data, error } = await {
        signin: () => auth.signInWithPassword({ email, password }),
        signup: () => auth.signUp({ email, password, options: { emailRedirectTo: home } }),
        forgot: () => auth.resetPasswordForEmail(email, { redirectTo: `${home}/?reset=1` }),
        reset: () => auth.updateUser({ password }),
      }[mode]()
      if (error) setMessage(error.message)
      else if (mode === 'signup' && !data.session) setMessage('Check your email to confirm your account.')
      else if (mode === 'forgot') setMessage('If that email has an account, a reset link is on its way.')
      else if (mode === 'reset') onDone()
    } catch {
      setMessage('Could not reach the server. Try again.')
    }
    setBusy(false)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <h1 className="text-3xl font-bold text-burgundy">{title}</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode !== 'reset' && (
          <label className="block text-sm">Email
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
        )}
        {mode !== 'forgot' && (
          <label className="block text-sm">{mode === 'reset' ? 'New password' : 'Password'}
            <input type="password" required minLength={mode === 'signin' ? undefined : 8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </label>
        )}
        <button disabled={busy} className="w-full cursor-pointer rounded-full bg-burgundy py-3 font-bold text-white disabled:opacity-60">{busy ? 'Please wait' : action}</button>
        <p role="status" className="text-sm text-burgundy">{message}</p>
      </form>
      <div className="mt-3 flex flex-wrap gap-4">
        {mode === 'signin' && <>
          <button className={link} onClick={() => go('forgot')}>Forgot password?</button>
          <button className={link} onClick={() => go('signup')}>Create account</button>
        </>}
        {(mode === 'signup' || mode === 'forgot') && <button className={link} onClick={() => go('signin')}>Back to sign in</button>}
        {mode !== 'reset' && <button className={link} onClick={() => go(null)}>Home</button>}
      </div>
    </main>
  )
}
