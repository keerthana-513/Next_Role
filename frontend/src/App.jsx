import { useEffect, useState } from 'react'
import Auth from './Auth.jsx'
import Landing from './Landing.jsx'
import { supabase } from './supabase.js'

// Read before Supabase cleans up the URL
const resetLink = new URLSearchParams(window.location.search).has('reset')
const linkError = new URLSearchParams(window.location.hash.slice(1)).get('error_description')

export default function App() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(!supabase)
  const [mode, setMode] = useState(linkError ? 'forgot' : null)
  const [resetting, setResetting] = useState(resetLink)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setReady(true)
      if (event === 'PASSWORD_RECOVERY') setResetting(true)
      if (event === 'SIGNED_IN') setMode(null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const finishReset = () => {
    window.history.replaceState(null, '', '/')
    setResetting(false)
  }

  if (!ready) return null
  if (resetting && session) return <Auth mode="reset" setMode={setMode} onDone={finishReset} />
  if (session) return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="text-3xl font-bold text-burgundy">You’re signed in</h1>
      <p className="mt-2">{session.user.email}</p>
      <button onClick={() => supabase.auth.signOut()} className="mt-6 cursor-pointer rounded-full bg-burgundy px-6 py-3 font-bold text-white">Sign out</button>
    </main>
  )
  if (mode) return <Auth key={mode} mode={mode} setMode={setMode} initialMessage={linkError ?? ''} />
  return <Landing onAuth={setMode} />
}
