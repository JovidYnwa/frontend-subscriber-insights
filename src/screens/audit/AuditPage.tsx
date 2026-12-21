import { type FormEvent, useEffect, useState } from 'react'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldClear, FieldControl, FieldHelp, FieldLabel, Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { admin, ApiError, type AuditEntry, type AuditQuery, type PartnerClient } from '@/lib/api'
import { formatDateTime, formatPhone, normalizeMsisdn } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { AdminHeader } from '../admin/AdminHeader'
import cs from '../console.module.css'
import s from './audit.module.css'

// Журнал обращений: какая компания (или сотрудник) какую проверку вызвала, по какому номеру и когда.
// Только для администраторов сервиса; фильтры живут в адресе (/audit?actor=…&from=…), ссылкой можно поделиться.

/** Названия действий из бэкенда: проверки (scope) и служебные события. */
const ACTIONS: { value: string; label: string }[] = [
  { value: 'kyc', label: 'KYC' },
  { value: 'identify', label: 'Проверка владельца' },
  { value: 'verify_passport', label: 'Проверка паспорта' },
  { value: 'sims', label: 'SIM-карты' },
  { value: 'location', label: 'Местоположение' },
  { value: 'contacts', label: 'Круг общения' },
  { value: 'credit', label: 'Кредит' },
  { value: 'oauth.token', label: 'Получение токена' },
  { value: 'auth', label: 'Вход по токену' },
  { value: 'client.create', label: 'Компания добавлена' },
  { value: 'client.update', label: 'Компания изменена' },
  { value: 'client.rotate_secret', label: 'Новый секрет компании' },
  { value: 'admin.add', label: 'Админ добавлен' },
  { value: 'admin.remove', label: 'Админ удалён' },
]
const actionLabel = (a: string) => ACTIONS.find((x) => x.value === a)?.label ?? a

const PAGE = 50

type Filters = { actor: string; action: string; msisdn: string; from: string; to: string }
const EMPTY: Filters = { actor: '', action: '', msisdn: '', from: '', to: '' }

function readUrl(): Filters {
  const q = new URLSearchParams(location.search)
  return {
    actor: q.get('actor') ?? '',
    action: q.get('action') ?? '',
    msisdn: normalizeMsisdn(q.get('msisdn') ?? '') ?? '',
    from: q.get('from') ?? '',
    to: q.get('to') ?? '',
  }
}

function writeUrl(f: Filters) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v)
  history.pushState(null, '', q.size ? `/audit?${q}` : '/audit')
}

