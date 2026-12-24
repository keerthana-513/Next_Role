import { useState } from 'react'

const serif = { fontFamily: '"DejaVu Serif", Georgia, serif' }
const soon = 'Accounts open in Step 3.'

const Sheet = ({ title, className }) => (
  <div className={`absolute w-[42%] h-[80%] rounded-lg p-3 sm:p-4 shadow-xl ${className}`}>
    <p className="font-bold text-xs sm:text-base text-stone-900">{title}</p>
    {[100, 78, 95, 62, 84].map((w) => (
      <div key={w} style={{ width: `${w}%` }} className="mt-3 h-1.5 rounded bg-burgundy/20" />
    ))}
  </div>
)

const steps = [
  ['Learn', 'Close your skill gaps', 'bg-tint text-stone-900 sm:h-24'],
  ['Apply', 'Send the right resume', 'bg-[#DDA9A6] text-stone-900 sm:h-28'],
  ['Interview', 'Practise with AI', 'bg-[#A64D5E] text-white sm:h-32'],
  ['Hired', 'Start your new role', 'bg-burgundy text-white sm:h-36'],
]

export default function Landing() {
  const [note, setNote] = useState('')
  const open = () => setNote(soon)
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 sm:px-10">
      <header className="flex items-center justify-between py-5">
        <span className="text-xl font-bold text-burgundy">NextRole</span>
        <nav className="flex items-center gap-4 text-sm">
          <button onClick={open} className="cursor-pointer"><span className="hidden sm:inline">Already have an account? </span>Sign in</button>
          <button onClick={open} className="cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white">Sign up</button>
        </nav>
      </header>
      <main className="grid flex-1 items-center gap-10 py-6 md:grid-cols-2">
        <section>
          <h1 style={serif} className="text-4xl lg:text-6xl font-bold leading-tight text-burgundy">One you. A resume for every role.</h1>
          <p className="mt-5">“Opportunities favour the prepared.”</p>
          <button onClick={open} className="mt-7 cursor-pointer rounded-full bg-burgundy px-6 py-3 font-bold text-white">Start with my resume</button>
          <p role="status" className="mt-3 h-6 text-sm text-burgundy">{note}</p>
        </section>
        <div aria-hidden="true" className="relative aspect-[6/5] w-full">
          <Sheet title="Data Analyst resume" className="left-[2%] top-[8%] -rotate-10 bg-tint" />
          <Sheet title="ML Intern resume" className="right-[2%] top-[2%] rotate-9 bg-[#DDA9A6]" />
          <Sheet title="AI Intern resume" className="left-[27%] top-[16%] -rotate-1 bg-white" />
          <p className="absolute bottom-0 right-[6%] rounded-xl bg-burgundy px-4 py-3 text-sm text-white">Interview on Friday</p>
        </div>
      </main>
      <ol className="mt-8 grid gap-2 sm:grid-cols-4 sm:items-end sm:gap-3">
        {steps.map(([name, text, style]) => (
          <li key={name} className={`rounded-lg sm:rounded-b-none p-4 ${style}`}>
            <h2 className="font-bold">{name}</h2>
            <p className="text-xs">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
