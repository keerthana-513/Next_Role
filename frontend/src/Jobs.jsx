import { useEffect, useState } from 'react'
import Apply from './Apply.jsx'
import Gmail from './Gmail.jsx'
import { supabase } from './supabase.js'

const statuses = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']
const empty = { company: '', role: '', link: '', next_date: '' }
const field = 'mt-1 w-full min-w-0 rounded-lg border border-burgundy/30 bg-white p-2 font-normal'

export default function Jobs() {
  const [jobs, setJobs] = useState([])
  const [form, setForm] = useState(empty)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState(null)

  const load = async () => {
    const { data, error } = await supabase.from('jobs').select('*').order('created_at', { ascending: false })
    if (error) setMessage(error.message)
    else setJobs(data)
  }
  useEffect(() => { load() }, [])

  async function run(query, done) {
    setBusy(true)
    const { error } = await query
    if (!error) await load()
    setMessage(error ? error.message : done)
    setBusy(false)
    return !error
  }

  async function add(e) {
    e.preventDefault()
    const row = { ...form, company: form.company.trim(), role: form.role.trim(), link: form.link.trim(), next_date: form.next_date || null }
    if (!row.company || !row.role) return setMessage('Enter a company and a role.')
    if (await run(supabase.from('jobs').insert(row), 'Job added.')) setForm(empty)
  }

  const followUp = (job) => setDraft({ id: job.id, text: `Subject: Following up on my ${job.role} application\n\nDear ${job.company} hiring team,\n\nI applied for the ${job.role} role and remain very interested. Could you please share an update on my application?\n\nThank you,\n[Your name]` })

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.text)
      setMessage('Draft copied. Check it before you send it.')
    } catch { setMessage('Could not copy. Select the text and copy it.') }
  }

  const input = (name, label, type = 'text') => (
    <label className="block font-bold">{label}
      <input type={type} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className={field} />
    </label>
  )

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-bold text-burgundy">Job tracker</h1>
      <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-2">
        {input('company', 'Company')}
        {input('role', 'Role')}
        {input('link', 'Job link', 'url')}
        {input('next_date', 'Next date', 'date')}
        <button disabled={busy} className="cursor-pointer justify-self-start rounded-full bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60">Add job</button>
      </form>
      <p role="status" className="mt-3 text-sm text-burgundy">{message}</p>
      <Gmail jobs={jobs} />
      {!jobs.length && <p>No jobs yet. Add the first one above.</p>}
      {jobs.map((job) => (
        <article key={job.id} className="mt-3 rounded-lg bg-tint p-4 break-words">
          <h2 className="font-bold">{job.role} at {job.company}</h2>
          {job.next_date && <p className="text-sm">Next date: {job.next_date}</p>}
          {/^https?:\/\//i.test(job.link) && <a href={job.link} target="_blank" rel="noreferrer" className="text-sm underline">Open job post</a>}
          <div className="mt-2 flex items-center gap-4">
            <select aria-label={`Status of ${job.role} at ${job.company}`} value={job.status} disabled={busy} className="rounded-lg bg-white p-2"
              onChange={(e) => run(supabase.from('jobs').update({ status: e.target.value }).eq('id', job.id), 'Status saved.')}>
              {statuses.filter((s) => job.status !== 'Saved' || s === 'Saved' || s === 'Rejected').map((s) => <option key={s}>{s}</option>)}
            </select>
            <button disabled={busy} className="cursor-pointer text-sm underline"
              onClick={() => {
                if (job.proof_file) supabase.storage.from('proofs').remove([job.proof_file])
                run(supabase.from('jobs').delete().eq('id', job.id), 'Job deleted.')
              }}>Delete</button>
            {job.status === 'Applied' && <button className="cursor-pointer text-sm underline" onClick={() => followUp(job)}>Follow-up draft</button>}
          </div>
          <Apply job={job} busy={busy} run={run} />
          {draft?.id === job.id && <>
            <textarea aria-label="Follow-up draft" rows={9} value={draft.text} onChange={(e) => setDraft({ id: job.id, text: e.target.value })} className={field} />
            <button className="cursor-pointer text-sm underline" onClick={copy}>Copy draft</button>
          </>}
        </article>
      ))}
    </main>
  )
}
