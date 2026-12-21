import type { PartnerClientWithSecret } from '@/lib/api'
import { scopeMeta } from './scopes'

// Текст, который админ передаёт компании: её client_id и секрет, как получить токен
// и как вызывать разрешённые проверки. Секрет внутри — передавать защищённым каналом.

/** Адрес API, который видит компания. Локально консоль проксирует /api на сервис. */
export const apiBase = () => `${location.origin}/api/v1`

/** «127.0.0.1/32» → «127.0.0.1»: один адрес без маски понятнее. */
export const ipText = (cidr: string) => cidr.replace(/\/(32|128)$/, '')

export function handoverText(c: PartnerClientWithSecret, base = apiBase()) {
  const checks = c.scopes
    .map((name) => {
      const m = scopeMeta(name)
      if (!m) return `${name}`
      const url = `${base}/subscribers/992XXXXXXXXX${m.example.path}`
      const body = m.example.body ? ` \\\n  -H 'Content-Type: application/json' \\\n  -d '${m.example.body}'` : ''
      return `${m.label}:\ncurl -X ${m.example.method} '${url}' \\\n  -H 'Authorization: Bearer <access_token>'${body}`
    })
    .join('\n\n')

  return `Доступ к Subscriber Insights API — ${c.name}

client_id:     ${c.client_id}
client_secret: ${c.client_secret}
Храните секрет как пароль и не пересылайте его открытым текстом.

1. Получите токен. Он действует 15 минут (expires_in, в секундах), потом запросите новый.

curl -X POST '${base}/oauth/token' \\
  -H 'Content-Type: application/x-www-form-urlencoded' \\
  --data-urlencode 'grant_type=client_credentials' \\
  --data-urlencode 'client_id=${c.client_id}' \\
  --data-urlencode 'client_secret=${c.client_secret}'

Ответ: {"access_token": "sit_…", "token_type": "Bearer", "expires_in": 900, "scope": "${c.scopes.join(' ')}"}

2. Вызывайте проверки с заголовком Authorization: Bearer <access_token>.
Номер — 12 цифр с кодом 992.

${checks}

Запросы принимаются только с адресов: ${c.allowed_ips.map(ipText).join(', ')}.

Ответы с ошибкой:
401 — токен истёк или неверен: получите новый;
403 — проверка не подключена для вашей компании или адрес не в списке разрешённых;
404 — номер не найден.
`
}
