import { type FormEvent, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldClear, FieldControl, FieldHelp, FieldIcon, FieldLabel, Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { IconMoon, IconSearch, IconSun } from '@/components/ui/tcell-icons'
import { admin, signOut } from '@/lib/api'
import { formatPhone, normalizeMsisdn } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { ContactsTab } from './tabs/ContactsTab'
import { IdentifyTab } from './tabs/IdentifyTab'
import { KycTab } from './tabs/KycTab'
import { LocationTab } from './tabs/LocationTab'
import { SimsTab } from './tabs/SimsTab'
import s from './console.module.css'

const TABS = [
  { value: 'kyc', label: 'KYC' },
  { value: 'sims', label: 'SIM-карты' },
  { value: 'location', label: 'Местоположение' },
  { value: 'contacts', label: 'Круг общения' },
  { value: 'identify', label: 'Проверка владельца' },
] as const
type Tab = (typeof TABS)[number]['value']

// Номер и вкладка живут в адресе (?msisdn=…&tab=…): обновление страницы и ссылка коллеге открывают то же самое.
function readUrl(): { msisdn: string | null; tab: Tab } {
  const q = new URLSearchParams(location.search)
  const tab = TABS.find((t) => t.value === q.get('tab'))?.value ?? 'kyc'
  return { msisdn: normalizeMsisdn(q.get('msisdn') ?? ''), tab }
}

function writeUrl(msisdn: string | null, tab: Tab, push: boolean) {
  const q = new URLSearchParams()
  if (msisdn) q.set('msisdn', msisdn)
  if (msisdn && tab !== 'kyc') q.set('tab', tab)
  const url = q.size ? `?${q}` : location.pathname
  if (push) history.pushState(null, '', url)
  else history.replaceState(null, '', url)
}

function useTheme() {
  const [dark, setDark] = useState(() => localStorage.getItem('si.theme') === 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('si.theme', dark ? 'dark' : 'light')
  }, [dark])
  return [dark, () => setDark((d) => !d)] as const
}

export function Console({ login }: { login: string }) {
  const initial = readUrl()
  const [msisdn, setMsisdn] = useState<string | null>(initial.msisdn)
  const [tab, setTab] = useState<Tab>(initial.tab)
  const [query, setQuery] = useState(initial.msisdn ? formatPhone(initial.msisdn) : '')
  const [queryError, setQueryError] = useState(false)
  const [dark, toggleTheme] = useTheme()
  // Ссылка на журнал — только администраторам: /admin/me отвечает 403 остальным.
  const adminCheck = useRequest((signal) => admin.me(signal), [])
  const isAdmin = adminCheck.state.status === 'ok'

  useEffect(() => {
    const onPop = () => {
      const u = readUrl()
      setMsisdn(u.msisdn)
      setTab(u.tab)
      setQuery(u.msisdn ? formatPhone(u.msisdn) : '')
      setQueryError(false)
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  function open(next: string, nextTab: Tab = 'kyc') {
    setMsisdn(next)
    setTab(nextTab)
    setQuery(formatPhone(next))
    setQueryError(false)
    writeUrl(next, nextTab, true)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = normalizeMsisdn(query)
    if (!n) {
      setQueryError(true)
      return
    }
    open(n, msisdn ? tab : 'kyc')
  }

  function changeTab(v: string) {
    const t = v as Tab
    setTab(t)
    writeUrl(msisdn, t, false)
  }

  return (
    <div className={`${s.shell} ds-root`}>
      <header className={s.top}>
        <div className={s.brand}>
          <span className={`${s.brandMark} t-d6`} aria-hidden="true">
            t
          </span>
          <span className="t-l1s">Subscriber Insights</span>
        </div>
        <div className={s.topActions}>
          {isAdmin && (
            <>
              <a className="t-l2m" href="/">
                Компании
              </a>
              <a className="t-l2m" href="/audit">
                Журнал обращений
              </a>
            </>
          )}
          <span className="t-l2m">{login}</span>
          <Button
            variant="ghost"
            size="sm"
            round
            aria-label={dark ? 'Светлая тема' : 'Тёмная тема'}
            onClick={toggleTheme}
          >
            {dark ? <IconSun /> : <IconMoon />}
          </Button>
          <Button variant="secondary" size="sm" onClick={signOut}>
            Выйти
          </Button>
        </div>
      </header>

      <main className={s.main}>
        <div className={s.heading}>
          <h1 className="t-h3">Абонент</h1>
          <p className="t-b3 muted">Данные абонента Tcell по номеру телефона</p>
        </div>

        <Card className={s.searchCard}>
          <form className={s.search} onSubmit={submit} role="search" noValidate>
            <Field status={queryError ? 'error' : undefined} className={s.searchField}>
              <FieldLabel>Номер телефона</FieldLabel>
              <FieldControl>
                <FieldIcon>
                  <IconSearch />
                </FieldIcon>
                <Input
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
              <FieldHelp>
                {queryError
                  ? 'Номер не распознан. Введите 12 цифр с кодом 992 или 9 цифр без кода.'
                  : 'Формат: +992 XX XXX XX XX или 9 цифр'}
              </FieldHelp>
            </Field>
            <Button type="submit" className={s.searchButton}>
              Найти
            </Button>
          </form>
        </Card>

        {msisdn && (
          <Card className={s.resultCard}>
            <div className={s.resultHead}>
              <h2 className="t-h5s">{formatPhone(msisdn)}</h2>
            </div>
            <Tabs value={tab} onValueChange={changeTab}>
              <TabsList variant="line" aria-label="Разделы данных абонента">
                {TABS.map((t) => (
                  <TabsTrigger key={t.value} value={t.value}>
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {/* key={msisdn}: новый номер — чистое состояние вкладки (форма проверки, лимит). */}
              <TabsContent value="kyc" className={s.tabBody}>
                <KycTab key={msisdn} msisdn={msisdn} />
              </TabsContent>
              <TabsContent value="sims" className={s.tabBody}>
                <SimsTab key={msisdn} msisdn={msisdn} />
              </TabsContent>
              <TabsContent value="location" className={s.tabBody}>
                <LocationTab key={msisdn} msisdn={msisdn} />
              </TabsContent>
              <TabsContent value="contacts" className={s.tabBody}>
                <ContactsTab key={msisdn} msisdn={msisdn} onOpen={(n) => open(n, 'contacts')} />
              </TabsContent>
              <TabsContent value="identify" className={s.tabBody}>
                <IdentifyTab key={msisdn} msisdn={msisdn} />
              </TabsContent>
            </Tabs>
          </Card>
        )}
      </main>
    </div>
  )
}
