import { type FormEvent, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldClear, FieldControl, FieldHelp, FieldIcon, Input } from '@/components/ui/input'
import { IconSearch } from '@/components/ui/tcell-icons'
import { signOut } from '@/lib/api'
import { formatPhone, normalizeMsisdn } from '@/lib/format'
import { Dossier } from './Dossier'
import s from './card.module.css'

// Карточка абонента: всё на одной странице. Адрес — /card?msisdn=…, консоль с вкладками живёт на / и не меняется.
const readMsisdn = () => normalizeMsisdn(new URLSearchParams(location.search).get('msisdn') ?? '')

export function CardPage({ login }: { login: string }) {
  const [msisdn, setMsisdn] = useState(readMsisdn)
  const [query, setQuery] = useState(() => (msisdn ? formatPhone(msisdn) : ''))
  const [queryError, setQueryError] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem('si.theme') === 'dark' ? 'dark' : 'light'
    const onPop = () => {
      const n = readMsisdn()
      setMsisdn(n)
      setQuery(n ? formatPhone(n) : '')
      setQueryError(false)
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  function open(next: string) {
    setMsisdn(next)
    setQuery(formatPhone(next))
    setQueryError(false)
    history.pushState(null, '', `/card?msisdn=${next}`)
    scrollTo({ top: 0 })
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = normalizeMsisdn(query)
    if (!n) {
      setQueryError(true)
      return
    }
    open(n)
  }

  return (
    <div className={`${s.shell} ds-root`}>
      <header className={s.top}>
        <div className={s.brand}>
          <span className={`${s.brandMark} t-d6`} aria-hidden="true">
            t
          </span>
          <span className="t-l1s">Карточка абонента</span>
        </div>

        <form className={s.search} onSubmit={submit} role="search" noValidate>
          <Field status={queryError ? 'error' : undefined} className={s.searchField}>
            <FieldControl size="sm">
              <FieldIcon>
                <IconSearch />
              </FieldIcon>
              <Input
                aria-label="Номер телефона"
                inputMode="tel"
                placeholder="+992 93 123 45 67"
                autoFocus={!msisdn}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setQueryError(false)
                }}
              />
              <FieldClear visible={query.length > 0} onClear={() => setQuery('')} />
            </FieldControl>
            {queryError && <FieldHelp>Введите 12 цифр с кодом 992 или 9 цифр без кода</FieldHelp>}
          </Field>
          <Button type="submit" size="sm">
            Найти
          </Button>
        </form>

        <div className={s.topActions}>
          <span className="t-l2m">{login}</span>
          <Button variant="secondary" size="sm" onClick={signOut}>
            Выйти
          </Button>
        </div>
      </header>

      <main className={s.main}>
        {msisdn ? (
          <Dossier key={msisdn} msisdn={msisdn} onOpen={open} />
        ) : (
          <div className={s.intro}>
            <h1 className="t-d4">Карточка абонента</h1>
            <p className="t-b2 muted">
              Введите номер телефона вверху страницы — данные договора, устройство, места и круг общения откроются на одной
              странице.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
