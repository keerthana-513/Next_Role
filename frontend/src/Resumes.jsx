import { useEffect, useState } from 'react'
import { unsupported } from './facts.js'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const field = 'mt-2 w-full rounded-lg border border-burgundy/30 bg-white p-3 font-normal'
const btn = 'cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60'

export default function Resumes({ session }) {
  const [list, setList] = useState([])
  const [role, setRole] = useState('')
  const [jd, setJd] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [check, setCheck] = useState(null)

  const load = () => supabase.from('resumes').select('role,content').order('role')
    .then(({ data, error }) => (error ? setMessage(error.message) : setList(data)))
  useEffect(() => { load() }, [])

  async function call(path, body) {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) return res
    const { detail } = await res.json()
    throw new Error(typeof detail === 'string' ? detail : 'Text is too short or too long.')
  }

  async function create() {
    setBusy(true)
    setMessage('Creating your resume')
    try {
      const { data: profile, error } = await supabase.from('profiles').select('resume_text').eq('id', session.user.id).maybeSingle()
      if (error) throw error
      if (!profile?.resume_text) throw new Error('Save your resume in Profile first.')
      const { content } = await (await call('/resume/tailor', { resume: profile.resume_text, jd })).json()
      const saved = await supabase.from('resumes').upsert({ user_id: session.user.id, role: role.trim(), content })
      if (saved.error) throw saved.error
      await load()
      setMessage('Saved. Check it before you send it.')
    } catch (err) { setMessage(err.message) }
    setBusy(false)
  }

  async function checkFacts(item) {
    const { data, error } = await supabase.from('profiles').select('resume_text').eq('id', session.user.id).maybeSingle()
    if (error || !data?.resume_text) return setMessage(error?.message ?? 'Save your resume in Profile first.')
    setCheck({ role: item.role, flags: unsupported(data.resume_text, item.content) })
  }

  const edit = (name, content) => setCheck(null) || setList((all) => all.map((r) => (r.role === name ? { ...r, content } : r)))

  async function save(item) {
    setBusy(true)
    const { error } = await supabase.from('resumes').upsert({ user_id: session.user.id, role: item.role, content: item.content })
    setMessage(error ? error.message : 'Changes saved.')
    setBusy(false)
  }

  async function download(item, format) {
    try {
      const blob = await (await call('/resume/export', { content: item.content, format })).blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${item.role}.${format}`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (err) { setMessage(err.message) }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">My resumes</h1>
      <label className="mt-4 block font-bold">Role name
        <input value={role} maxLength={80} onChange={(e) => setRole(e.target.value)} className={field} />
      </label>
      <label className="mt-3 block font-bold">Job description
        <textarea rows={7} value={jd} onChange={(e) => setJd(e.target.value)} className={field} />
      </label>
      <button onClick={create} disabled={busy || !role.trim() || jd.trim().length < 50} className={`mt-3 ${btn}`}>Create resume</button>
      <p role="status" className="mt-3 text-sm text-burgundy">{message}</p>
      {list.map((item) => (
        <article key={item.role} className="mt-4 rounded-lg bg-tint p-4">
          <h2 className="font-bold">{item.role}</h2>
          <details><summary className="cursor-pointer text-sm underline">View / Edit</summary>
            <textarea aria-label={`Resume text for ${item.role}`} rows={14} value={item.content} onChange={(e) => edit(item.role, e.target.value)} className={`${field} text-sm`} />
            <button onClick={() => save(item)} disabled={busy || !item.content.trim()} className={btn}>Save changes</button>
          </details>
          <div className="mt-2 flex gap-2">
            <button onClick={() => download(item, 'pdf')} className={btn}>PDF</button>
            <button onClick={() => download(item, 'docx')} className={btn}>Word</button>
            <button onClick={() => checkFacts(item)} className={btn}>Check facts</button>
          </div>
          {check?.role === item.role && (
            <div role="status" className="mt-3 rounded-lg bg-white p-3 text-sm break-words">
              {!check.flags.length && <p>Every line is found in your profile resume.</p>}
              {check.flags.map((f, i) => (
                <p key={i} className="mt-2"><b>Check this line:</b> {f.line}{f.added.length > 0 && <span className="block text-burgundy">Not in your resume: {f.added.join(', ')}</span>}</p>
              ))}
            </div>
          )}
        </article>
      ))}
    </main>
  )
}
