import Logo from './Logo.jsx'
const serif = { fontFamily: '"DejaVu Serif", Georgia, serif' }

const delay = (seconds) => ({ '--delay': `${seconds}s` })

const Sheet = ({ title, className, wait }) => (
  <div style={delay(wait)} className={`float absolute w-[42%] h-[80%] rounded-lg p-3 sm:p-4 shadow-xl ${className}`}>
    <p className="font-bold text-xs sm:text-base text-stone-900">{title}</p>
    {[100, 78, 95, 62, 84].map((w) => (
      <div key={w} style={{ width: `${w}%` }} className="grow mt-3 h-1.5 rounded bg-burgundy/20" />
    ))}
  </div>
)

const steps = [
  ['Learn', 'Close your skill gaps', 'bg-tint text-stone-900 sm:h-24'],
  ['Apply', 'Send the right resume', 'bg-[#BF9491] text-stone-900 sm:h-28'],
  ['Interview', 'Practise with AI', 'bg-[#70303F] text-white sm:h-32'],
  ['Hired', 'Start your new role', 'bg-burgundy text-white sm:h-36'],
]

export default function Landing({ onAuth }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 sm:px-10">
      <header className="flex items-center justify-between py-5">
        <span className="flex items-center gap-2 text-xl font-bold text-burgundy"><Logo className="h-6 w-6" />NextRole</span>
        <nav className="flex items-center gap-4 text-sm">
          <button onClick={() => onAuth('signin')} className="cursor-pointer"><span className="hidden sm:inline">Already have an account? </span>Sign in</button>
          <button onClick={() => onAuth('signup')} className="cursor-pointer rounded-full bg-burgundy px-5 py-2 font-bold text-white">Sign up</button>
        </nav>
      </header>
      <main className="grid flex-1 items-center gap-10 py-6 md:grid-cols-2">
        <section>
          <h1 style={serif} className="rise text-4xl lg:text-6xl font-bold leading-tight text-burgundy">One you. A resume for every role.</h1>
          <p style={delay(.15)} className="rise mt-5">“Opportunities favour the prepared.”</p>
          <button onClick={() => onAuth('signup')} style={delay(.3)} className="rise lift mt-7 cursor-pointer rounded-full bg-burgundy px-6 py-3 font-bold text-white">Start with my resume</button>
        </section>
        <div aria-hidden="true" className="relative aspect-[6/5] w-full">
          <Sheet wait={.2} title="Data Analyst resume" className="left-[2%] top-[8%] -rotate-10 bg-tint" />
          <Sheet wait={.5} title="ML Intern resume" className="right-[2%] top-[2%] rotate-9 bg-[#BF9491]" />
          <Sheet wait={.8} title="AI Intern resume" className="left-[27%] top-[16%] -rotate-1 bg-white" />
          <p style={delay(1.3)} className="float absolute bottom-0 right-[6%] rounded-xl bg-burgundy px-4 py-3 text-sm text-white">Interview on Friday</p>
        </div>
      </main>
      <ol className="mt-8 grid gap-2 sm:grid-cols-4 sm:items-end sm:gap-3">
        {steps.map(([name, text, style], i) => (
          <li key={name} style={delay(.4 + i * .2)} className={`rise lift rounded-lg sm:rounded-b-none p-4 ${style}`}>
            <h2 className="font-bold">{name}</h2>
            <p className="text-xs">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
