import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function App() {
  const [status, setStatus] = useState('Checking the server…')
  useEffect(() => {
    fetch(`${API}/health`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(() => setStatus('Server is connected.'))
      .catch(() => setStatus('Server is not reachable. Start the backend on port 8000.'))
  }, [])
  return (
    <main className="min-h-screen grid place-content-center gap-3 p-6 text-center">
      <h1 className="text-4xl font-bold text-burgundy">NextRole</h1>
      <p role="status" className="rounded-lg border border-burgundy/20 bg-tint px-4 py-3">{status}</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
