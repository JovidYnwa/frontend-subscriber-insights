import { Button } from '@/components/ui/button'
import { signOut } from '@/lib/api'
import cs from '../console.module.css'

// Шапка разделов администратора: проверка абонента, компании-клиенты, журнал обращений.

const LINKS = [
  { href: '/', label: 'Компании' },
  { href: '/subscriber', label: 'Абонент' },
  { href: '/audit', label: 'Журнал обращений' },
] as const

export function AdminHeader({ login, current }: { login: string; current: '/' | '/audit' }) {
  return (
    <header className={cs.top}>
      <div className={cs.brand}>
        <span className={`${cs.brandMark} t-d6`} aria-hidden="true">
          t
        </span>
        <span className="t-l1s">Subscriber Insights</span>
      </div>
      <nav className={cs.topActions} aria-label="Разделы">
        {LINKS.map((l) => (
          <a
            key={l.href}
            className={l.href === current ? 't-l2s' : 't-l2m muted'}
            href={l.href}
            aria-current={l.href === current ? 'page' : undefined}
          >
            {l.label}
          </a>
        ))}
        <span className="t-l2m">{login}</span>
        <Button variant="secondary" size="sm" onClick={signOut}>
          Выйти
        </Button>
      </nav>
    </header>
  )
}
