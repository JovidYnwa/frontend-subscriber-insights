import { useEffect, useState } from 'react'

export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T }
  | { status: 'error'; error: unknown }

type Settled<T> = { key: string; state: RequestState<T> }

/**
 * Загружает данные при смене deps и отменяет устаревший запрос. reload() — повторить.
 * Пока ответ для текущих deps не пришёл, состояние — loading (выводится при рендере, без setState в эффекте).
 */
export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const key = JSON.stringify([...deps, attempt])

  useEffect(() => {
    const ctrl = new AbortController()
    load(ctrl.signal).then(
      (data) => setSettled({ key, state: { status: 'ok', data } }),
      (error: unknown) => {
        if (!ctrl.signal.aborted) setSettled({ key, state: { status: 'error', error } })
      },
    )
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load замыкается на deps, они все в key
  }, [key])

  const state: RequestState<T> = settled?.key === key ? settled.state : { status: 'loading' }
  return { state, reload: () => setAttempt((a) => a + 1) }
}
