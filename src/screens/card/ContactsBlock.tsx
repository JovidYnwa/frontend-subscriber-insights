import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { isNotFound } from '@/lib/errors'
import { formatDate, formatDuration, formatNumber, formatPhone } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import tabs from '../tabs/tabs.module.css'

export function ContactsBlock({ msisdn, onOpen }: { msisdn: string; onOpen: (msisdn: string) => void }) {
  const { state, reload } = useRequest((signal) => api.contacts(msisdn, 10, signal), [msisdn])

  if (state.status === 'loading') return <LoadingRows rows={5} />
  if (state.status === 'error')
    return isNotFound(state.error) ? (
      <EmptyState
        title="Нет данных за период"
        text="На последний день декады номер не числился за абонентом Tcell, поэтому круг общения не строится."
      />
    ) : (
      <ErrorState error={state.error} onRetry={reload} />
    )

  const { period, total, contacts } = state.data
  if (contacts.length === 0)
    return <EmptyState title="Звонков нет" text="За декаду абонент не звонил абонентам Tcell и не получал от них звонков." />

  return (
    <div className={tabs.stack}>
      <p className="t-b3 muted" style={{ margin: 0 }}>
        Декада {formatDate(period.from)} – {formatDate(period.to)} · топ {contacts.length} из {total}. Нажмите на номер,
        чтобы открыть его карточку.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className={tabs.right}>№</TableHead>
            <TableHead>Номер</TableHead>
            <TableHead className={tabs.right}>Оценка</TableHead>
            <TableHead className={tabs.right}>Звонки: исх. / вх.</TableHead>
            <TableHead className={tabs.right}>Длительность</TableHead>
            <TableHead className={tabs.right}>Дней со звонками</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((c) => (
            <TableRow key={c.rank}>
              <TableCell className={`${tabs.nums} ${tabs.right}`}>{c.rank}</TableCell>
              <TableCell className={tabs.nums}>
                {c.msisdn ? (
                  <button
                    type="button"
                    className={tabs.linkButton}
                    onClick={() => onOpen(c.msisdn!)}
                    aria-label={`Открыть карточку ${formatPhone(c.msisdn)}`}
                  >
                    {formatPhone(c.msisdn)}
                  </button>
                ) : (
                  <span className="muted">номер неизвестен</span>
                )}
              </TableCell>
              <TableCell className={`${tabs.nums} ${tabs.right}`}>{formatNumber(c.score, 2)}</TableCell>
              <TableCell className={`${tabs.nums} ${tabs.right}`}>
                {c.calls_out} / {c.calls_in}
              </TableCell>
              <TableCell className={`${tabs.nums} ${tabs.right}`}>{formatDuration(c.duration_seconds)}</TableCell>
              <TableCell className={`${tabs.nums} ${tabs.right}`}>{c.active_days}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
