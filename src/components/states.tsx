import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { IconInfo, IconTriangleAlert } from '@/components/ui/tcell-icons'
import { explain } from '@/lib/errors'
import s from './states.module.css'

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const e = explain(error)
  return (
    <Alert variant="destructive">
      <IconTriangleAlert />
      <AlertTitle>{e.title}</AlertTitle>
      <AlertDescription>{e.text}</AlertDescription>
      {e.retry && onRetry && (
        <AlertAction>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Повторить
          </Button>
        </AlertAction>
      )}
    </Alert>
  )
}

/** Пустой результат (404): не ошибка, а «данных нет» с объяснением. */
export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <Alert>
      <IconInfo />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  )
}


export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className={s.loading} aria-busy="true" aria-label="Загрузка">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={s.row} />
      ))}
    </div>
  )
}
