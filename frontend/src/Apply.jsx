import { useState } from 'react'
import { supabase } from './supabase.js'

const btn = 'cursor-pointer rounded-full bg-burgundy px-4 py-2 text-sm font-bold text-white disabled:opacity-60'

// Nothing is marked Applied without the user's approval and a proof
export default function Apply({ job, busy, run }) {
  const [proof, setProof] = useState('')
  const [file, setFile] = useState(null)

  async function save() {
    let path = null
    if (file) {
      const { data } = await supabase.auth.getUser()
      path = `${data.user.id}/${job.id}-${Date.now()}.${file.name.split('.').pop().toLowerCase()}`
      const { error } = await supabase.storage.from('proofs').upload(path, file)
      if (error) return { error }
    }
    return supabase.from('jobs').update({ status: 'Applied', applied_at: new Date().toISOString(), proof: proof.trim() || null, proof_file: path }).eq('id', job.id)
  }

  async function view() {
    const tab = window.open('', '_blank')
    const { data, error } = await supabase.storage.from('proofs').createSignedUrl(job.proof_file, 60)
    if (error) tab?.close()
    else if (tab) tab.location = data.signedUrl
  }

  if (job.status !== 'Saved') return (
    <div className="mt-2 text-sm">
      {job.applied_at && <p>Applied on {new Date(job.applied_at).toLocaleDateString()}</p>}
      {job.proof && <p className="whitespace-pre-wrap">Proof: {job.proof}</p>}
      {job.proof_file && <button onClick={view} className="cursor-pointer underline">View proof file</button>}
    </div>
  )

  if (!job.approved_at) return (
    <button disabled={busy} className={`mt-2 ${btn}`}
      onClick={() => window.confirm(`Approve applying to ${job.company} for ${job.role}?`) &&
        run(supabase.from('jobs').update({ approved_at: new Date().toISOString() }).eq('id', job.id), 'Approved. Apply on the company site, then save the proof.')}>
      Approve application
    </button>
  )

  return (
    <div className="mt-2">
      <label className="block text-sm font-bold">Proof (confirmation number or email text)
        <textarea rows={2} value={proof} maxLength={2000} onChange={(e) => setProof(e.target.value)} className="mt-1 w-full rounded-lg bg-white p-2 font-normal" />
      </label>
      <label className="mt-1 block text-sm">Screenshot or PDF (under 5 MB)
        <input type="file" accept=".png,.jpg,.jpeg,.pdf" onChange={(e) => setFile(e.target.files[0] ?? null)} className="block w-full" />
      </label>
      <button disabled={busy || (!proof.trim() && !file)} onClick={() => run(save(), 'Proof saved. Marked as applied.')} className={`mt-2 ${btn}`}>I applied: save proof</button>
    </div>
  )
}
