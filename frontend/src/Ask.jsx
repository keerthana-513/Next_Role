import { useState } from 'react'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const btn = 'cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60'
const field = 'w-full rounded-lg border border-burgundy/30 bg-white p-2'

// Joins short lines into pieces of up to about 500 characters
function split(text) {
  const out = []
  let piece = ''
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (piece && piece.length + line.length > 500) { out.push(piece); piece = '' }
    piece += (piece ? '\n' : '') + line.slice(0, 1500)
  }
  return piece ? [...out, piece] : out
}

export default function Ask({ session }) {
  const [notes, setNotes] = useState('')
  const [question, setQuestion] = useState('')
  const [reply, setReply] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function call(path, body) {
    const res = await fetch(`${API}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json()
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Check your text and try again.')
    return data
  }
  const check = ({ data, error }) => { if (error) throw new Error(error.message); return data }

  async function run(work) {
    setBusy(true); setNote('')
    try { await work() } catch (e) { setNote(e.message) }
    setBusy(false)
  }

  const save = (source, text) => run(async () => {
    const pieces = split(text).slice(0, 90)
    if (!pieces.length) throw new Error('There is no text to add.')
    const { vectors } = await call('/rag/embed', { texts: pieces })
    check(await supabase.from('chunks').delete().eq('source', source))
    check(await supabase.from('chunks').insert(pieces.map((content, i) => ({ source, content, embedding: JSON.stringify(vectors[i]) }))))
    setNote(`${source} added (${pieces.length} pieces).`)
  })

  const addResume = () => run(async () => {
    const data = check(await supabase.from('profiles').select('resume_text').eq('id', session.user.id).maybeSingle())
    if (!data?.resume_text) throw new Error('Save your resume in Profile first.')
    await save('Resume', data.resume_text)
  })

  const ask = () => run(async () => {
    setReply(null)
    const { vectors } = await call('/rag/embed', { texts: [question], query: true })
    const found = check(await supabase.rpc('match_chunks', { query: JSON.stringify(vectors[0]) }))
    if (!found.length) throw new Error('Add your resume or notes first.')
    setReply({ ...(await call('/rag/answer', { question, chunks: found.map((f) => f.content) })), found })
  })

  return (
    <main className="mx-auto max-w-2xl space-y-3 px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">Ask My Docs</h1>
      <button onClick={addResume} disabled={busy} className={btn}>Add my resume</button>
      <textarea rows={4} maxLength={20000} aria-label="Notes or job description" placeholder="Or paste notes or a job description" value={notes} onChange={(e) => setNotes(e.target.value)} className={field} />
      <button onClick={() => save('Notes', notes)} disabled={busy || !notes.trim()} className={btn}>Add notes</button>
      <input aria-label="Question" maxLength={500} placeholder="Ask a question about your documents" value={question} onChange={(e) => setQuestion(e.target.value)} className={field} />
      <button onClick={ask} disabled={busy || question.trim().length < 3} className={btn}>Ask</button>
      <p role="status" className="text-sm text-burgundy">{busy ? 'Please wait…' : note}</p>
      {reply && <section className="panel rounded-xl p-4">
        <p className="whitespace-pre-wrap">{reply.answer}</p>
        {reply.sources.map((n) => <p key={n} className="mt-2 whitespace-pre-wrap text-sm"><b>Source: {reply.found[n - 1].source}</b><br />{reply.found[n - 1].content}</p>)}
      </section>}
    </main>
  )
}
