import { type FormEvent, useState } from 'react'
import { EmptyState, ErrorState } from '@/components/states'
import { isNotFound } from '@/lib/errors'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldControl, FieldHelp, FieldLabel, Input } from '@/components/ui/input'
import { IconCircleCheck, IconCircleX } from '@/components/ui/tcell-icons'
import { api, type IdentifyResult } from '@/lib/api'
import s from './tabs.module.css'

type Result = { status: 'ok'; data: IdentifyResult } | { status: 'error'; error: unknown } | null

export function IdentifyTab({ msisdn }: { msisdn: string }) {
  const [lastName, setLastName] = useState('')
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>(null)

  const lastMissing = touched && !lastName.trim()
  const firstMissing = touched && !firstName.trim()

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!lastName.trim() || !firstName.trim()) return
    setBusy(true)
    setResult(null)
    try {
      const data = await api.identify(msisdn, {
        last_name: lastName.trim(),
        first_name: firstName.trim(),
        middle_name: middleName.trim() || undefined,
      })
      setResult({ status: 'ok', data })
    } catch (error) {
      setResult({ status: 'error', error })
    } finally {
      setBusy(false)
    }
  }

  // Поменяли ФИО — прошлый ответ больше не про эти данные.
  const edit = (set: (v: string) => void) => (v: string) => {
    set(v)
    setResult(null)
  }

  return (
    <div className={s.stack}>
      <p className="t-b3 muted" style={{ margin: 0 }}>
        Сверяет ФИО с договором абонента. Ответ — только «совпадает» или «не совпадает», данные из договора не показываются.
      </p>
      <form className={s.stack} onSubmit={submit} noValidate>
        <div className={s.form}>
          <Field status={lastMissing ? 'error' : undefined}>
            <FieldLabel>Фамилия</FieldLabel>
            <FieldControl size="md">
              <Input value={lastName} onChange={(e) => edit(setLastName)(e.target.value)} autoComplete="off" />
            </FieldControl>
            {lastMissing && <FieldHelp>Введите фамилию</FieldHelp>}
          </Field>
          <Field status={firstMissing ? 'error' : undefined}>
            <FieldLabel>Имя</FieldLabel>
            <FieldControl size="md">
              <Input value={firstName} onChange={(e) => edit(setFirstName)(e.target.value)} autoComplete="off" />
            </FieldControl>
            {firstMissing && <FieldHelp>Введите имя</FieldHelp>}
          </Field>
          <Field>
            <FieldLabel>Отчество</FieldLabel>
            <FieldControl size="md">
              <Input value={middleName} onChange={(e) => edit(setMiddleName)(e.target.value)} autoComplete="off" />
            </FieldControl>
            <FieldHelp>Необязательно</FieldHelp>
          </Field>
        </div>
        <div className={s.actions}>
          <Button type="submit" size="md" loading={busy}>
            Проверить
          </Button>
        </div>
      </form>

      <div aria-live="polite">
        {result?.status === 'ok' &&
          (result.data.match ? (
            <Alert>
              <IconCircleCheck />
              <AlertTitle>ФИО совпадает</AlertTitle>
              <AlertDescription>Указанные фамилия и имя{middleName.trim() ? ' и отчество' : ''} совпадают с договором.</AlertDescription>
            </Alert>
          ) : (
            <Alert variant="destructive">
              <IconCircleX />
              <AlertTitle>ФИО не совпадает</AlertTitle>
              <AlertDescription>Договор оформлен на другого человека или ФИО записано иначе. Проверьте написание.</AlertDescription>
            </Alert>
          ))}
        {result?.status === 'error' &&
          (isNotFound(result.error) ? (
            <EmptyState title="Абонент не найден" text="В биллинге нет договора с этим номером, сверять не с чем." />
          ) : (
            <ErrorState error={result.error} />
          ))}
      </div>
    </div>
  )
}
