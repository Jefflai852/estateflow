import { messageText, questions, replyForm } from './reply'
import { services } from '@/modules/services'
import { parties } from '@/modules/shared'
import { evaluate } from '@/core/rules/evaluate'

export function canRelay(row) {
  return row.required && row.subject === 'p1' && !row.complete
}

export function direct(row, recipient) {
  if (!row.required || row.complete || row.provider !== recipient || row.id === 'verification')
    return false
  return recipient === row.subject || (recipient === 'p1' && !row.subject)
}
export function compose(...args) {
  return messageText(composeContent(...args))
}

export function composeContent(work, mode, recipient, scope = [], result = evaluate(work)) {
  const { messages, paths } = services[work.service]
  const { rows, ready, scheduled } = result
  if (!Object.hasOwn(parties, recipient) || !Object.hasOwn(messages, mode)) return ''
  const intro =
    work.service === 'water' && mode !== 'relay' && paths[work.path]
      ? messages[mode].intro + '\n辦理方式：' + paths[work.path].label
      : messages[mode].intro
  if (mode === 'handoff') {
    if (!ready || recipient !== 'p4') return ''
    return [
      intro,
      (services[work.service].outbound ? '原登記人：' : '申請人：') + parties[work.applicant].zh,
      rows.find((row) => row.id === 'date').zh + '：' + work.date,
      ...(!paths?.[work.path]?.noMeter && /^\d{1,10}(?:\.\d{1,4})?$/.test(work.reading)
        ? ['參考錶讀數：' + work.reading]
        : []),
      ...Object.entries(work.bill).map(([key, value]) => key + '：' + value),
      '已核對：' +
        rows
          .filter((row) => row.status === 'checked')
          .map((row) => row.zh)
          .join('、') +
        '。',
      paths
        ? paths[work.path].hint
        : scheduled
          ? '電郵待驗證，已安排' + parties[work.controller].zh + '配合，請於辦理時通知對方查收。'
          : '電郵驗證已完成。',
      paths
        ? '請按官方要求辦理，並確認按金安排。'
        : '請按已確認的設定辦理，任何自動轉賬授權須另行處理。',
    ].join('\n')
  }
  if (mode === 'verification') {
    return work.verification !== 'verified' && (!work.controller || work.controller === recipient)
      ? replyForm(intro, ['方便查收電郵的時段'])
      : ''
  }
  // Asking the landlord about a tenant always requires an explicit scope.
  const relay = mode === 'relay'
  if (relay && (recipient !== 'p2' || work.applicant !== 'p1')) return ''
  const selected = rows.filter((row) => {
    if (relay) return canRelay(row) && scope.includes(row.id)
    return direct(row, recipient)
  })
  return replyForm(
    intro,
    selected.flatMap((row) => questions(work, row)),
  )
}
