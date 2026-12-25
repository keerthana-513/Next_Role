import { useState } from 'react'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const API = 'https://gmail.googleapis.com/gmail/v1/users/me/messages'

const loadGoogle = () => new Promise((resolve, reject) => {
  if (window.google?.accounts) return resolve()
  const script = document.createElement('script')
  script.src = 'https://accounts.google.com/gsi/client'
  script.onload = resolve
  script.onerror = () => { script.remove(); reject(new Error('Could not load Google sign-in.')) }
  document.head.append(script)
})

// Read-only. The Google token stays in memory and no email is saved.
export default function Gmail({ jobs }) {
  const [mails, setMails] = useState([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const applied = jobs.filter((j) => j.status === 'Applied' || j.status === 'Interview')

  async function read(token) {
    const get = async (url) => {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error(`Gmail error ${res.status}. Check that the Gmail API is enabled.`)
      return res.json()
    }
    const found = []
    for (const company of [...new Set(applied.map((j) => j.company))].slice(0, 10)) {
      const q = encodeURIComponent(`"${company.replaceAll('"', '')}" newer_than:60d`)
      const list = await get(`${API}?maxResults=3&q=${q}`)
      for (const { id } of list.messages ?? []) {
        const mail = await get(`${API}/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`)
        const header = (name) => mail.payload.headers.find((h) => h.name.toLowerCase() === name)?.value
        found.push({ id: `${company}-${id}`, company, subject: header('subject') || '(no subject)', from: header('from'), snippet: mail.snippet })
      }
    }
    return found
  }

  async function check() {
    if (!CLIENT_ID) return setMessage('Add VITE_GOOGLE_CLIENT_ID to .env and restart the frontend.')
    setBusy(true)
    setMessage('Waiting for Google')
    try {
      await loadGoogle()
      const token = await new Promise((resolve, reject) => {
        window.google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: 'https://www.googleapis.com/auth/gmail.readonly',
          callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error('Gmail access was not given.'))),
          error_callback: () => reject(new Error('Google sign-in was closed or blocked.')),
        }).requestAccessToken()
      })
      const found = await read(token)
      setMails(found)
      setMessage(found.length ? 'Possible updates from the last 60 days. Check each one.' : 'No matching emails.')
    } catch (err) { setMessage(err.message) }
    setBusy(false)
  }

  return (
    <section className="mt-4">
      <button onClick={check} disabled={busy || !applied.length} className="cursor-pointer rounded-full border border-burgundy px-5 py-2 font-bold text-burgundy disabled:opacity-60">Check Gmail for updates</button>
      {!applied.length && <p className="text-sm">Available after you apply to a job.</p>}
      <p role="status" className="mt-2 text-sm text-burgundy">{message}</p>
      {mails.map((m) => (
        <article key={m.id} className="mt-2 break-words rounded-lg bg-white p-3 text-sm">
          <strong>{m.company}: {m.subject}</strong>
          <p>{m.from}</p>
          <p>{m.snippet?.replaceAll('&#39;', '’').replaceAll('&quot;', '"').replaceAll('&amp;', '&')}</p>
        </article>
      ))}
    </section>
  )
}
