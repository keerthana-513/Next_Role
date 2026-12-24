import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-CA') // YYYY-MM-DD in local time
}

export default function Dates({ page }) {
  const [jobs, setJobs] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('jobs').select('id,company,role,status,next_date').not('next_date', 'is', null).neq('status', 'Rejected').order('next_date')
      .then(({ data, error }) => (error ? setError(error.message) : setJobs(data)))
  }, [])

  const today = day(0)
  const alerts = page === 'Notifications'
  const shown = (jobs ?? []).filter((j) => (alerts ? j.next_date <= day(7) : j.next_date >= today))
  const label = (date) => (date < today ? 'Overdue' : date === today ? 'Today' : date === day(1) ? 'Tomorrow' : '')

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">{page}</h1>
      <p className="mt-2 text-sm">{alerts ? 'Overdue and due in the next 7 days.' : 'Upcoming dates from your job tracker.'}</p>
      <p role="status" className="mt-2 text-burgundy">{error || (!jobs ? 'Loading…' : !shown.length ? 'Nothing here. Add a next date in the job tracker.' : '')}</p>
      {shown.map((j) => (
        <article key={j.id} className="mt-3 rounded-lg bg-tint p-4 break-words">
          <p className="font-bold">{new Date(`${j.next_date}T00:00`).toDateString()} {label(j.next_date)}</p>
          <p>{j.role} at {j.company} ({j.status})</p>
        </article>
      ))}
    </main>
  )
}
