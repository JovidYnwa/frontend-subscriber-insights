// Клиент API subscriber-insights. Токены лежат в localStorage: вход общий для всех вкладок консоли
// и живёт до «Выйти» или до истечения refresh-токена; вход и выход в одной вкладке видят остальные.
// На 401 по защищённому запросу один раз обновляем токен и повторяем запрос; не вышло — выходим.

const BASE = '/api/v1'
const STORAGE_KEY = 'si.session'

export type Session = { accessToken: string; refreshToken: string; login: string }

type TokenResponse = { access_token: string; refresh_token: string; token_type: string }

/** Ошибка ответа API. status 0 — сервер не ответил (сеть, прокси, API не запущен). */
export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let session: Session | null = readSession()
const listeners = new Set<(s: Session | null) => void>()

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

function setSession(next: Session | null) {
  session = next
  if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  else localStorage.removeItem(STORAGE_KEY)
  listeners.forEach((fn) => fn(next))
}

// Другая вкладка вошла, вышла или обновила токен — берём её сессию.
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return
  session = readSession()
  listeners.forEach((fn) => fn(session))
})

export const getSession = () => session

export function onSessionChange(fn: (s: Session | null) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export const signOut = () => setSession(null)

async function send(path: string, init: RequestInit, token?: string): Promise<Response> {
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  try {
    return await fetch(BASE + path, { ...init, headers })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'network')
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T
  let message = res.statusText
  try {
    const body = (await res.json()) as { error?: string }
    if (body.error) message = body.error
  } catch {
    // тело не JSON — оставляем statusText
  }
  throw new ApiError(res.status, message)
}

export async function signIn(login: string, password: string): Promise<void> {
  const res = await send('/auth/signin', { method: 'POST', body: JSON.stringify({ login, password }) })
  const t = await parse<TokenResponse>(res)
  setSession({ accessToken: t.access_token, refreshToken: t.refresh_token, login })
}

// Несколько вкладок консоли могут получить 401 одновременно — обновляем токен одним запросом.
let refreshing: Promise<boolean> | null = null

function refresh(): Promise<boolean> {
  const current = session
  if (!current) return Promise.resolve(false)
  refreshing ??= (async () => {
    try {
      const res = await send('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: current.refreshToken }),
      })
      const t = await parse<TokenResponse>(res)
      setSession({ ...current, accessToken: t.access_token, refreshToken: t.refresh_token })
      return true
    } catch (err) {
      // 503 от сервиса авторизации — не повод выкидывать пользователя; 401 — повод.
      if (err instanceof ApiError && err.status === 401) return false
      throw err
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

async function authed<T>(path: string, init: RequestInit = {}): Promise<T> {
  const first = session
  if (!first) throw new ApiError(401, 'unauthorized')
  let res = await send(path, init, first.accessToken)
  if (res.status === 401) {
    const ok = await refresh()
    if (!ok || !session) {
      setSession(null)
      throw new ApiError(401, 'unauthorized')
    }
    res = await send(path, init, session.accessToken)
    if (res.status === 401) setSession(null)
  }
  return parse<T>(res)
}

// ---- Ответы API (internal/dto/subscriber в бэкенде) ----

export type KYC = {
  msisdn: string
  lang_id: number
  first_name: string
  last_name: string
  middle_name: string
  address: string
  birth_date: string
  passport: string
  gender: string
}

export type SIMs = {
  msisdn: string
  sim_count: number
  last_seen_at: string
  latitude?: number
  longitude?: number
  sims: { slot: number; operator: string; operator_raw: string; number?: string }[]
}

export type Contacts = {
  msisdn: string
  period: { type: string; from: string; to: string }
  total: number
  contacts: {
    rank: number
    msisdn?: string
    score: number
    calls: number
    calls_out: number
    calls_in: number
    duration_seconds: number
    active_days: number
    score_details: { count: number; reciprocity: number; regularity: number }
  }[]
}

export type Places = {
  msisdn: string
  source: string
  radius_meters: number
  places: { latitude: number; longitude: number; last_seen_at: string; first_seen_at: string; reports: number }[]
}

export type IdentifyInput = { first_name: string; last_name: string; middle_name?: string }
export type IdentifyResult = { msisdn: string; match: boolean }

// ---- Администрирование (internal/dto/admin в бэкенде) ----

export type ActorKind = 'client' | 'staff' | 'admin'

export type AuditEntry = {
  id: number
  at: string
  actor_kind: ActorKind
  /** client_id компании или LDAP-логин сотрудника */
  actor: string
  action: string
  msisdn?: string
  status: number
  result?: string
  ip?: string
  trace_id?: string
  details?: Record<string, unknown>
}

export type AuditPage = { entries: AuditEntry[]; next_before_id: number }

/** Фильтры GET /admin/audit. from/to — дата YYYY-MM-DD, to не включается. */
export type AuditQuery = {
  actor?: string
  action?: string
  msisdn?: string
  from?: string
  to?: string
  before_id?: number
  limit?: number
}

/** Компания-клиент (банк, партнёр): кто вызывает API со своим client_id и секретом. */
export type PartnerClient = {
  id: number
  client_id: string
  name: string
  /** Какие проверки разрешены: kyc, identify, verify_passport, sims, location, contacts, credit */
  scopes: string[]
  /** Адреса, с которых компании можно обращаться: CIDR, один адрес — /32 или /128 */
  allowed_ips: string[]
  enabled: boolean
  created_by: string
  created_at: string
  updated_at: string
  secret_set_at: string
}

/** Ответ на создание и смену секрета: секрет показывается один раз и нигде не хранится. */
export type PartnerClientWithSecret = PartnerClient & { client_secret: string }

export type ScopeInfo = { name: string; description: string }

export type ClientInput = { name: string; scopes: string[]; allowed_ips: string[] }
export type ClientChanges = Partial<ClientInput> & { enabled?: boolean }

function query(params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v))
  return q.size ? `?${q}` : ''
}

export const admin = {
  /** 200 — администратор, 403 — нет. */
  me: (signal?: AbortSignal) => authed<{ login: string }>('/admin/me', { signal }),
  clients: (signal?: AbortSignal) => authed<{ clients: PartnerClient[] }>('/admin/clients', { signal }),
  audit: (q: AuditQuery, signal?: AbortSignal) => authed<AuditPage>(`/admin/audit${query(q)}`, { signal }),
  scopes: (signal?: AbortSignal) => authed<{ scopes: ScopeInfo[] }>('/admin/scopes', { signal }),
  /** 409 — компания с таким названием уже есть; 400 — текст ошибки в message. */
  createClient: (input: ClientInput) =>
    authed<PartnerClientWithSecret>('/admin/clients', { method: 'POST', body: JSON.stringify(input) }),
  /** Меняет только переданные поля. enabled: false — токены компании перестают работать сразу. */
  updateClient: (id: number, changes: ClientChanges) =>
    authed<PartnerClient>(`/admin/clients/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
  /** Новый секрет; старый и все токены компании перестают работать сразу. */
  rotateSecret: (id: number) => authed<PartnerClientWithSecret>(`/admin/clients/${id}/secret`, { method: 'POST' }),
}

const sub = (msisdn: string) => `/subscribers/${encodeURIComponent(msisdn)}`

export const api = {
  kyc: (msisdn: string, signal?: AbortSignal) => authed<KYC>(`${sub(msisdn)}/kyc`, { signal }),
  sims: (msisdn: string, signal?: AbortSignal) => authed<SIMs>(`${sub(msisdn)}/sims`, { signal }),
  contacts: (msisdn: string, limit: number, signal?: AbortSignal) =>
    authed<Contacts>(`${sub(msisdn)}/contacts?limit=${limit}`, { signal }),
  location: (msisdn: string, limit: number, signal?: AbortSignal) =>
    authed<Places>(`${sub(msisdn)}/location?limit=${limit}`, { signal }),
  identify: (msisdn: string, input: IdentifyInput) =>
    authed<IdentifyResult>(`${sub(msisdn)}/identify`, { method: 'POST', body: JSON.stringify(input) }),
}
