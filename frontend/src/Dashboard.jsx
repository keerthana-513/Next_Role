import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('jobs').select('status'),
      supabase.from('courses').select('completed_at'),
      supabase.from('interviews').select('role,score,created_at').order('created_at', { ascending: false }),
    ]).then((results) => {
      const failed = results.find((r) => r.error)
      if (failed) return setError(failed.error.message)
      const [jobs, courses, scores] = results.map((r) => r.data)
      setData({ jobs, courses, scores })
    })
  }, [])

  const count = (status) => data.jobs.filter((j) => j.status === status).length

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">Progress Dashboard</h1>
      <p role="status" className="mt-2">{error || (!data && 'Loading…')}</p>
      {data && <>
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[...['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'].map((s) => [`Jobs: ${s}`, count(s)]),
            ['Courses completed', data.courses.filter((c) => c.completed_at).length]].map(([label, n]) => (
            <div key={label} className="rounded-lg bg-tint p-4"><p className="text-2xl font-bold text-burgundy">{n}</p><p className="text-sm">{label}</p></div>
          ))}
        </section>
        <h2 className="mt-6 text-xl font-bold text-burgundy">Recent scores</h2>
        {!data.scores.length && <p>No scores yet.</p>}
        {data.scores.slice(0, 8).map((s) => (
          <p key={s.created_at} className="mt-2 rounded-lg bg-white p-3 break-words">{s.role}: <b>{s.score}/100</b> ({new Date(s.created_at).toLocaleDateString()})</p>
        ))}
      </>}
    </main>
  )
}
