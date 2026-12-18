import type { ReactNode } from 'react'
import s from './tabs.module.css'

/** Пара «подпись — значение» внутри <dl className={s.facts}>. Пустое значение — прочерк с текстом для экранного диктора. */
export function Fact({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  const empty = children === '' || children === null || children === undefined
  return (
    <div className={wide ? `${s.fact} ${s.wide}` : s.fact}>
      <dt className="t-hp2 muted">{label}</dt>
      <dd className="t-b2">
        {empty ? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">не указано</span>
          </>
        ) : (
          children
        )}
      </dd>
    </div>
  )
}
