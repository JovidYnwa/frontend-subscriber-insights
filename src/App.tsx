import { useEffect, useState } from 'react'
import { getSession, onSessionChange } from '@/lib/api'
import { AuditPage } from '@/screens/audit/AuditPage'
import { CardPage } from '@/screens/card/CardPage'
import { Console } from '@/screens/Console'
import { Login } from '@/screens/Login'

// / — консоль с вкладками, /card — карточка абонента на одной странице, /audit — журнал обращений (админы).
const path = () => location.pathname.replace(/\/+$/, '')

export function App() {
  const [session, setSession] = useState(getSession)
  useEffect(() => onSessionChange(setSession), [])
  if (!session) return <Login />
  if (path() === '/card') return <CardPage login={session.login} />
  if (path() === '/audit') return <AuditPage login={session.login} />
  return <Console login={session.login} />
}
