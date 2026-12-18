import { coordsText } from '@/lib/format'
import s from './tabs.module.css'

/** Ссылка на Google Maps в новой вкладке. */
const mapUrl = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

/** Встроенная карта Google с меткой. Координаты уходят в Google при каждом показе. */
export function MapFrame({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  return (
    <iframe
      className={s.map}
      title={`Карта: ${label}, ${coordsText(lat, lng)}`}
      src={`https://www.google.com/maps?q=${lat},${lng}&z=15&hl=ru&output=embed`}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  )
}

export function MapLink({ lat, lng }: { lat: number; lng: number }) {
  return (
    <a className={`${s.linkButton} t-l2m`} href={mapUrl(lat, lng)} target="_blank" rel="noopener noreferrer">
      Открыть на карте
      <span className="sr-only"> (в новой вкладке)</span>
    </a>
  )
}
