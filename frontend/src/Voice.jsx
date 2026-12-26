import { useRef, useState } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export function say(text) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text.replace(/[*#`]/g, '')))
}

// Browser recordings are converted to 16 kHz mono WAV, a format Gemini accepts
async function toWav(blob) {
  const ctx = new AudioContext({ sampleRate: 16000 })
  const data = (await ctx.decodeAudioData(await blob.arrayBuffer())).getChannelData(0)
  ctx.close()
  const view = new DataView(new ArrayBuffer(44 + data.length * 2))
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); view.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt ')
  ;[[16, 16, 4], [20, 1, 2], [22, 1, 2], [24, 16000, 4], [28, 32000, 4], [32, 2, 2], [34, 16, 2]]
    .forEach(([at, v, size]) => (size === 4 ? view.setUint32(at, v, true) : view.setUint16(at, v, true)))
  text(36, 'data'); view.setUint32(40, data.length * 2, true)
  data.forEach((x, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true))
  return new Blob([view], { type: 'audio/wav' })
}

export default function MicButton({ session, onText, onAudio, onError, disabled }) {
  const [state, setState] = useState('idle')
  const rec = useRef(null)

  async function toggle() {
    if (state === 'recording') return rec.current.stop()
    window.speechSynthesis?.cancel()
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      return onError('Mic is blocked. Click the icon next to the address bar, allow Microphone, then reload.')
    }
    const chunks = []
    const r = new MediaRecorder(stream)
    const timer = setTimeout(() => r.state === 'recording' && r.stop(), 90000)
    r.ondataavailable = (e) => chunks.push(e.data)
    r.onstop = async () => {
      clearTimeout(timer)
      stream.getTracks().forEach((t) => t.stop())
      setState('working')
      try {
        const body = new FormData()
        const wav = await toWav(new Blob(chunks))
        body.append('file', wav, 'voice.wav')
        const extra = onAudio?.(wav)
        const res = await fetch(`${API}/voice/transcribe`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` }, body })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail)
        await extra
        onText(data.text)
      } catch (err) { onError(err.message) }
      setState('idle')
    }
    rec.current = r
    r.start()
    setState('recording')
  }

  return (
    <button type="button" onClick={toggle} disabled={state === 'working' || (disabled && state === 'idle')} className="cursor-pointer rounded-lg border border-burgundy px-3 py-2 text-sm font-bold text-burgundy disabled:opacity-50">
      {state === 'recording' ? '⏹ Stop' : state === 'working' ? 'Typing…' : '🎤 Mic'}
    </button>
  )
}
