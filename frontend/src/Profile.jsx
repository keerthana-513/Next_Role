import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const button = 'cursor-pointer rounded-full bg-burgundy px-6 py-3 font-bold text-white disabled:opacity-60'

export default function Profile({ session }) {
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(true)
  const id = session.user.id

  useEffect(() => {
    supabase.from('profiles').select('resume_text').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error) setMessage(error.message)
      else setText(data?.resume_text ?? '')
      setBusy(false)
    })
  }, [id])

  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setMessage('Reading your resume')
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch(`${API}/resume/extract`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` }, body })
      const data = await res.json()
      if (res.ok) {
        setText(data.text)
        setMessage('Check the text, correct it, then save.')
      } else setMessage(data.detail)
    } catch {
      setMessage('Could not reach the server. Is the backend running?')
    }
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    const { error } = await supabase.from('profiles').upsert({ id, resume_text: text })
    setMessage(error ? error.message : 'Saved to your profile.')
    setBusy(false)
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-burgundy">Profile</h1>
        <button onClick={() => supabase.auth.signOut()} className="cursor-pointer text-burgundy underline">Sign out</button>
      </div>
      <p className="mt-1 text-sm">{session.user.email}</p>
      <label className="mt-6 block font-bold">Upload resume (PDF or DOCX)
        <input type="file" accept=".pdf,.docx" disabled={busy} onChange={upload} className="mt-2 block w-full font-normal" />
      </label>
      <label className="mt-6 block font-bold">Resume text
        <textarea rows={16} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} className="mt-2 w-full rounded-lg border border-burgundy/30 bg-white p-3 font-normal" />
      </label>
      <button onClick={save} disabled={busy || !text.trim()} className={`mt-3 ${button}`}>Save</button>
      <p role="status" className="mt-3 text-sm text-burgundy">{message}</p>
    </main>
  )
}
