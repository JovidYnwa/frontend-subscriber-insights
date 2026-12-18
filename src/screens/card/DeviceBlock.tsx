import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { api } from '@/lib/api'
import { isNotFound } from '@/lib/errors'
import { formatDateTime, formatPhone } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import tabs from '../tabs/tabs.module.css'
import s from './card.module.css'

export function DeviceBlock({ msisdn }: { msisdn: string }) {
  const { state, reload } = useRequest((signal) => api.sims(msisdn, signal), [msisdn])

  if (state.status === 'loading') return <LoadingRows rows={3} />
  if (state.status === 'error')
    return isNotFound(state.error) ? (
      <EmptyState title="Нет отчётов устройства" text="Телефон с этим номером не присылал отчёт о SIM-картах." />
    ) : (
      <ErrorState error={state.error} onRetry={reload} />
    )

  const d = state.data
  return (
    <div className={tabs.stack}>
      <p className="t-b3 muted" style={{ margin: 0 }}>
        {d.sim_count} SIM в телефоне · отчёт {formatDateTime(d.last_seen_at)}
      </p>
      <ul className={s.list}>
        {d.sims.map((sim) => (
          <li key={sim.slot} className={s.listItem}>
            <span className={`${s.slot} t-l2m`} aria-label={`Слот ${sim.slot}`}>
              {sim.slot}
            </span>
            <span className={s.listText}>
              <span className="t-l2m">{sim.operator}</span>
              <span className={`t-hp2 muted ${tabs.nums}`}>{sim.number ? formatPhone(sim.number) : 'номер не передан'}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
