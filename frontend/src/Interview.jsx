import { useState } from 'react'
import { supabase } from './supabase.js'
import MicButton, { say } from './Voice.jsx'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const field = 'w-full rounded-lg border border-burgundy/30 bg-white p-2'
const btn = 'cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60'

export default function Interview({ session }) {
  const [role, setRole] = useState('')
  const [language, setLanguage] = useState('English')
  const [jd, setJd] = useState('')
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState([])
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  const [voice, setVoice] = useState(true)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function call(path, list) {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, language, jd, turns: list }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Check what you typed.')
    return data
  }

  async function step(e, list) {
    e.preventDefault()
    setBusy(true)
    setNote('')
    try {
      if (list.length < 5) {
        const { question: q } = await call('/interview/next', list)
        setQuestion(q)
        setResult(null)
        if (voice) say(q)
      } else {
        const r = await call('/interview/score', list)
        setResult(r)
        setQuestion('')
        const { error } = await supabase.from('interviews').insert({ role, score: r.score, feedback: r.feedback })
        if (error) setNote(`Score not saved: ${error.message}`)
      }
      setTurns(list)
      setAnswer('')
    } catch (err) { setNote(err.message) }
    setBusy(false)
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold text-burgundy">Mock Interview</h1>
      <label className="block text-sm"><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Read questions aloud</label>
      {!question && (
        <form onSubmit={(e) => step(e, [])} className="space-y-3">
          <input required minLength={2} aria-label="Role" placeholder="Role, e.g. AI Intern" value={role} onChange={(e) => setRole(e.target.value)} className={field} />
          <input required aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)} className={field} />
          <textarea rows={4} maxLength={5000} aria-label="Job description" placeholder="Job description (optional)" value={jd} onChange={(e) => setJd(e.target.value)} className={field} />
          <p className="text-sm">Scored out of 100: relevance, depth, clarity and correctness, 25 each.</p>
          <button disabled={busy} className={btn}>{result ? 'Try again' : 'Start interview'}</button>
        </form>
      )}
      {question && (
        <form onSubmit={(e) => step(e, [...turns, { question, answer: answer.trim() }])} className="space-y-3">
          <p className="panel rounded-xl p-4"><b>Question {turns.length + 1} of 5.</b> {question}</p>
          <textarea required rows={5} aria-label="Your answer" placeholder="Type or record your answer" value={answer} onChange={(e) => setAnswer(e.target.value)} className={field} />
          <div className="flex flex-wrap gap-2">
            <MicButton session={session} disabled={busy} onError={setNote} onText={(t) => setAnswer((a) => `${a} ${t}`.trim())} />
            <button type="button" onClick={() => say(question)} className="cursor-pointer text-sm underline">Hear again</button>
            <button disabled={busy || !answer.trim()} className={btn}>{turns.length === 4 ? 'Get score' : 'Next question'}</button>
          </div>
        </form>
      )}
      {result && <section className="panel rounded-xl p-4"><h2 className="text-xl font-bold">Score: {result.score}/100</h2>{Object.entries(result.rubric ?? {}).map(([k, v]) => <p key={k} className="capitalize">{k}: {v}/25</p>)}<p className="mt-2 whitespace-pre-wrap">{result.feedback}</p></section>}
      <p role="status" className="text-sm text-burgundy">{busy ? 'Please wait…' : note}</p>
    </main>
  )
}
