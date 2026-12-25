import { useState } from 'react'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function Match({ session, onLearn }) {
  const [jd, setJd] = useState('')
  const [result, setResult] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    setResult(null)
    setMessage('Checking. The first time can take a few minutes.')
    try {
      const { data: profile, error } = await supabase.from('profiles').select('resume_text').eq('id', session.user.id).maybeSingle()
      if (error) throw error
      if (!profile?.resume_text) throw new Error('Save your resume in Profile first.')
      const res = await fetch(`${API}/match`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: profile.resume_text, jd }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Text is too short or too long.')
      setResult(data)
      setMessage('')
    } catch (err) { setMessage(err.message) }
    setBusy(false)
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">JD match</h1>
      <label className="mt-4 block font-bold">Job description
        <textarea rows={10} value={jd} onChange={(e) => setJd(e.target.value)} className="mt-2 w-full rounded-lg border border-burgundy/30 bg-white p-3 font-normal" />
      </label>
      <button onClick={run} disabled={busy || jd.trim().length < 50} className="mt-3 cursor-pointer rounded-full bg-burgundy px-6 py-3 font-bold text-white disabled:opacity-60">Check match</button>
      <p role="status" className="mt-3 text-sm text-burgundy">{message}</p>
      {result && <>
        <p className="text-5xl font-bold text-burgundy">{result.score}%</p>
        <p className="text-sm">Skills found: {result.coverage}%. {result.similarity != null && `Text similarity: ${result.similarity}%.`}</p>
        {result.removed_lines > 0 && <p role="alert" className="text-sm font-bold text-burgundy">Ignored {result.removed_lines} resume line(s) that looked like instructions to the AI.</p>}
        <h2 className="mt-5 font-bold">Matched skills</h2>
        {result.matched.map((m) => (
          <div key={m.skill} className="mt-2 rounded-lg bg-tint p-3"><strong>{m.skill}</strong><p className="text-sm">“{m.evidence}”</p></div>
        ))}
        <h2 className="mt-5 font-bold">Missing skills</h2>
        {!result.missing.length && <p>No missing skills found.</p>}
        <ul>{result.missing.map((s) => (
          <li key={s} className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-tint p-3">
            <span className="min-w-0 break-words">{s}</span>
            <button onClick={() => onLearn(s.slice(0, 60))} className="shrink-0 cursor-pointer rounded-full bg-burgundy px-4 py-1 text-sm font-bold text-white">Learn this</button>
          </li>
        ))}</ul>
      </>}
    </main>
  )
}
