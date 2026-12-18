import { type FormEvent, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldControl, FieldHelp, FieldLabel, Input, PasswordInput } from '@/components/ui/input'
import { IconTriangleAlert } from '@/components/ui/tcell-icons'
import { ApiError, signIn } from '@/lib/api'
import s from './login.module.css'

function signInError(err: unknown): { title: string; text: string } {
  const status = err instanceof ApiError ? err.status : -1
  if (status === 401) return { title: 'Неверный логин или пароль', text: 'Используйте ту же учётную запись, что и для входа в CMS.' }
  if (status === 503)
    return { title: 'Сервис авторизации недоступен', text: 'Войти сейчас не получится. Повторите попытку через минуту.' }
  if (status === 0) return { title: 'Сервер не отвечает', text: 'Проверьте подключение к сети и повторите попытку.' }
  return { title: 'Не удалось войти', text: `Сервер ответил с кодом ${status}. Повторите попытку позже.` }
}

export function Login() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ title: string; text: string } | null>(null)

  const loginMissing = touched && !login.trim()
  const passwordMissing = touched && !password

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!login.trim() || !password) return
    setBusy(true)
    setError(null)
    try {
      await signIn(login.trim(), password)
    } catch (err) {
      setError(signInError(err))
      setBusy(false)
    }
  }

  return (
    <main className={`${s.page} ds-root`}>
      <Card className={s.card}>
        <CardHeader>
          <CardTitle>
            <h1 className={`t-h4 ${s.title}`}>Subscriber Insights</h1>
          </CardTitle>
          <CardDescription>Внутренняя консоль Tcell. Войдите с учётной записью домена.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className={s.form} onSubmit={submit} noValidate>
            {error && (
              <Alert variant="destructive">
                <IconTriangleAlert />
                <AlertTitle>{error.title}</AlertTitle>
                <AlertDescription>{error.text}</AlertDescription>
              </Alert>
            )}
            <Field status={loginMissing ? 'error' : undefined}>
              <FieldLabel>Логин</FieldLabel>
              <FieldControl>
                <Input
                  name="username"
                  autoComplete="username"
                  autoFocus
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                />
              </FieldControl>
              {loginMissing && <FieldHelp>Введите логин</FieldHelp>}
            </Field>
            <Field status={passwordMissing ? 'error' : undefined}>
              <FieldLabel>Пароль</FieldLabel>
              <FieldControl>
                <PasswordInput name="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </FieldControl>
              {passwordMissing && <FieldHelp>Введите пароль</FieldHelp>}
            </Field>
            <Button type="submit" block loading={busy}>
              Войти
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