/** «по 20.12» включительно, а API ждёт границу, не входящую в период: прибавляем день. */
function nextDay(date: string) {
  const d = new Date(`${date}T00:00:00`)
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function toQuery(f: Filters): AuditQuery {
  return {
    actor: f.actor || undefined,
    action: f.action || undefined,
    msisdn: f.msisdn || undefined,
    from: f.from || undefined,
    to: f.to ? nextDay(f.to) : undefined,
    limit: PAGE,
  }
}

export function AuditPage({ login }: { login: string }) {
  const [filters, setFilters] = useState<Filters>(readUrl)
  const access = useRequest((signal) => admin.me(signal), [])
  const clients = useRequest((signal) => admin.clients(signal), [])

  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem('si.theme') === 'dark' ? 'dark' : 'light'
    const onPop = () => setFilters(readUrl())
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  function apply(next: Filters) {
    setFilters(next)
    writeUrl(next)
  }

  const clientList = clients.state.status === 'ok' ? clients.state.data.clients : []

  let body
  if (access.state.status === 'loading') body = <LoadingRows rows={6} />
  else if (access.state.status === 'error')
    body =
      access.state.error instanceof ApiError && access.state.error.status === 403 ? (
        <EmptyState
          title="Журнал доступен только администраторам"
          text="Попросите администратора сервиса добавить ваш логин в список администраторов."
        />
      ) : (
        <ErrorState error={access.state.error} onRetry={access.reload} />
      )
  else
    body = (
      <>
        {/* key: новые фильтры — форма и список заново, список с первой страницы.
            Ключи у соседей разные, иначе React путает их и оставляет старую форму. */}
        <FilterBar key={`f:${JSON.stringify(filters)}`} initial={filters} clients={clientList} onApply={apply} />
        <AuditList key={`l:${JSON.stringify(filters)}`} filters={filters} clients={clientList} />
      </>
    )

  return (
    <div className={`${cs.shell} ds-root`}>
      <AdminHeader login={login} current="/audit" />

      <main className={cs.main}>
        <div className={cs.heading}>
          <h1 className="t-h3">Журнал обращений</h1>
          <p className="t-b3 muted">Какая компания или сотрудник вызывали проверки, по какому номеру и когда</p>
        </div>
        {body}
      </main>
    </div>
  )
}

function FilterBar({
  initial,
  clients,
  onApply,
}: {
  initial: Filters
  clients: PartnerClient[]
  onApply: (f: Filters) => void
}) {
  const [f, setF] = useState(initial)
  const [phone, setPhone] = useState(initial.msisdn ? formatPhone(initial.msisdn) : '')
  const [phoneError, setPhoneError] = useState(false)
  const set = (patch: Partial<Filters>) => setF((x) => ({ ...x, ...patch }))

  function submit(e: FormEvent) {
    e.preventDefault()
    let msisdn = ''
    if (phone.trim()) {
      const n = normalizeMsisdn(phone)
      if (!n) {
        setPhoneError(true)
        return
      }
      msisdn = n
    }
    onApply({ ...f, msisdn })
  }

  const dirty = Object.values(initial).some(Boolean)

  return (
    <Card className={s.filters}>
      <form className={s.filterForm} onSubmit={submit} noValidate>
        <Field>
          <FieldLabel htmlFor="audit-actor">Кто</FieldLabel>
          <select
            id="audit-actor"
            className={`tc-select-trigger ${s.select}`}
            value={f.actor}
            onChange={(e) => set({ actor: e.target.value })}
          >
            <option value="">Все</option>
            {clients.length > 0 && (
              <optgroup label="Компании">
                {clients.map((c) => (
                  <option key={c.client_id} value={c.client_id}>
                    {c.name}
                    {c.enabled ? '' : ' (отключена)'}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </Field>

        <Field>
          <FieldLabel htmlFor="audit-action">Действие</FieldLabel>
          <select
            id="audit-action"
            className={`tc-select-trigger ${s.select}`}
            value={f.action}
            onChange={(e) => set({ action: e.target.value })}
          >
            <option value="">Все</option>
            {ACTIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </Field>

        <Field status={phoneError ? 'error' : undefined}>
          <FieldLabel>Номер абонента</FieldLabel>
          <FieldControl>
            <Input
              inputMode="tel"
              placeholder="+992 93 123 45 67"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                setPhoneError(false)
              }}
            />
            <FieldClear visible={phone.length > 0} onClear={() => setPhone('')} />
          </FieldControl>
          {phoneError && <FieldHelp>12 цифр с кодом 992 или 9 цифр без кода</FieldHelp>}
        </Field>

        <Field>
          <FieldLabel>С</FieldLabel>
          <FieldControl>
            <Input type="date" value={f.from} max={f.to || undefined} onChange={(e) => set({ from: e.target.value })} />
          </FieldControl>
        </Field>

        <Field>
          <FieldLabel>По</FieldLabel>
          <FieldControl>
            <Input type="date" value={f.to} min={f.from || undefined} onChange={(e) => set({ to: e.target.value })} />
          </FieldControl>
        </Field>

        <div className={s.filterActions}>
          <Button type="submit">Показать</Button>
          {dirty && (
            <Button type="button" variant="ghost" onClick={() => onApply(EMPTY)}>
              Сбросить
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}

function AuditList({ filters, clients }: { filters: Filters; clients: PartnerClient[] }) {
  const { state, reload } = useRequest((signal) => admin.audit(toQuery(filters), signal), [filters])
  // Следующие (более старые) страницы дописываются к первой.
  const [more, setMore] = useState<AuditEntry[]>([])
  const [next, setNext] = useState<number | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<unknown>(null)

  if (state.status === 'loading') return <LoadingRows rows={8} />
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={reload} />

  const entries = [...state.data.entries, ...more]
  const cursor = next ?? state.data.next_before_id

  async function loadMore() {
    setLoadingMore(true)
    setMoreError(null)
    try {
      const page = await admin.audit({ ...toQuery(filters), before_id: cursor })
      setMore((m) => [...m, ...page.entries])
      setNext(page.next_before_id)
    } catch (err) {
      setMoreError(err)
    } finally {
      setLoadingMore(false)
    }
  }

  if (entries.length === 0)
    return <EmptyState title="Обращений нет" text="За выбранный период и с этими фильтрами в журнале ничего нет." />

  const names = new Map(clients.map((c) => [c.client_id, c.name]))

  return (
    <Card className={s.listCard}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Время</TableHead>
            <TableHead>Кто</TableHead>
            <TableHead>Действие</TableHead>
            <TableHead>Номер</TableHead>
            <TableHead>Результат</TableHead>
            <TableHead>IP</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((e) => (
            <TableRow key={e.id}>
              <TableCell className={s.nums}>{formatDateTime(e.at)}</TableCell>
              <TableCell>
                <Actor entry={e} name={names.get(e.actor)} />
              </TableCell>
              <TableCell>{actionLabel(e.action)}</TableCell>
              <TableCell className={s.nums}>{e.msisdn ? formatPhone(e.msisdn) : <span className="muted">—</span>}</TableCell>
              <TableCell>
                <Outcome status={e.status} result={e.result} />
              </TableCell>
              <TableCell className={`${s.nums} muted`}>{e.ip ?? '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className={s.more}>
        {moreError !== null && <ErrorState error={moreError} onRetry={loadMore} />}
        {cursor > 0 ? (
          <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Загрузка…' : 'Показать ещё'}
          </Button>
        ) : (
          <span className="t-b3 muted">Показаны все записи: {entries.length}</span>
        )}
      </div>
    </Card>
  )
}

const KIND: Record<string, string> = { client: 'компания', staff: 'сотрудник', admin: 'администратор' }

function Actor({ entry, name }: { entry: AuditEntry; name?: string }) {
  if (entry.actor_kind === 'client')
    return (
      <div className={s.actor}>
        <span className="t-l2m">{name ?? entry.actor}</span>
        <span className={`t-b4 muted ${s.nums}`}>{name ? entry.actor : KIND.client}</span>
      </div>
    )
  return (
    <div className={s.actor}>
      <span className="t-l2m">{entry.actor}</span>
      <span className="t-b4 muted">{KIND[entry.actor_kind] ?? entry.actor_kind}</span>
    </div>
  )
}

/**
 * Итог обращения. Для проверок да/нет (паспорт, ФИО) показываем ответ проверки: запрос прошёл (200),
 * но номер может и не совпасть — это не «успех». Остальное — по HTTP-статусу.
 */
function Outcome({ status, result }: { status: number; result?: string }) {
  const title = result ? `${status} · ${result}` : String(status)
  if (status >= 200 && status < 300 && result === 'match')
    return (
      <Badge variant="default" title={title}>
        Совпало
      </Badge>
    )
  if (status >= 200 && status < 300 && result === 'no_match')
    return (
      <Badge variant="outline" title={title}>
        Не совпало
      </Badge>
    )
  if (status >= 200 && status < 300)
    return (
      <Badge variant="secondary" title={title}>
        Успешно
      </Badge>
    )
  if (status === 401 || status === 403)
    return (
      <Badge variant="destructive" title={title}>
        Отказано
      </Badge>
    )
  if (status === 404)
    return (
      <Badge variant="outline" title={title}>
        Не найдено
      </Badge>
    )
  return (
    <Badge variant="destructive" title={title}>
      Ошибка {status}
    </Badge>
  )
}
