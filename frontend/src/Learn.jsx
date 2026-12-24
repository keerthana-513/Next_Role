import { useEffect, useState } from 'react'
import { Medal } from 'lucide-react'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const field = 'mt-2 w-full rounded-lg border border-burgundy/30 bg-white p-2 font-normal'
const btn = 'cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60'

export default function Learn({ session, page }) {
  const [courses, setCourses] = useState([])
  const [open, setOpen] = useState(null)
  const [skill, setSkill] = useState('')
  const [language, setLanguage] = useState('English')
  const [picks, setPicks] = useState({})
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => supabase.from('courses').select('skill,data,completed_at').order('skill')
    .then(({ data, error }) => (error ? setMessage(error.message) : setCourses(data)))
  useEffect(() => { load() }, [])

  async function call(path, body) {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) return res
    const { detail } = await res.json()
    throw new Error(typeof detail === 'string' ? detail : 'Check what you typed.')
  }

  async function run(task) {
    setBusy(true)
    setMessage('Please wait. A new course can take a few minutes.')
    try { setMessage((await task()) ?? '') } catch (err) { setMessage(err.message) }
    setBusy(false)
  }

  async function save(course) {
    const { error } = await supabase.from('courses').upsert({ user_id: session.user.id, ...course })
    if (error) throw error
    setOpen(course)
    await load()
  }

  const start = () => run(async () => {
    const name = skill.trim()
    const old = courses.find((c) => c.skill.toLowerCase() === name.toLowerCase() && c.completed_at)
    if (old) return 'You already completed this skill.'
    const data = await (await call('/learn/course', { skill: name, language })).json()
    setPicks({})
    setAnswer('')
    await save({ skill: name, data, completed_at: null })
  })

  const finish = () => run(async () => {
    const right = open.data.quiz.filter((q, i) => picks[i] === q.answer).length
    const total = open.data.quiz.length
    if (right < Math.ceil(total * 0.8)) return `Quiz: ${right}/${total}. Read the lessons and try again.`
    const result = await (await call('/learn/review', { task: open.data.project, answer })).json()
    if (!result.passed) return `Quiz passed. Project: ${result.feedback}`
    await save({ ...open, completed_at: new Date().toISOString() })
    return `Completed. Certificate and badge earned. ${result.feedback}`
  })

  const download = (course) => run(async () => {
    const { data } = await supabase.from('profiles').select('resume_text').eq('id', session.user.id).maybeSingle()
    const name = data?.resume_text?.split('\n')[0].trim().slice(0, 80) || session.user.email
    const blob = await (await call('/learn/certificate', { name, skill: course.skill })).blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${course.skill} certificate.pdf`
    a.click()
    URL.revokeObjectURL(a.href)
  })

  const done = courses.filter((c) => c.completed_at)

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">{page}</h1>
      <p role="status" className="mt-2 text-sm text-burgundy">{message}</p>
      {page !== 'My Learnings' && !done.length && <p className="mt-3">Finish a course in My Learnings to earn one.</p>}
      {page === 'My Certificates' && done.map((c) => (
        <div key={c.skill} className="mt-3 flex items-center justify-between rounded-lg bg-tint p-4">
          <strong>{c.skill}</strong><button disabled={busy} onClick={() => download(c)} className={btn}>Download</button>
        </div>
      ))}
      {page === 'Badges' && <div className="mt-3 flex flex-wrap gap-3">
        {done.map((c) => <div key={c.skill} className="flex w-32 flex-col items-center rounded-lg bg-tint p-4 text-center text-burgundy"><Medal size={40} /><strong>{c.skill}</strong></div>)}
      </div>}
      {page === 'My Learnings' && <>
        <label className="mt-3 block font-bold">Skill to learn
          <input value={skill} maxLength={60} onChange={(e) => setSkill(e.target.value)} placeholder="Docker" className={field} />
        </label>
        <label className="mt-3 block font-bold">Language
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={field}>
            {['English', 'Tamil', 'Tanglish', 'Hindi', 'Malayalam', 'Telugu', 'Kannada'].map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <button onClick={start} disabled={busy || skill.trim().length < 2} className={`mt-3 ${btn}`}>Start course</button>
        <div className="mt-4 flex flex-wrap gap-2">
          {courses.map((c) => <button key={c.skill} disabled={busy} onClick={() => { setOpen(c); setPicks({}); setAnswer(''); setMessage('') }} className="cursor-pointer rounded-full border border-burgundy/30 bg-tint px-4 py-1">{c.completed_at ? '✓ ' : ''}{c.skill}</button>)}
        </div>
        {open && <section className="mt-5">
          <h2 className="text-xl font-bold text-burgundy">{open.skill} roadmap</h2>
          {open.data.lessons.map((l, i) => (
            <details key={`${open.skill}${i}`} className="mt-2 rounded-lg bg-tint p-3"><summary className="cursor-pointer font-bold">{i + 1}. {l.title}</summary><p className="mt-2 whitespace-pre-wrap">{l.text}</p></details>
          ))}
          <h3 className="mt-5 font-bold">Quiz (80% to pass)</h3>
          {open.data.quiz.map((q, i) => (
            <fieldset key={`${open.skill}${i}`} className="mt-3"><legend>{i + 1}. {q.question}</legend>
              {q.options.map((o, j) => <label key={j} className="block"><input type="radio" name={`q${i}`} checked={picks[i] === j} onChange={() => setPicks({ ...picks, [i]: j })} /> {o}</label>)}
            </fieldset>
          ))}
          <label className="mt-5 block font-bold">Mini project
            <span className="block whitespace-pre-wrap font-normal">{open.data.project}</span>
            <textarea rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Paste your code or explain what you did" className={field} />
          </label>
          {!open.completed_at && <button onClick={finish} disabled={busy || answer.trim().length < 30} className={`mt-3 ${btn}`}>Submit</button>}
          <p role="status" className="mt-2 text-sm text-burgundy">{message}</p>
        </section>}
      </>}
    </main>
  )
}
