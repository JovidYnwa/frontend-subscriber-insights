import { type FormEvent, useEffect, useState } from 'react'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldControl, FieldHelp, FieldLabel, Input, Textarea } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  admin,
  ApiError,
  type ClientChanges,
  type PartnerClient,
  type PartnerClientWithSecret,
  type ScopeInfo,
} from '@/lib/api'
import { explain } from '@/lib/errors'
import { formatDate } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { AdminHeader } from '../admin/AdminHeader'
import cs from '../console.module.css'
import { apiBase, handoverText, ipText } from './handover'
import s from './clients.module.css'
import { SCOPES, scopeLabel } from './scopes'

// Компании-клиенты (банки, партнёры): админ заводит компанию, выбирает, какие проверки ей
// доступны и с каких адресов, и передаёт ей client_id и секрет. Секрет показывается один раз.

type View =
  | { kind: 'list' }
  | { kind: 'new' }
  | { kind: 'edit'; client: PartnerClient }
  | { kind: 'secret'; client: PartnerClientWithSecret; reason: 'created' | 'rotated' }

export function ClientsPage({ login }: { login: string }) {
  const access = useRequest((signal) => admin.me(signal), [])
  const clients = useRequest((signal) => admin.clients(signal), [])
  const scopes = useRequest((signal) => admin.scopes(signal), [])
  const [view, setView] = useState<View>({ kind: 'list' })

  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem('si.theme') === 'dark' ? 'dark' : 'light'
  }, [])

  useEffect(() => {
    scrollTo({ top: 0 })
  }, [view.kind])

  const descriptions = new Map(
    (scopes.state.status === 'ok' ? scopes.state.data.scopes : []).map((x: ScopeInfo) => [x.name, x.description]),
  )

  function back() {
    setView({ kind: 'list' })
    clients.reload()
  }

  let body
  if (access.state.status === 'loading') body = <LoadingRows rows={6} />
  else if (access.state.status === 'error')
    body =
      access.state.error instanceof ApiError && access.state.error.status === 403 ? (
        <EmptyState
          title="Раздел доступен только администраторам"
          text="Попросите администратора сервиса добавить ваш логин в список администраторов."
        />
      ) : (
        <ErrorState error={access.state.error} onRetry={access.reload} />
      )
  else if (view.kind === 'new')
    body = (
      <ClientForm
        descriptions={descriptions}
        onCancel={back}
        onCreated={(c) => setView({ kind: 'secret', client: c, reason: 'created' })}
      />
    )
  else if (view.kind === 'edit')
    body = (
      <ClientForm
        key={view.client.id}
        client={view.client}
        descriptions={descriptions}
        onCancel={back}
        onSaved={back}
        onRotated={(c) => setView({ kind: 'secret', client: c, reason: 'rotated' })}
      />
    )
  else if (view.kind === 'secret') body = <SecretPanel client={view.client} reason={view.reason} onDone={back} />
  else if (clients.state.status === 'loading') body = <LoadingRows rows={6} />
  else if (clients.state.status === 'error') body = <ErrorState error={clients.state.error} onRetry={clients.reload} />
  else if (clients.state.data.clients.length === 0)
    body = (
      <EmptyState
        title="Компаний пока нет"
        text="Добавьте первую: выберите, какие проверки ей доступны, и передайте ей client_id и секрет."
      />
    )
  else body = <ClientsTable clients={clients.state.data.clients} onEdit={(c) => setView({ kind: 'edit', client: c })} />

  const title =
    view.kind === 'new'
      ? 'Новая компания'
      : view.kind === 'edit'
        ? view.client.name
        : view.kind === 'secret'
          ? `Данные для входа: ${view.client.name}`
          : 'Компании-клиенты'

  return (
    <div className={`${cs.shell} ds-root`}>
      <AdminHeader login={login} current="/" />
      <main className={cs.main}>
        <div className={s.headingRow}>
          <div className={cs.heading}>
            {view.kind !== 'list' && view.kind !== 'secret' && (
              <button type="button" className={`${s.backLink} t-l2m`} onClick={back}>
                ← Все компании
              </button>
            )}
            <h1 className="t-h3">{title}</h1>
            {view.kind === 'list' && (
              <p className="t-b3 muted">Кто вызывает API со своим client_id, какие проверки ему открыты и с каких адресов</p>
            )}
          </div>
          {view.kind === 'list' && access.state.status === 'ok' && (
            <Button onClick={() => setView({ kind: 'new' })}>Добавить компанию</Button>
          )}
        </div>
        {body}
      </main>
    </div>
  )
}

