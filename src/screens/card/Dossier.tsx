import { type ReactNode, useState } from 'react'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { api, type KYC } from '@/lib/api'
import { isNotFound } from '@/lib/errors'
import { formatDate, formatDateTime, formatPhone } from '@/lib/format'
import { type RequestState, useRequest } from '@/lib/useRequest'
import { Fact } from '../tabs/Fact'
import tabs from '../tabs/tabs.module.css'
import { ContactsBlock } from './ContactsBlock'
import { DeviceBlock } from './DeviceBlock'
import { PlacesBlock } from './PlacesBlock'
import s from './card.module.css'

/** Возраст по дате рождения YYYY-MM-DD; null, если дата в другом формате. */
function ageOf(birth: string, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(birth)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  let age = now.getFullYear() - y
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) age--
  return age >= 0 && age < 130 ? age : null
}

const years = (n: number) => {
  const d10 = n % 10
  const d100 = n % 100
  if (d10 === 1 && d100 !== 11) return `${n} год`
  if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return `${n} года`
  return `${n} лет`
}

const initials = (k: KYC) => `${k.last_name.trim()[0] ?? ''}${k.first_name.trim()[0] ?? ''}`.toUpperCase() || '?'

export function Section({ title, note, children, className }: { title: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>
          <h2 className={`t-h5s ${s.sectionTitle}`}>{title}</h2>
        </CardTitle>
        {note && <CardDescription>{note}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export function Dossier({ msisdn, onOpen }: { msisdn: string; onOpen: (msisdn: string) => void }) {
  const kyc = useRequest((signal) => api.kyc(msisdn, signal), [msisdn])
  const [generatedAt] = useState(() => formatDateTime(new Date().toISOString()))

  return (
    <article className={s.dossier} aria-label={`Карточка абонента ${formatPhone(msisdn)}`}>
      <Hero msisdn={msisdn} kyc={kyc.state} generatedAt={generatedAt} />

      <div className={s.grid}>
        <div className={s.colNarrow}>
          <Section title="Личные данные" note="Из договора в биллинге">
            <Personal state={kyc.state} onRetry={kyc.reload} />
          </Section>
          <Section title="Устройство" note="Последний отчёт телефона о SIM-картах">
            <DeviceBlock msisdn={msisdn} />
          </Section>
        </div>
        <div className={s.colWide}>
          <Section title="Где бывает" note="Последние места по координатам телефона, отчёты ближе 200 м — одно место">
            <PlacesBlock msisdn={msisdn} />
          </Section>
        </div>
      </div>

      <Section title="Круг общения" note="Абоненты Tcell, с которыми больше всего звонков за последнюю завершённую декаду">
        <ContactsBlock msisdn={msisdn} onOpen={onOpen} />
      </Section>
    </article>
  )
}

function Hero({ msisdn, kyc, generatedAt }: { msisdn: string; kyc: RequestState<KYC>; generatedAt: string }) {
  const k = kyc.status === 'ok' ? kyc.data : null
  const fullName = k ? [k.last_name, k.first_name, k.middle_name].filter((p) => p.trim()).join(' ') : ''
  const age = k?.birth_date ? ageOf(k.birth_date) : null

  return (
    <Card className={s.hero}>
      <div className={s.heroBody}>
        <Avatar size="xl" className={s.avatar}>
          <AvatarFallback className="t-d5">{k ? initials(k) : ''}</AvatarFallback>
        </Avatar>

        <div className={s.heroText}>
          <span className="t-hp2 muted">Абонент</span>
          {kyc.status === 'loading' ? (
            <Skeleton className={s.nameSkeleton} />
          ) : (
            <h1 className={`t-d4 ${s.name}`}>{fullName || formatPhone(msisdn)}</h1>
          )}
          <div className={s.heroMeta}>
            <span className={`t-l1m ${tabs.nums}`}>{formatPhone(msisdn)}</span>
            {k?.birth_date && (
              <span className="t-b2">
                {formatDate(k.birth_date)}
                {age !== null && <span className="muted"> · {years(age)}</span>}
              </span>
            )}
            {k?.gender && (
              <span className="t-b2">
                <span className="muted">Пол:</span> {k.gender}
              </span>
            )}
          </div>
        </div>

        <dl className={s.stamp}>
          <dt className="t-hp2 muted">Сформировано</dt>
          <dd className={`t-l2m ${tabs.nums}`}>{generatedAt}</dd>
        </dl>
      </div>
    </Card>
  )
}

function Personal({ state, onRetry }: { state: RequestState<KYC>; onRetry: () => void }) {
  if (state.status === 'loading') return <LoadingRows rows={3} />
  if (state.status === 'error')
    return isNotFound(state.error) ? (
      <EmptyState title="Договор не найден" text="В биллинге нет договора с этим номером." />
    ) : (
      <ErrorState error={state.error} onRetry={onRetry} />
    )

  const k = state.data
  return (
    <dl className={`${tabs.facts} ${s.factsTwo}`}>
      <Fact label="Паспорт">{k.passport}</Fact>
      <Fact label="Язык обслуживания (код)">{String(k.lang_id)}</Fact>
      <Fact label="Адрес" wide>
        {k.address}
      </Fact>
    </dl>
  )
}
