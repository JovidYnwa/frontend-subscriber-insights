import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { isNotFound } from '@/lib/errors'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { coordsText, formatDateTime, formatPhone } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { Fact } from './Fact'
import { MapLink } from './MapFrame'
import s from './tabs.module.css'

export function SimsTab({ msisdn }: { msisdn: string }) {
  const { state, reload } = useRequest((signal) => api.sims(msisdn, signal), [msisdn])

  if (state.status === 'loading') return <LoadingRows rows={4} />
  if (state.status === 'error') {
    if (isNotFound(state.error))
      return (
        <EmptyState
          title="Нет данных об устройстве"
          text="В отчётах устройств нет записи для этого номера. Раздел показывает данные только по номерам Tcell."
        />
      )
    return <ErrorState error={state.error} onRetry={reload} />
  }

  const d = state.data
  const hasCoords = d.latitude !== undefined && d.longitude !== undefined
  return (
    <div className={s.stack}>
      <dl className={s.facts}>
        <Fact label="SIM-карт в телефоне">{String(d.sim_count)}</Fact>
        <Fact label="Последний отчёт устройства">{formatDateTime(d.last_seen_at)}</Fact>
        <Fact label="Координаты при отчёте">
          {hasCoords && (
            <span className={s.coords}>
              <span className={s.nums}>{coordsText(d.latitude!, d.longitude!)}</span>
              <MapLink lat={d.latitude!} lng={d.longitude!} />
            </span>
          )}
        </Fact>
      </dl>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Слот</TableHead>
            <TableHead>Оператор</TableHead>
            <TableHead>Как передал телефон</TableHead>
            <TableHead>Номер</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.sims.map((sim) => (
            <TableRow key={sim.slot}>
              <TableCell className={s.nums}>{sim.slot}</TableCell>
              <TableCell className="t-l2m">{sim.operator}</TableCell>
              <TableCell className="muted">{sim.operator_raw}</TableCell>
              <TableCell className={s.nums}>{sim.number ? formatPhone(sim.number) : <span className="muted">не передан</span>}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