// ---- Список ----

function ClientsTable({ clients, onEdit }: { clients: PartnerClient[]; onEdit: (c: PartnerClient) => void }) {
  return (
    <Card className={s.listCard}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Компания</TableHead>
            <TableHead>Доступные проверки</TableHead>
            <TableHead>Адреса</TableHead>
            <TableHead>Статус</TableHead>
            <TableHead>Секрет выдан</TableHead>
            <TableHead>
              <span className="sr-only">Действия</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                <div className={s.stack}>
                  <span className="t-l2s">{c.name}</span>
                  <span className={`${s.mono} t-hp1 muted`}>{c.client_id}</span>
                </div>
              </TableCell>
              <TableCell>
                <div className={s.badges}>
                  {c.scopes.length === 0 && <span className="muted">—</span>}
                  {c.scopes.map((name) => (
                    <Badge key={name} variant="secondary">
                      {scopeLabel(name)}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                <div className={`${s.stack} ${s.mono} t-hp1`}>
                  {c.allowed_ips.length === 0 && <span className="muted">ни одного — вход закрыт</span>}
                  {c.allowed_ips.map((ip) => (
                    <span key={ip}>{ipText(ip)}</span>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                {c.enabled ? <Badge>Работает</Badge> : <Badge variant="destructive">Отключена</Badge>}
              </TableCell>
              <TableCell className={s.nums}>{formatDate(c.secret_set_at)}</TableCell>
              <TableCell>
                <div className={s.rowActions}>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(c)}>
                    Изменить
                  </Button>
                  <a className="t-l2m" href={`/audit?actor=${encodeURIComponent(c.client_id)}`}>
                    Журнал
                  </a>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}

// ---- Создание и изменение ----

/** Адреса из поля: по одному в строке, можно через запятую или пробел. */
const splitIPs = (text: string) =>
  text
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean)

/** Грубая проверка до отправки; точную делает сервер и называет неверный адрес. */
function ipProblem(raw: string): string | null {
  const [addr, bits, extra] = raw.split('/')
  if (extra !== undefined) return `«${raw}» — не IP-адрес и не сеть`
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(addr)
  const v6 = addr.includes(':') && /^[0-9a-fA-F:.]+$/.test(addr)
  if (!(v4 && v4.slice(1).every((o) => Number(o) <= 255)) && !v6) return `«${raw}» — не IP-адрес и не сеть`
  if (bits !== undefined) {
    const n = Number(bits)
    if (!/^\d{1,3}$/.test(bits) || n > (v4 ? 32 : 128)) return `«${raw}» — неверная маска сети`
    if (n === 0) return `«${raw}» открывает доступ с любого адреса — укажите адреса компании`
  }
  return null
}

/** Ответ сервера → текст для админа. */
function serverProblem(err: unknown): { field: 'name' | 'ips' | 'form'; text: string } {
  if (err instanceof ApiError && err.status === 409)
    return { field: 'name', text: 'Компания с таким названием уже есть' }
  if (err instanceof ApiError && err.status === 400) {
    const msg = err.message.replace(/^bad request:\s*/, '').replace(/^invalid input:\s*/, '')
    const ip = /^"(.+)" is not an IP address/.exec(msg)
    if (ip) return { field: 'ips', text: `«${ip[1]}» — не IP-адрес и не сеть` }
    const any = /^"(.+)" would allow any address/.exec(msg)
    if (any) return { field: 'ips', text: `«${any[1]}» открывает доступ с любого адреса — укажите адреса компании` }
    if (msg.startsWith('name is required')) return { field: 'name', text: 'Укажите название, до 200 символов' }
    return { field: 'form', text: `Сервер не принял данные: ${msg}` }
  }
  const e = explain(err)
  return { field: 'form', text: `${e.title}. ${e.text}` }
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))

function ClientForm({
  client,
  descriptions,
  onCancel,
  onCreated,
  onSaved,
  onRotated,
}: {
  client?: PartnerClient
  descriptions: Map<string, string>
  onCancel: () => void
  onCreated?: (c: PartnerClientWithSecret) => void
  onSaved?: () => void
  onRotated?: (c: PartnerClientWithSecret) => void
}) {
  const [name, setName] = useState(client?.name ?? '')
  const [scopes, setScopes] = useState<string[]>(client?.scopes ?? [])
  const [ips, setIps] = useState((client?.allowed_ips ?? []).map(ipText).join('\n'))
  const [enabled, setEnabled] = useState(client?.enabled ?? true)
  const [errors, setErrors] = useState<{ name?: string; scopes?: string; ips?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const [rotating, setRotating] = useState(false)

  const toggleScope = (n: string) => setScopes((xs) => (xs.includes(n) ? xs.filter((x) => x !== n) : [...xs, n]))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const list = splitIPs(ips)
    const next: typeof errors = {}
    if (!name.trim()) next.name = 'Укажите название компании'
    if (scopes.length === 0) next.scopes = 'Выберите хотя бы одну проверку'
    if (list.length === 0) next.ips = 'Укажите хотя бы один адрес, с которого компания будет обращаться'
    else next.ips = list.map(ipProblem).find(Boolean) ?? undefined
    if (next.name || next.scopes || next.ips) {
      setErrors(next)
      return
    }

    setErrors({})
    setBusy(true)
    try {
      if (!client) {
        onCreated?.(await admin.createClient({ name: name.trim(), scopes, allowed_ips: list }))
        return
      }
      const changes: ClientChanges = {}
      if (name.trim() !== client.name) changes.name = name.trim()
      if (!sameSet(scopes, client.scopes)) changes.scopes = scopes
      if (!sameSet(list, client.allowed_ips.map(ipText))) changes.allowed_ips = list
      if (enabled !== client.enabled) changes.enabled = enabled
      if (Object.keys(changes).length === 0) {
        onSaved?.()
        return
      }
      if (
        changes.enabled === false &&
        !confirm(`Отключить «${client.name}»? Её токены перестанут работать сразу, новые она получить не сможет.`)
      )
        return
      await admin.updateClient(client.id, changes)
      onSaved?.()
    } catch (err) {
      const p = serverProblem(err)
      setErrors({ [p.field]: p.text })
    } finally {
      setBusy(false)
    }
  }

  async function rotate() {
    if (!client) return
    if (
      !confirm(
        `Выдать «${client.name}» новый секрет? Старый секрет и все её токены перестанут работать сразу — компании нужно будет перейти на новый.`,
      )
    )
      return
    setRotating(true)
    try {
      onRotated?.(await admin.rotateSecret(client.id))
    } catch (err) {
      setErrors({ form: serverProblem(err).text })
    } finally {
      setRotating(false)
    }
  }

  const personal = scopes.filter((n) => SCOPES.find((x) => x.name === n)?.personal)

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <Card className={s.section}>
        <h2 className="t-h5s">Компания</h2>
        <Field status={errors.name ? 'error' : undefined} className={s.nameField}>
          <FieldLabel htmlFor="client-name">Название</FieldLabel>
          <FieldControl>
            <Input
              id="client-name"
              value={name}
              maxLength={200}
              placeholder="Например, Банк Эсхата"
              autoFocus={!client}
              onChange={(e) => {
                setName(e.target.value)
                setErrors((x) => ({ ...x, name: undefined }))
              }}
            />
          </FieldControl>
          <FieldHelp>{errors.name ?? 'Так компания будет называться в списке и в журнале обращений'}</FieldHelp>
        </Field>
        {client && (
          <dl className={s.facts}>
            <dt className="muted">client_id</dt>
            <dd className={s.mono}>{client.client_id}</dd>
            <dt className="muted">Добавил</dt>
            <dd>
              {client.created_by}, {formatDate(client.created_at)}
            </dd>
            <dt className="muted">Секрет выдан</dt>
            <dd>{formatDate(client.secret_set_at)}</dd>
          </dl>
        )}
      </Card>

      <Card className={s.section}>
        <div className={s.sectionHead}>
          <h2 className="t-h5s">Что компании доступно</h2>
          <p className="t-b3 muted">Компания сможет вызывать только отмеченные проверки, остальные ответят ей 403.</p>
        </div>
        <div className={s.scopes} role="group" aria-label="Доступные проверки">
          {SCOPES.map((m) => (
            <label key={m.name} className={s.scope} data-checked={scopes.includes(m.name) || undefined}>
              <input type="checkbox" checked={scopes.includes(m.name)} onChange={() => toggleScope(m.name)} />
              <span className={s.stack}>
                <span className={s.scopeTitle}>
                  <span className="t-l2s">{m.label}</span>
                  {m.personal && <Badge variant="outline">Персональные данные</Badge>}
                </span>
                <span className="t-b3 muted">{descriptions.get(m.name) ?? m.fallback}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.scopes && <p className={`${s.error} t-b3`}>{errors.scopes}</p>}
        {personal.length > 0 && (
          <Alert>
            <AlertTitle>Компания увидит персональные данные абонентов</AlertTitle>
            <AlertDescription>
              {personal.map(scopeLabel).join(', ')}. Открывайте только по договору, где это разрешено.
            </AlertDescription>
          </Alert>
        )}
      </Card>

      <Card className={s.section}>
        <div className={s.sectionHead}>
          <h2 className="t-h5s">С каких адресов</h2>
          <p className="t-b3 muted">
            Запросы с других адресов сервер отклонит, даже с верным секретом. По одному адресу или сети в строке:
            203.0.113.7 или 203.0.113.0/24.
          </p>
        </div>
        <Field status={errors.ips ? 'error' : undefined}>
          <FieldLabel htmlFor="client-ips">IP-адреса компании</FieldLabel>
          <FieldControl multiline>
            <Textarea
              id="client-ips"
              rows={4}
              className={s.mono}
              value={ips}
              placeholder={'203.0.113.7\n198.51.100.0/24'}
              onChange={(e) => {
                setIps(e.target.value)
                setErrors((x) => ({ ...x, ips: undefined }))
              }}
            />
          </FieldControl>
          <FieldHelp>
            {errors.ips ?? 'Для проверки на своём Mac с Docker добавьте 192.168.65.1 — с него приходят запросы в контейнер.'}
          </FieldHelp>
        </Field>
      </Card>

      {client && (
        <Card className={s.section}>
          <h2 className="t-h5s">Доступ</h2>
          <label className={s.toggle}>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            <span className={s.stack}>
              <span className="t-l2s">Компания работает</span>
              <span className="t-b3 muted">
                Снимите, чтобы закрыть доступ: токены перестанут работать сразу, client_id и настройки сохранятся.
              </span>
            </span>
          </label>
          <div className={s.rotate}>
            <span className={s.stack}>
              <span className="t-l2s">Секрет</span>
              <span className="t-b3 muted">
                Компания потеряла секрет или он мог попасть к посторонним — выдайте новый. Старый перестанет работать.
              </span>
            </span>
            <Button type="button" variant="secondary" onClick={rotate} disabled={rotating || busy}>
              {rotating ? 'Выдаём…' : 'Выдать новый секрет'}
            </Button>
          </div>
        </Card>
      )}

      {errors.form && (
        <Alert variant="destructive">
          <AlertDescription>{errors.form}</AlertDescription>
        </Alert>
      )}

      <div className={s.formActions}>
        <Button type="submit" disabled={busy}>
          {busy ? 'Сохраняем…' : client ? 'Сохранить' : 'Создать и получить секрет'}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          Отмена
        </Button>
      </div>
    </form>
  )
}

// ---- Данные для передачи компании ----

function CopyButton({ text, label, variant = 'secondary' }: { text: string; label: string; variant?: 'primary' | 'secondary' }) {
  const [done, setDone] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(text)
    setDone(true)
    setTimeout(() => setDone(false), 1600)
  }
  return (
    <Button type="button" size="sm" variant={variant} onClick={copy}>
      {done ? 'Скопировано' : label}
    </Button>
  )
}

function SecretPanel({
  client,
  reason,
  onDone,
}: {
  client: PartnerClientWithSecret
  reason: 'created' | 'rotated'
  onDone: () => void
}) {
  const [saved, setSaved] = useState(false)
  const text = handoverText(client)

  useEffect(() => {
    // Секрет больше нигде не покажут: предупреждаем, если закрыть вкладку раньше, чем его сохранили.
    if (saved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [saved])

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${client.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-subscriber-insights.txt`
    a.click()
    URL.revokeObjectURL(url)
    setSaved(true)
  }

  const rows: [string, string][] = [
    ['client_id', client.client_id],
    ['client_secret', client.client_secret],
    ['Адрес для токена', `POST ${apiBase()}/oauth/token`],
  ]

  return (
    <div className={s.form}>
      <Alert variant="destructive">
        <AlertTitle>Секрет показан один раз</AlertTitle>
        <AlertDescription>
          {reason === 'rotated' ? 'Старый секрет и токены компании уже не работают. ' : ''}
          Скопируйте или скачайте данные и передайте компании защищённым каналом. Потеряете секрет — придётся выдать
          новый.
        </AlertDescription>
      </Alert>

      <Card className={s.section}>
        <h2 className="t-h5s">Данные для входа</h2>
        <dl className={s.creds}>
          {rows.map(([k, v]) => (
            <div key={k} className={s.credRow}>
              <dt className="t-l2m muted">{k}</dt>
              <dd className={`${s.mono} ${s.credValue}`}>{v}</dd>
              <CopyButton text={k === 'Адрес для токена' ? `${apiBase()}/oauth/token` : v} label="Копировать" />
            </div>
          ))}
        </dl>
        <dl className={s.facts}>
          <dt className="muted">Проверки</dt>
          <dd>{client.scopes.map(scopeLabel).join(', ')}</dd>
          <dt className="muted">Адреса</dt>
          <dd className={s.mono}>{client.allowed_ips.map(ipText).join(', ')}</dd>
        </dl>
      </Card>

      <Card className={s.section}>
        <div className={s.sectionHead}>
          <h2 className="t-h5s">Инструкция для компании</h2>
          <p className="t-b3 muted">Готовый текст: как получить токен и вызвать каждую разрешённую проверку.</p>
        </div>
        <pre className={s.handover}>{text}</pre>
        <div className={s.formActions}>
          <span onClickCapture={() => setSaved(true)}>
            <CopyButton text={text} label="Скопировать инструкцию" variant="primary" />
          </span>
          <Button type="button" size="sm" variant="secondary" onClick={download}>
            Скачать .txt
          </Button>
        </div>
      </Card>

      <div className={s.formActions}>
        <Button
          type="button"
          onClick={() => {
            if (saved || confirm('Секрет больше не покажут. Вы его сохранили?')) onDone()
          }}
        >
          Готово
        </Button>
      </div>
    </div>
  )
}
