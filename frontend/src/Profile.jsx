import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const button = 'cursor-pointer rounded-full bg-burgundy px-6 py-3 font-bold text-white disabled:opacity-60'

const input = 'mt-1 w-full rounded-lg border border-burgundy/30 bg-white p-2 font-normal disabled:bg-gray-100'
const fields = [['full_name', 'Full name'], ['phone', 'Phone'], ['city', 'City'], ['college', 'College'], ['degree', 'Degree and year'], ['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['target_role', 'Target role'], ['cgpa', 'CGPA'], ['portfolio', 'Portfolio link']]

// Fill what a resume states clearly. College and degree are left to the user.
function basics(text) {
  const first = text.split('\n').map((l) => l.trim()).find(Boolean) ?? ''
  return {
    full_name: /^[A-Za-z][A-Za-z .]{1,59}$/.test(first) && !/resume|curriculum/i.test(first) ? first : '',
    phone: text.match(/(\+91[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/)?.[0] ?? '',
    linkedin: text.match(/linkedin\.com\/in\/[\w-]+/i)?.[0] ?? '',
    github: text.match(/github\.com\/[\w-]+/i)?.[0] ?? '',
  }
}

export default function Profile({ session }) {
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(true)
  const [info, setInfo] = useState({})
  const [file, setFile] = useState(null)
  const [saved, setSaved] = useState('')
  const id = session.user.id

  useEffect(() => {
    supabase.from('profiles').select('full_name,resume_text,details,resume_file').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error) setMessage(error.message)
      else {
        setText(data?.resume_text ?? '')
        setInfo({ ...data?.details, full_name: data?.full_name ?? '' })
        setSaved(data?.resume_file ?? '')
      }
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
        setFile(file)
        setInfo((old) => {
          const next = { ...old }
          for (const [k, v] of Object.entries(basics(data.text))) if (!next[k]) next[k] = v
          return next
        })
        setMessage('Check your details and resume text, then save.')
      } else setMessage(data.detail)
    } catch {
      setMessage('Could not reach the server. Is the backend running?')
    }
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    let path = saved
    if (file) {
      path = `${id}/resume.${file.name.split('.').pop().toLowerCase()}`
      const { error } = await supabase.storage.from('resumes').upload(path, file, { upsert: true })
      if (error) {
        setMessage(error.message)
        setBusy(false)
        return
      }
    }
    const { full_name = '', ...details } = info
    const { error } = await supabase.from('profiles').upsert({ id, full_name, details, resume_text: text, resume_file: path || null })
    if (!error) {
      setSaved(path)
      setFile(null)
    }
    setMessage(error ? error.message : 'Saved to your profile.')
    setBusy(false)
  }

  function link(url, name) {
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
  }

  async function original() {
    const name = `resume.${saved.split('.').pop()}`
    const { data, error } = await supabase.storage.from('resumes').createSignedUrl(saved, 60, { download: name })
    if (error) setMessage(error.message)
    else link(data.signedUrl, name)
  }

  async function download(format) {
    try {
      const res = await fetch(`${API}/resume/export`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, format }),
      })
      if (!res.ok) return setMessage('Could not create the file.')
      const url = URL.createObjectURL(await res.blob())
      link(url, `resume.${format}`)
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setMessage('Could not reach the server. Is the backend running?')
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-burgundy">Profile</h1>
        <button onClick={() => supabase.auth.signOut()} className="cursor-pointer text-burgundy underline">Sign out</button>
      </div>
      <h2 className="mt-6 text-xl font-bold text-burgundy">Basic information</h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold">Email
          <input value={session.user.email} disabled className={input} />
        </label>
        {fields.map(([key, label]) => (
          <label key={key} className="block text-sm font-bold">{label}
            <input value={info[key] ?? ''} maxLength={120} disabled={busy} onChange={(e) => setInfo({ ...info, [key]: e.target.value })} className={input} />
          </label>
        ))}
      </div>
      <h2 className="mt-8 text-xl font-bold text-burgundy">Resume</h2>
      <label className="mt-2 block font-bold">Upload resume (PDF or DOCX)
        <input type="file" accept=".pdf,.docx" disabled={busy} onChange={upload} className="mt-2 block w-full font-normal" />
      </label>
      {saved && <button onClick={original} className="mt-2 cursor-pointer text-burgundy underline">Download my uploaded resume ({saved.split('.').pop().toUpperCase()})</button>}
      <label className="mt-4 block font-bold">Resume text (used for job matching)
        <textarea rows={12} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} className={input} />
      </label>
      <div className="mt-3 flex flex-wrap gap-3">
        <button onClick={save} disabled={busy} className={button}>Save</button>
        <button onClick={() => download('pdf')} disabled={busy || !text.trim()} className={button}>Download PDF</button>
        <button onClick={() => download('docx')} disabled={busy || !text.trim()} className={button}>Download Word</button>
      </div>
      <p role="status" className="mt-3 text-sm text-burgundy">{message}</p>
    </main>
  )
}
