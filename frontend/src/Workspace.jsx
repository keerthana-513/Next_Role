import Logo from './Logo.jsx'
import { useState } from 'react'
import { Search, Award, Speech, Bell, BookOpen, Briefcase, Calendar, ChartColumn, FileText, History, LogOut, MessageSquare, Medal, Mic, Target, User } from 'lucide-react'
import Ask from './Ask.jsx'
import Chat from './Chat.jsx'
import Communication from './Communication.jsx'
import Dashboard from './Dashboard.jsx'
import MonthCalendar from './MonthCalendar.jsx'
import Dates from './Dates.jsx'
import Interview from './Interview.jsx'
import Jobs from './Jobs.jsx'
import { supabase } from './supabase.js'
import Learn from './Learn.jsx'
import Match from './Match.jsx'
import Profile from './Profile.jsx'
import Resumes from './Resumes.jsx'

// Ordered as the journey runs: learn, practise, apply, track
const groups = [
  ['', [['Chat', MessageSquare], ['History', History], ['Profile', User]]],
  ['Learn', [['My Learnings', BookOpen], ['My Certificates', Award], ['Badges', Medal]]],
  ['Practise', [['Communication Test', Speech], ['Mock Interview', Mic]]],
  ['Apply', [['My Resumes', FileText], ['Ask My Docs', Search], ['JD Match', Target], ['Job Tracker', Briefcase]]],
  ['Track', [['Calendar', Calendar], ['Notifications', Bell], ['Progress Dashboard', ChartColumn]]],
]

export default function Workspace({ session }) {
  const [page, setPage] = useState('Chat')
  const [skill, setSkill] = useState('')
  const learn = (name) => { setSkill(name); setPage('My Learnings') }
  const [history, setHistory] = useState(false)
  const open = (name) => {
    setSkill('')
    if (name === 'History') {
      setHistory(page !== 'Chat' || !history)
      return setPage('Chat')
    }
    if (name === 'Chat') setHistory(false)
    setPage(name)
  }
  return (
    <div className="flex h-dvh">
      <nav className="flex shrink-0 flex-col gap-1 overflow-y-auto bg-burgundy p-2 text-white sm:w-60 sm:p-3">
        <p className="hidden items-center gap-2 px-3 pb-2 text-xl font-bold sm:flex"><Logo className="h-6 w-6" />NextRole</p>
        {groups.map(([group, items]) => (
          <div key={group} className="flex flex-col gap-1">
            {group && <p className="mt-3 hidden px-3 text-xs text-white/60 sm:block">{group}</p>}
            {items.map(([name, Icon]) => {
              const active = name === 'History' ? history && page === 'Chat' : page === name && !(name === 'Chat' && history)
              return (
                <button key={name} title={name} aria-label={name} aria-pressed={active} onClick={() => open(name)} className={`nav-btn flex shrink-0 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left text-sm sm:px-3 ${active ? 'nav-active' : ''}`}>
                  <Icon size={19} className="shrink-0" />
                  <span className="hidden sm:inline">{name}</span>
                </button>
              )
            })}
          </div>
        ))}
        <button title="Log out" aria-label="Log out" onClick={() => supabase.auth.signOut()} className="nav-btn mt-auto flex shrink-0 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left text-sm sm:px-3">
          <LogOut size={19} className="shrink-0" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </nav>
      {page === 'Chat' && <Chat session={session} history={history} />}
      {page === 'Profile' && <div className="flex-1 overflow-y-auto"><Profile session={session} /></div>}
      {page === 'My Resumes' && <div className="flex-1 overflow-y-auto"><Resumes session={session} /></div>}
      {['My Learnings', 'My Certificates', 'Badges'].includes(page) && <div className="flex-1 overflow-y-auto"><Learn key={page} page={page} session={session} initialSkill={skill} /></div>}
      {page === 'Mock Interview' && <div className="flex-1 overflow-y-auto"><Interview session={session} /></div>}
      {page === 'Job Tracker' && <div className="flex-1 overflow-y-auto"><Jobs /></div>}
      {page === 'Communication Test' && <div className="flex-1 overflow-y-auto"><Communication session={session} /></div>}
      {['Calendar', 'Notifications'].includes(page) && <div className="flex-1 overflow-y-auto">{page === 'Calendar' ? <MonthCalendar /> : <Dates key={page} page={page} />}</div>}
      {page === 'Progress Dashboard' && <div className="flex-1 overflow-y-auto"><Dashboard /></div>}
      {page === 'Ask My Docs' && <div className="flex-1 overflow-y-auto"><Ask session={session} /></div>}
      {page === 'JD Match' && <div className="flex-1 overflow-y-auto"><Match session={session} onLearn={learn} /></div>}
      {!['Chat', 'Profile', 'My Resumes', 'JD Match', 'Mock Interview', 'Communication Test', 'Job Tracker', 'Calendar', 'Notifications', 'Progress Dashboard', 'Ask My Docs', 'My Learnings', 'My Certificates', 'Badges'].includes(page) && <main className="p-8"><h1 className="text-2xl font-bold text-burgundy">{page}</h1><p className="mt-2">Coming in a later step.</p></main>}
    </div>
  )
}
