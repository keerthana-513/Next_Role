import { useState } from 'react'
import { Award, Speech, Bell, BookOpen, Briefcase, Calendar, ChartColumn, FileText, MessageSquare, Medal, Mic, Target, User } from 'lucide-react'
import Chat from './Chat.jsx'
import Communication from './Communication.jsx'
import Dashboard from './Dashboard.jsx'
import Dates from './Dates.jsx'
import Interview from './Interview.jsx'
import Jobs from './Jobs.jsx'
import Learn from './Learn.jsx'
import Match from './Match.jsx'
import Profile from './Profile.jsx'
import Resumes from './Resumes.jsx'

const items = [
  ['Chat', MessageSquare], ['Profile', User], ['JD Match', Target], ['Mock Interview', Mic], ['Communication Test', Speech], ['My Resumes', FileText], ['Job Tracker', Briefcase], ['Calendar', Calendar],
  ['My Learnings', BookOpen], ['My Certificates', Award], ['Badges', Medal], ['Notifications', Bell], ['Progress Dashboard', ChartColumn],
]

export default function Workspace({ session }) {
  const [page, setPage] = useState('Chat')
  return (
    <div className="flex h-dvh">
      <nav className="flex shrink-0 flex-col gap-1 overflow-y-auto bg-burgundy p-2 text-white">
        {items.map(([name, Icon]) => (
          <button key={name} title={name} aria-label={name} onClick={() => setPage(name)} className={`cursor-pointer rounded-lg p-2 ${page === name ? 'bg-white/20' : ''}`}><Icon size={20} /></button>
        ))}
      </nav>
      {page === 'Chat' && <Chat session={session} />}
      {page === 'Profile' && <div className="flex-1 overflow-y-auto"><Profile session={session} /></div>}
      {page === 'My Resumes' && <div className="flex-1 overflow-y-auto"><Resumes session={session} /></div>}
      {['My Learnings', 'My Certificates', 'Badges'].includes(page) && <div className="flex-1 overflow-y-auto"><Learn key={page} page={page} session={session} /></div>}
      {page === 'Mock Interview' && <div className="flex-1 overflow-y-auto"><Interview session={session} /></div>}
      {page === 'Job Tracker' && <div className="flex-1 overflow-y-auto"><Jobs /></div>}
      {page === 'Communication Test' && <div className="flex-1 overflow-y-auto"><Communication session={session} /></div>}
      {['Calendar', 'Notifications'].includes(page) && <div className="flex-1 overflow-y-auto"><Dates key={page} page={page} /></div>}
      {page === 'Progress Dashboard' && <div className="flex-1 overflow-y-auto"><Dashboard /></div>}
      {page === 'JD Match' && <div className="flex-1 overflow-y-auto"><Match session={session} /></div>}
      {!['Chat', 'Profile', 'My Resumes', 'JD Match', 'Mock Interview', 'Communication Test', 'Job Tracker', 'Calendar', 'Notifications', 'Progress Dashboard', 'My Learnings', 'My Certificates', 'Badges'].includes(page) && <main className="p-8"><h1 className="text-2xl font-bold text-burgundy">{page}</h1><p className="mt-2">Coming in a later step.</p></main>}
    </div>
  )
}
