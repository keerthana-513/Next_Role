import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const key = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const field = 'rounded-lg border border-burgundy/30 bg-white px-3 py-2'
const btn = 'cursor-pointer rounded-lg border border-burgundy px-3 py-2 font-bold text-burgundy'

export default function MonthCalendar() {
  const now = new Date()
  const today = key(now.getFullYear(), now.getMonth(), now.getDate())
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [year, setYear] = useState(String(now.getFullYear()))
  const [picked, setPicked] = useState(today)
  const [title, setTitle] = useState('')
  const [marks, setMarks] = useState([])
  const [note, setNote] = useState('')

  async function load() {
    const [mine, jobs] = await Promise.all([
      supabase.from('important_dates').select('id,day,title').order('day'),
      supabase.from('jobs').select('id,company,role,next_date').not('next_date', 'is', null).neq('status', 'Rejected'),
    ])
    const error = mine.error || jobs.error
    if (error) setNote(error.message)
    setMarks([
      ...(mine.data ?? []).map((d) => ({ id: d.id, day: d.day, title: d.title, own: true })),
      ...(jobs.data ?? []).map((j) => ({ id: `job${j.id}`, day: j.next_date, title: `${j.role} at ${j.company}` })),
    ])
  }
  useEffect(() => { load() }, [])

  function show(y, m) {
    const d = new Date(2000, 0, 1)
    d.setFullYear(y, m, 1)
    if (d.getFullYear() < 1900 || d.getFullYear() > 2100) return
    setView({ y: d.getFullYear(), m: d.getMonth() })
    setYear(String(d.getFullYear()))
    setPicked(key(d.getFullYear(), d.getMonth(), 1))
  }

  async function add(e) {
    e.preventDefault()
    if (!title.trim()) return
    const { error } = await supabase.from('important_dates').insert({ day: picked, title: title.trim() })
    setNote(error ? error.message : '')
    if (!error) { setTitle(''); load() }
  }

  async function remove(mark) {
    if (!window.confirm(`Delete "${mark.title}"?`)) return
    const { error } = await supabase.from('important_dates').delete().eq('id', mark.id)
    setNote(error ? error.message : '')
    if (!error) load()
  }

  const blanks = new Date(view.y, view.m, 1).getDay()
  const days = new Date(view.y, view.m + 1, 0).getDate()
  const month = key(view.y, view.m, 1).slice(0, 7)
  const inMonth = marks.filter((d) => d.day.startsWith(month)).sort((a, b) => a.day.localeCompare(b.day))

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-bold text-burgundy">Calendar</h1>
      <p className="mt-2 text-sm">Click a date, type a name and mark it. Job tracker dates show here too.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => show(view.y, view.m - 1)} aria-label="Previous month" className={btn}>‹</button>
        <select aria-label="Month" value={view.m} onChange={(e) => show(view.y, Number(e.target.value))} className={field}>
          {MONTHS.map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select>
        <input aria-label="Year" type="number" min="1900" max="2100" value={year} className={`${field} w-24`}
          onChange={(e) => { setYear(e.target.value); if (e.target.value.length === 4) show(Number(e.target.value), view.m) }} />
        <button onClick={() => show(view.y, view.m + 1)} aria-label="Next month" className={btn}>›</button>
        <button onClick={() => { show(now.getFullYear(), now.getMonth()); setPicked(today) }} className={btn}>Today</button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <b key={d} className="text-xs text-burgundy">{d}</b>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = key(view.y, view.m, i + 1)
          const found = inMonth.filter((d) => d.day === date)
          return (
            <button key={date} onClick={() => setPicked(date)} aria-pressed={picked === date} aria-label={`${date} ${found.map((f) => f.title).join(', ')}`}
              className={`min-h-16 min-w-0 cursor-pointer rounded-lg border p-1 text-left align-top ${picked === date ? 'border-burgundy ring-2 ring-burgundy' : 'border-burgundy/20'} ${found.length ? 'bg-tint' : 'bg-white'}`}>
              <span className={`text-sm ${date === today ? 'rounded-full bg-burgundy px-1.5 font-bold text-white' : ''}`}>{i + 1}</span>
              {found.slice(0, 2).map((f) => <span key={f.id} className="block truncate text-xs font-bold text-burgundy">{f.title}</span>)}
              {found.length > 2 && <span className="block text-xs">+{found.length - 2} more</span>}
            </button>
          )
        })}
      </div>
      <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
        <input required maxLength={80} aria-label="Name for the date" placeholder={`Name for ${new Date(`${picked}T00:00`).toDateString()}`} value={title} onChange={(e) => setTitle(e.target.value)} className={`${field} min-w-0 flex-1`} />
        <button className="cursor-pointer rounded-lg bg-burgundy px-5 py-2 font-bold text-white">Mark date</button>
      </form>
      <p role="status" className="mt-2 text-sm text-burgundy">{note}</p>
      {inMonth.map((d) => (
        <article key={d.id} className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-tint p-3">
          <p className="min-w-0 break-words"><b>{new Date(`${d.day}T00:00`).toDateString()}</b> {d.title}</p>
          {d.own && <button onClick={() => remove(d)} className="cursor-pointer text-sm font-bold text-burgundy underline">Delete</button>}
        </article>
      ))}
    </main>
  )
}
