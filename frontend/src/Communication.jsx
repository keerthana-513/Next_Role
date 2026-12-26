import { useState } from 'react'
import { supabase } from './supabase.js'
import MicButton, { say } from './Voice.jsx'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const btn = 'cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60'
const questions = ['Introduce yourself.', 'Describe a project or activity you enjoyed.', 'Why should a company hire you?']
const LOW = 60

export default function Communication({ session }) {
  const [mode, setMode] = useState('start')
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState([])
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  const [reply, setReply] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sound, setSound] = useState(null)
  const [sounds, setSounds] = useState([])

  const ask = (q) => { setQuestion(q); setAnswer(''); setSound(null); say(q) }

  async function call(path, list) {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ turns: list }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Record your answer again.')
    return data
  }

  // A failed pronunciation check never blocks the test
  async function listen(wav) {
    setSound(null)
    const body = new FormData()
    body.append('file', wav, 'voice.wav')
    try {
      const res = await fetch(`${API}/comm/pronounce`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` }, body })
      const data = await res.json()
      if (res.ok && data.score !== null) setSound(data)
      else setNote('Pronunciation was not scored for this answer.')
    } catch { setNote('Pronunciation was not scored for this answer.') }
  }

  const average = sounds.length ? Math.round(sounds.reduce((sum, s) => sum + s.score, 0) / sounds.length) : null

  function begin() {
    setSounds([])
    setMode('test'); setTurns([]); setResult(null); setNote(''); ask(questions[0])
  }

  function coach() {
    setMode('coach'); setReply(null); setNote(''); ask('Tell me about your day.')
  }

  async function send() {
    setBusy(true)
    setNote('')
    const list = [...turns, { question, answer }]
    const heard = sound ? [...sounds, sound] : sounds
    try {
      if (mode === 'coach') {
        const r = await call('/comm/coach', [{ question, answer }])
        setReply(r)
        setQuestion(r.next)
        setAnswer('')
        say(`${r.better}. ${r.tip}. ${r.next}`)
      } else if (list.length < questions.length) {
        setTurns(list)
        setSounds(heard)
        ask(questions[list.length])
      } else {
        const r = await call('/comm/score', list)
        setSounds(heard)
        setResult(r)
        setMode('done')
        const { error } = await supabase.from('interviews').insert({
          role: 'English Communication Test',
          score: r.score,
          feedback: heard.length ? `${r.feedback} Pronunciation: ${Math.round(heard.reduce((sum, s) => sum + s.score, 0) / heard.length)}/100.` : r.feedback,
        })
        if (error) setNote(`Score not saved: ${error.message}`)
      }
    } catch (err) { setNote(err.message) }
    setBusy(false)
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold text-burgundy">English Communication Test</h1>
      {mode === 'start' && <><p>Answer 3 questions by speaking.</p><button onClick={begin} className={btn}>Start test</button></>}
      {reply && mode === 'coach' && <section className="rounded-xl bg-tint p-4"><p><b>Say it like this:</b> {reply.better}</p><p>{reply.tip}</p></section>}
      {(mode === 'test' || mode === 'coach') && (
        <section className="space-y-3">
          <p className="panel rounded-xl p-4">{question}</p>
          {answer && <p>You said: {answer}</p>}
          <div className="flex flex-wrap gap-2">
            <MicButton key={question} session={session} disabled={busy} onError={setNote} onText={setAnswer} onAudio={mode === 'test' ? listen : undefined} />
            <button onClick={() => say(question)} className="cursor-pointer text-sm underline">Hear again</button>
            <button onClick={send} disabled={busy || !answer.trim()} className={btn}>Send answer</button>
          </div>
        </section>
      )}
      {result && mode === 'done' && (
        <section className="space-y-3 panel rounded-xl p-4">
          <h2 className="text-xl font-bold text-burgundy">Score: {result.score}/100</h2>
          <p>{result.feedback}</p>
          {average !== null && <div>
            <h3 className="font-bold">Pronunciation: {average}/100 (rough AI estimate)</h3>
            {sounds.map((s, i) => <p key={i} className="text-sm">{s.tip}</p>)}
          </div>}
          {result.score < LOW && <button onClick={coach} className={btn}>Be my communication coach</button>}
          <button onClick={begin} className="block cursor-pointer underline">Take the test again</button>
        </section>
      )}
      <p role="status" className="text-sm text-burgundy">{busy ? 'Please wait…' : note}</p>
    </main>
  )
}
