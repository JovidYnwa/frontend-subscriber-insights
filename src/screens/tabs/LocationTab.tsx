import { useState } from 'react'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Segmented, SegmentedItem } from '@/components/ui/segmented'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { api } from '@/lib/api'
import { isNotFound } from '@/lib/errors'
import { coordsText, formatDateTime } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { MapFrame, MapLink } from './MapFrame'
import s from './tabs.module.css'

const LIMITS = ['5', '10', '20'] as const

export function LocationTab({ msisdn }: { msisdn: string }) {
  const [limit, setLimit] = useState<string>('5')
  const [selected, setSelected] = useState(0)
  const { state, reload } = useRequest((signal) => api.location(msisdn, Number(limit), signal), [msisdn, limit])

  const toolbar = (
    <div className={s.toolbar}>
      <span className="t-b3 muted">
        Последние места по координатам телефона
        {state.status === 'ok' && ` · отчёты ближе ${state.data.radius_meters} м считаются одним местом`}
      </span>
      <Segmented
        size="sm"
        value={limit}
        onValueChange={(v) => {
          setLimit(v)
          setSelected(0)
        }}
        aria-label="Сколько мест показать"
      >
        {LIMITS.map((l) => (
          <SegmentedItem key={l} value={l}>
            {l} мест
          </SegmentedItem>
        ))}
      </Segmented>
    </div>
  )

  if (state.status === 'loading')
    return (
      <div className={s.stack}>
        {toolbar}
        <LoadingRows rows={5} />
      </div>
    )

  if (state.status === 'error')
    return (
      <div className={s.stack}>
        {toolbar}
        {isNotFound(state.error) ? (
          <EmptyState
            title="Нет координат"
            text="Телефон абонента не присылал отчётов с координатами. Раздел показывает данные только по номерам Tcell."
          />
        ) : (
          <ErrorState error={state.error} onRetry={reload} />
        )}
      </div>
    )

  const places = state.data.places
  const current = places[Math.min(selected, places.length - 1)]
  const currentNo = places.indexOf(current) + 1

  return (
    <div className={s.stack}>
      {toolbar}

      <div className={s.coords}>
        <span className="t-l2m">
          Место {currentNo}
          {currentNo === 1 && ' — последнее'}
        </span>
        <span className={`${s.nums} t-b3`}>{coordsText(current.latitude, current.longitude)}</span>
        <MapLink lat={current.latitude} lng={current.longitude} />
      </div>
      <MapFrame lat={current.latitude} lng={current.longitude} label={`место ${currentNo}`} />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className={s.right}>№</TableHead>
            <TableHead>Последний отчёт</TableHead>
            <TableHead>Первый отчёт</TableHead>
            <TableHead className={s.right}>Отчётов</TableHead>
            <TableHead>Координаты</TableHead>
            <TableHead>
              <span className="sr-only">Действие</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {places.map((p, i) => {
            const shown = p === current
            return (
              <TableRow key={p.last_seen_at} aria-current={shown ? 'true' : undefined}>
                <TableCell className={`${s.nums} ${s.right}`}>{i + 1}</TableCell>
                <TableCell className={s.nums}>{formatDateTime(p.last_seen_at)}</TableCell>
                <TableCell className={s.nums}>{formatDateTime(p.first_seen_at)}</TableCell>
                <TableCell className={`${s.nums} ${s.right}`}>{p.reports}</TableCell>
                <TableCell className={`${s.nums} muted`}>{coordsText(p.latitude, p.longitude)}</TableCell>
                <TableCell className={s.right}>
                  {shown ? (
                    <span className="t-hp2 muted">На карте</span>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setSelected(i)} aria-label={`Показать место ${i + 1} на карте`}>
                      Показать
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <p className="t-hp2 muted" style={{ margin: 0 }}>
        «Первый отчёт» и «Отчётов» считаются по последней 1000 отчётов устройства. Координаты передаёт сам телефон; их
        точность неизвестна.
      </p>
    </div>
  )
}
