import { useState } from 'react'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { isNotFound } from '@/lib/errors'
import { Segmented, SegmentedItem } from '@/components/ui/segmented'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { formatDate, formatDuration, formatNumber, formatPhone } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import s from './tabs.module.css'

const LIMITS = ['10', '20', '50'] as const

export function ContactsTab({ msisdn, onOpen }: { msisdn: string; onOpen: (msisdn: string) => void }) {
  const [limit, setLimit] = useState<string>('10')
  const { state, reload } = useRequest((signal) => api.contacts(msisdn, Number(limit), signal), [msisdn, limit])

  const toolbar = (
    <div className={s.toolbar}>
      <span className="t-b3 muted">
        {state.status === 'ok'
          ? `Декада ${formatDate(state.data.period.from)} – ${formatDate(state.data.period.to)} · контактов Tcell за период: ${state.data.total}`
          : 'Последняя завершённая декада'}
      </span>
      <Segmented size="sm" value={limit} onValueChange={setLimit} aria-label="Сколько контактов показать">
        {LIMITS.map((l) => (
          <SegmentedItem key={l} value={l}>
            Топ {l}
          </SegmentedItem>
        ))}
      </Segmented>
    </div>
  )

  let body
  if (state.status === 'loading') body = <LoadingRows rows={5} />
  else if (state.status === 'error')
    body = isNotFound(state.error) ? (
      <EmptyState
        title="Абонент не найден за этот период"
        text="На последний день декады номер не числился за абонентом Tcell, поэтому круг общения не строится."
      />
    ) : (
      <ErrorState error={state.error} onRetry={reload} />
    )
  else if (state.data.contacts.length === 0)
    body = <EmptyState title="Звонков нет" text="За декаду абонент не звонил абонентам Tcell и не получал от них звонков." />
  else
    body = (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className={s.right}>№</TableHead>
            <TableHead>Номер</TableHead>
            <TableHead className={s.right}>Оценка</TableHead>
            <TableHead className={s.right}>Звонки: всего / исх. / вх.</TableHead>
            <TableHead className={s.right}>Длительность</TableHead>
            <TableHead className={s.right}>Дней со звонками</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {state.data.contacts.map((c) => (
            <TableRow key={c.rank}>
              <TableCell className={`${s.nums} ${s.right}`}>{c.rank}</TableCell>
              <TableCell className={s.nums}>
                {c.msisdn ? (
                  <button
                    type="button"
                    className={s.linkButton}
                    onClick={() => onOpen(c.msisdn!)}
                    aria-label={`Открыть абонента ${formatPhone(c.msisdn)}`}
                  >
                    {formatPhone(c.msisdn)}
                  </button>
                ) : (
                  <span className="muted">номер неизвестен</span>
                )}
              </TableCell>
              <TableCell className={`${s.nums} ${s.right}`}>
                <span className="t-l2m">{formatNumber(c.score, 2)}</span>
                <br />
                <span
                  className="t-hp2 muted"
                  title="Объём звонков · взаимность · регулярность"
                >
                  {formatNumber(c.score_details.count, 2)} · {formatNumber(c.score_details.reciprocity, 1)} ·{' '}
                  {formatNumber(c.score_details.regularity, 2)}
                </span>
              </TableCell>
              <TableCell className={`${s.nums} ${s.right}`}>
                {c.calls} / {c.calls_out} / {c.calls_in}
              </TableCell>
              <TableCell className={`${s.nums} ${s.right}`}>{formatDuration(c.duration_seconds)}</TableCell>
              <TableCell className={`${s.nums} ${s.right}`}>{c.active_days}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )

  return (
    <div className={s.stack}>
      {toolbar}
      {body}
      {state.status === 'ok' && state.data.contacts.length > 0 && (
        <p className="t-hp2 muted" style={{ margin: 0 }}>
          Оценка от 0 до 1: 50% — объём звонков относительно самого частого контакта, 30% — звонили ли обе стороны, 20% —
          доля дней декады со звонками. Нажмите на номер, чтобы открыть этого абонента.
        </p>
      )}
    </div>
  )
}
