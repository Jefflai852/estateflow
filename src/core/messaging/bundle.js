import { services } from '@/modules/services'
import { messageText, questions, replyForm } from './reply'
import { compose, canRelay, direct } from './compose'

export function combine(...args) {
  return messageText(combineContent(...args))
}
export function combineContent(entries, mode, recipient, scope) {
  if (!entries.length) return ''
  if (mode === 'handoff') {
    if (recipient !== 'p4' || !entries.every((e) => e.result.ready)) return ''
    return entries
      .map(
        ({ work, result }) =>
          '【' + services[work.service].title + '】\n' + compose(work, mode, recipient, [], result),
      )
      .join('\n\n')
  }
  const relay = mode === 'relay'
  if (relay ? recipient !== 'p2' : mode !== 'request' || !['p1', 'p2'].includes(recipient))
    return ''
  const groups = new Map()
  for (const { work, result } of entries) {
    for (const row of result.rows) {
      const allowed = relay
        ? canRelay(row) && scope.includes(work.service + ':' + row.id)
        : direct(row, recipient)
      if (!allowed) continue
      for (const detail of questions(work, row, true)) {
        const labels = groups.get(detail) ?? new Set()
        labels.add(services[work.service].label)
        groups.set(detail, labels)
      }
    }
  }
  const title = services[entries[0].work.service].outbound ? '【遷出結戶】' : '【入住申請】'
  const intro = relay ? '你好，麻煩代為向租客確認以下事項。' : '你好，麻煩你確認以下公用服務事項。'
  return replyForm(
    title + '\n' + intro,
    Array.from(groups, ([detail, labels]) => '【' + [...labels].join('、') + '】' + detail),
  )
}
