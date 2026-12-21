import { useEffect, useState } from 'react'
import { LoadingRows } from '@/components/states'
import { admin, getSession, onSessionChange } from '@/lib/api'
import { useRequest } from '@/lib/useRequest'
import { AuditPage } from '@/screens/audit/AuditPage'
import { CardPage } from '@/screens/card/CardPage'
import { ClientsPage } from '@/screens/clients/ClientsPage'
import { Console } from '@/screens/Console'
import { Login } from '@/screens/Login'

// / — стартовая: админу компании-клиенты, остальным проверка абонента.
// /subscriber — проверка абонента (консоль с вкладками), /card — карточка абонента на одной странице;
// для админов: /clients — компании-клиенты и их доступы, /audit — журнал обращений.
const path = () => location.pathname.replace(/\/+$/, '') || '/'

export function App() {
  const [session, setSession] = useState(getSession)
  useEffect(() => onSessionChange(setSession), [])
  if (!session) return <Login />
  const p = path()
  if (p === '/card') return <CardPage login={session.login} />
  if (p === '/audit') return <AuditPage login={session.login} />
  if (p === '/clients') return <ClientsPage login={session.login} />
  if (p === '/subscriber') return <Console login={session.login} />
  // Старые ссылки /?msisdn=… ведут на абонента.
  if (new URLSearchParams(location.search).has('msisdn')) return <Console login={session.login} />
  return <Home login={session.login} />
}

function Home({ login }: { login: string }) {
  const me = useRequest((signal) => admin.me(signal), [])
  if (me.state.status === 'loading')
    return (
      <div className="ds-root" style={{ padding: 'var(--gap-48) var(--gap-24)' }}>
        <LoadingRows rows={6} />
      </div>
    )
  // Не админ (403) или проверка не удалась — открываем то, что доступно всем.
  if (me.state.status === 'error') return <Console login={login} />
  return <ClientsPage login={login} />
}
