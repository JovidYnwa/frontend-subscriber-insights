import { useEffect, useState } from 'react'
import { getSession, onSessionChange } from '@/lib/api'
import { CardPage } from '@/screens/card/CardPage'
import { Console } from '@/screens/Console'
import { Login } from '@/screens/Login'

// / — консоль с вкладками, /card — карточка абонента на одной странице.
const isCard = () => location.pathname.replace(/\/+$/, '') === '/card'

export function App() {
  const [session, setSession] = useState(getSession)
  useEffect(() => onSessionChange(setSession), [])
  if (!session) return <Login />
  return isCard() ? <CardPage login={session.login} /> : <Console login={session.login} />
}
