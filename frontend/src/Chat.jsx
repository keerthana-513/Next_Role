import { useEffect, useState } from 'react'
import { Share2, Trash2 } from 'lucide-react'
import MicButton, { say } from './Voice.jsx'
import { supabase } from './supabase.js'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const btn = 'cursor-pointer rounded-lg border border-burgundy/30 px-3 py-2 text-sm disabled:opacity-50'

// Resume replies start with this tag; only those get download buttons
const TAG = /^\s*\[RESUME\]\s*/

// Attached file text goes to Gemini, but the chat shows only the file name
function Bubble({ content, mine, onDownload }) {
  const [text, name] = mine ? content.split(/\n\nAttached file (.+?):\n/) : [content.replace(TAG, '')]
  return (
    <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-xl px-4 py-2 ${mine ? 'ml-auto w-fit bg-[#70303F] text-white shadow-md' : 'panel'}`}>
      {text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
      {name && <span className="mt-2 block rounded-lg bg-white/20 px-3 py-2 text-sm">📎 {name}</span>}
      {!mine && TAG.test(content) && (
        <span className="mt-3 flex gap-2">
          {[['pdf', 'PDF'], ['docx', 'Word']].map(([format, label]) => <button key={format} onClick={() => onDownload(text, format)} className="cursor-pointer rounded-lg border border-current px-3 py-1 text-sm font-bold">Download {label}</button>)}
        </span>
      )}
    </div>
  )
}

export default function Chat({ session, history }) {
  const [chats, setChats] = useState([])
  const [chatId, setChatId] = useState(null)
  const [messages, setMessages] = useState([])
  const [search, setSearch] = useState('')
  const [input, setInput] = useState('')
  const [file, setFile] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [voice, setVoice] = useState(false)
  const auth = { Authorization: `Bearer ${session.access_token}` }

  const loadChats = () => supabase.from('chats').select('id,title').order('created_at', { ascending: false })
    .then(({ data, error }) => (error ? setNote(error.message) : setChats(data)))
  useEffect(() => { loadChats() }, [])

  async function openChat(id) {
    setChatId(id)
    setNote('')
    if (!id) return setMessages([])
    const { data, error } = await supabase.from('messages').select('role,content').eq('chat_id', id).order('id')
    if (error) setNote(error.message)
    setMessages(data ?? [])
  }

  async function remove(c) {
    if (!window.confirm(`Delete "${c.title}"? This cannot be undone.`)) return
    const { error } = await supabase.from('chats').delete().eq('id', c.id)
    if (error) return setNote(error.message)
    if (c.id === chatId) openChat(null)
    loadChats()
  }

  // Shares a copy of the text; nothing becomes public on the server
  async function share(c) {
    const { data, error } = await supabase.from('messages').select('role,content').eq('chat_id', c.id).order('id')
    if (error) return setNote(error.message)
    const text = data.map((m) => `${m.role === 'user' ? 'You' : 'NextRole'}: ${m.role === 'user' ? m.content.split(/\n\nAttached file .+?:\n/)[0] : m.content}`).join('\n\n')
    try {
      if (navigator.share) await navigator.share({ title: c.title, text })
      else {
        await navigator.clipboard.writeText(text)
        setNote('Chat copied. Paste it anywhere to share.')
      }
    } catch (err) {
      if (err.name !== 'AbortError') setNote('Could not share. Use Export chat instead.')
    }
  }

  async function call(path, options) {
    const res = await fetch(`${API}${path}`, options)
    const data = await res.json()
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Message is too long')
    return data
  }

  async function download(content, format) {
    try {
      const res = await fetch(`${API}/resume/export`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ content, format }) })
      if (!res.ok) throw new Error('Could not create the file. Try again.')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(await res.blob())
      a.download = `resume.${format}`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (err) { setNote(err.message) }
  }

  async function attach(e) {
    const picked = e.target.files[0]
    e.target.value = ''
    if (!picked) return
    const body = new FormData()
    body.append('file', picked)
    setBusy(true)
    try {
      const { text } = await call('/resume/extract', { method: 'POST', headers: auth, body })
      setFile({ name: picked.name, text })
      setNote('')
    } catch (err) { setNote(err.message) }
    setBusy(false)
  }

  async function send(text) {
    const typed = text.trim()
    if (!typed || busy) return
    const content = file ? `${typed}\n\nAttached file ${file.name}:\n${file.text}` : typed
    const next = [...messages, { role: 'user', content }]
    setBusy(true)
    setNote('')
    try {
      const { data: me, error: profileError } = await supabase.from('profiles').select('full_name,resume_text,details').eq('id', session.user.id).maybeSingle()
      if (profileError) throw profileError
      const profile = me ? `Name: ${me.full_name ?? ''}\nEmail: ${session.user.email}\nDetails: ${JSON.stringify(me.details ?? {})}\nResume:\n${me.resume_text ?? ''}`.slice(0, 30000) : ''
      const { reply } = await call('/chat', {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, messages: next.slice(-39).map((m) => ({ role: m.role, text: m.content })) }),
      })
      let id = chatId
      if (!id) {
        const { data, error } = await supabase.from('chats').insert({ title: typed.slice(0, 40) }).select('id').single()
        if (error) throw error
        id = data.id
        setChatId(id)
        loadChats()
      }
      const { error } = await supabase.from('messages').insert([
        { chat_id: id, role: 'user', content },
        { chat_id: id, role: 'model', content: reply },
      ])
      setMessages([...next, { role: 'model', content: reply }])
      setInput('')
      if (voice) say(reply.replace(TAG, ''))
      setFile(null)
      if (error) setNote(error.message)
    } catch (err) {
      setInput(typed)
      setNote(err.message)
    }
    setBusy(false)
  }

  function exportChat() {
    const text = messages.map((m) => `${m.role === 'user' ? 'You' : 'NextRole'}: ${m.content}`).join('\n\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = 'nextrole-chat.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col sm:flex-row">
      {history && <aside className="slide-in flex max-h-40 shrink-0 flex-col gap-2 overflow-y-auto border-burgundy/20 bg-tint p-3 sm:max-h-none sm:w-60 sm:border-r">
        <input aria-label="Search chats" placeholder="Search chats" value={search} onChange={(e) => setSearch(e.target.value)} className="panel rounded-lg px-3 py-2 text-sm placeholder:text-white/70" />
        {chats.filter((c) => c.title.toLowerCase().includes(search.toLowerCase())).map((c) => (
          <div key={c.id} className={`flex items-center gap-1 rounded ${c.id === chatId ? 'bg-cream font-bold' : ''}`}>
            <button disabled={busy} onClick={() => openChat(c.id)} className="min-w-0 flex-1 cursor-pointer truncate px-2 py-1 text-left text-sm">{c.title}</button>
            <button disabled={busy} onClick={() => share(c)} title="Share chat" aria-label={`Share ${c.title}`} className="cursor-pointer p-1 text-burgundy"><Share2 size={15} /></button>
            <button disabled={busy} onClick={() => remove(c)} title="Delete chat" aria-label={`Delete ${c.title}`} className="cursor-pointer p-1 text-burgundy"><Trash2 size={15} /></button>
          </div>
        ))}
      </aside>}
      <section className="flex min-h-0 flex-1 flex-col p-3">
        <div className="flex justify-end gap-2">
          <button disabled={busy} onClick={() => openChat(null)} className={btn}>New chat</button>
          <button onClick={exportChat} disabled={!messages.length} className={btn}>Export chat</button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto py-3">
          {!messages.length && <p className="text-center text-burgundy">Ask about your career.</p>}
          {messages.map((m, i) => (
            <Bubble key={i} content={m.content} mine={m.role === 'user'} onDownload={download} />
          ))}
        </div>
        <p role="status" className="text-sm text-burgundy">{busy ? 'Please wait' : note}</p>
        {file && <button onClick={() => setFile(null)} className="self-start text-sm underline">Remove {file.name}</button>}
        <label className="text-sm"><input type="checkbox" checked={voice} onChange={(e) => { setVoice(e.target.checked); window.speechSynthesis?.cancel() }} /> Voice assistant (speak, then hear the reply)</label>
        <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="flex flex-wrap gap-2">
          <label className={btn}>Attach<input type="file" accept=".pdf,.docx" onChange={attach} disabled={busy} className="sr-only" /></label>
          <MicButton session={session} disabled={busy} onError={setNote} onText={(t) => (voice ? send(`${input} ${t}`) : setInput((v) => `${v} ${t}`.trim()))} />
          <input aria-label="Message" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message" className="panel min-w-0 flex-1 rounded-lg px-3 py-2 placeholder:text-white/70" />
          <button disabled={busy} className="cursor-pointer rounded-lg bg-burgundy px-5 py-2 font-bold text-white disabled:opacity-60">Send</button>
        </form>
      </section>
    </div>
  )
}
