import { useState } from 'react'
import { EmptyState, ErrorState, LoadingRows } from '@/components/states'
import { api } from '@/lib/api'
import { isNotFound } from '@/lib/errors'
import { coordsText, formatDateTime } from '@/lib/format'
import { useRequest } from '@/lib/useRequest'
import { MapFrame, MapLink } from '../tabs/MapFrame'
import tabs from '../tabs/tabs.module.css'
import s from './card.module.css'

export function PlacesBlock({ msisdn }: { msisdn: string }) {
  const { state, reload } = useRequest((signal) => api.location(msisdn, 5, signal), [msisdn])
  const [selected, setSelected] = useState(0)

  if (state.status === 'loading') return <LoadingRows rows={5} />
  if (state.status === 'error')
    return isNotFound(state.error) ? (
      <EmptyState title="Нет координат" text="Телефон с этим номером не присылал отчётов с координатами." />
    ) : (
      <ErrorState error={state.error} onRetry={reload} />
    )

  const places = state.data.places
  const i = Math.min(selected, places.length - 1)
  const current = places[i]

  return (
    <div className={tabs.stack}>
      <MapFrame lat={current.latitude} lng={current.longitude} label={`место ${i + 1}`} />
      <div className={tabs.coords}>
        <span className="t-l2m">Место {i + 1}{i === 0 && ' — последнее'}</span>
        <span className={`${tabs.nums} t-b3 muted`}>{coordsText(current.latitude, current.longitude)}</span>
        <MapLink lat={current.latitude} lng={current.longitude} />
      </div>

      <ol className={s.places} aria-label="Места, сначала последнее">
        {places.map((p, n) => (
          <li key={p.last_seen_at}>
            <button
              type="button"
              className={s.place}
              aria-pressed={n === i}
              onClick={() => setSelected(n)}
            >
              <span className={`${s.slot} t-l2m`}>{n + 1}</span>
              <span className={s.listText}>
                <span className={`t-l2m ${tabs.nums}`}>{formatDateTime(p.last_seen_at)}</span>
                <span className="t-hp2 muted">
                  {p.reports} {reportsWord(p.reports)} · с {formatDateTime(p.first_seen_at)}
                </span>
              </span>
              {n === i && <span className="t-hp2 muted">на карте</span>}
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

function reportsWord(n: number) {
  const d10 = n % 10
  const d100 = n % 100
  if (d10 === 1 && d100 !== 11) return 'отчёт'
  if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return 'отчёта'
  return 'отчётов'
}
