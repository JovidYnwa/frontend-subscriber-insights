import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { isNotFound } from '@/lib/errors'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { Fact } from './Fact'
import s from './tabs.module.css'

// Показываем всё, что отдаёт /kyc, любому вошедшему по LDAP — решение владельца продукта (см. README).
export function KycTab({ msisdn }: { msisdn: string }) {
  const { state, reload } = useRequest((signal) => api.kyc(msisdn, signal), [msisdn])

  if (state.status === 'loading') return <LoadingRows rows={3} />
  if (state.status === 'error') {
    if (isNotFound(state.error))
      return <EmptyState title="Абонент не найден" text="В биллинге нет договора с этим номером." />
    return <ErrorState error={state.error} onRetry={reload} />
  }

  const k = state.data
  return (
    <dl className={s.facts}>
      <Fact label="Фамилия">{k.last_name}</Fact>
      <Fact label="Имя">{k.first_name}</Fact>
      <Fact label="Отчество">{k.middle_name}</Fact>
      <Fact label="Дата рождения">{k.birth_date && formatDate(k.birth_date)}</Fact>
      <Fact label="Пол">{k.gender}</Fact>
      <Fact label="Паспорт">{k.passport}</Fact>
      <Fact label="Язык обслуживания (код)">{String(k.lang_id)}</Fact>
      <Fact label="Адрес" wide>
        {k.address}
      </Fact>
    </dl>
  )
}
