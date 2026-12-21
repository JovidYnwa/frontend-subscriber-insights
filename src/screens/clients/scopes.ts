// Проверки, которые можно открыть компании-клиенту (scope в бэкенде), — с подписью для админа
// и примером запроса, который уходит компании в инструкции.

export type ScopeMeta = {
  name: string
  label: string
  /** Компания увидит персональные данные абонента, а не только «да/нет». */
  personal: boolean
  /** Что увидит компания — если сервер не прислал описание. */
  fallback: string
  example: { method: 'GET' | 'POST'; path: string; body?: string }
}

export const SCOPES: ScopeMeta[] = [
  {
    name: 'verify_passport',
    label: 'Проверка паспорта',
    personal: false,
    fallback: 'Принадлежит ли номер владельцу паспорта — ответ да/нет',
    example: { method: 'POST', path: '/verify-passport', body: '{"passport": "А01234567"}' },
  },
  {
    name: 'identify',
    label: 'Проверка владельца по ФИО',
    personal: false,
    fallback: 'Принадлежит ли номер человеку с этим ФИО — ответ да/нет',
    example: {
      method: 'POST',
      path: '/identify',
      body: '{"first_name": "Имя", "last_name": "Фамилия", "middle_name": "Отчество"}',
    },
  },
  {
    name: 'kyc',
    label: 'Данные договора (KYC)',
    personal: true,
    fallback: 'ФИО, дата рождения, паспорт, адрес',
    example: { method: 'GET', path: '/kyc' },
  },
  {
    name: 'sims',
    label: 'SIM-карты в телефоне',
    personal: true,
    fallback: 'SIM-карты в телефоне абонента',
    example: { method: 'GET', path: '/sims' },
  },
  {
    name: 'location',
    label: 'Последние места',
    personal: true,
    fallback: 'Последние места по координатам телефона',
    example: { method: 'GET', path: '/location?limit=5' },
  },
  {
    name: 'contacts',
    label: 'Круг общения',
    personal: true,
    fallback: 'Частые контакты абонента',
    example: { method: 'GET', path: '/contacts?limit=10' },
  },
  {
    name: 'credit',
    label: 'Кредиты (пока не подключено)',
    personal: true,
    fallback: 'Кредиты абонента',
    example: { method: 'GET', path: '/credit' },
  },
]

export const scopeMeta = (name: string) => SCOPES.find((s) => s.name === name)
export const scopeLabel = (name: string) => scopeMeta(name)?.label ?? name
