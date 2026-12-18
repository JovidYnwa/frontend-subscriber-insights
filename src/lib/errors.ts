import { ApiError } from '@/lib/api'

export type Explained = { title: string; text: string; retry: boolean }

/** Переводит ошибку API в понятный текст: что случилось и что делать. */
export function explain(error: unknown): Explained {
  const status = error instanceof ApiError ? error.status : -1
  switch (status) {
    case 0:
      return { title: 'Сервер не отвечает', text: 'Проверьте подключение к сети и повторите запрос.', retry: true }
    case 400:
      return {
        title: 'Сервер не принял запрос',
        text: 'Проверьте номер: нужен формат +992 XX XXX XX XX или 9 цифр.',
        retry: false,
      }
    case 401:
      return { title: 'Сессия закончилась', text: 'Войдите снова, чтобы продолжить.', retry: false }
    case 501:
      return { title: 'Раздел ещё не подключён', text: 'Источник данных для этого раздела пока не настроен.', retry: false }
    case 503:
      return {
        title: 'Источник данных недоступен',
        text: 'База или сервис авторизации сейчас не отвечают. Повторите запрос через минуту.',
        retry: true,
      }
    default:
      return {
        title: 'Не удалось получить данные',
        text: `Сервер ответил с кодом ${status > 0 ? status : 'без кода'}. Повторите запрос; если ошибка повторится, сообщите команде subscriber-insights.`,
        retry: true,
      }
  }
}

export function isNotFound(error: unknown) {
  return error instanceof ApiError && error.status === 404
}
