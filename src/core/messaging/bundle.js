// 按已選申請人及服務整理合併訊息。相同問題共用一個編號，仍保留 services 供貼回答案時核對歸屬。
import { trackingError } from '@/core/admin/tracking'
import { services } from '@/modules/services'
import { englishNames } from './questions'
import { messageText, replyForm } from './reply'
import { compose, canRelay, direct, questionItems } from './compose'

export function combine(...args) {
  return messageText(combineContent(...args))
}
export function combineContent(entries, mode, recipient, scope, language = 'zh') {
  if (!entries.length) return ''
  if (mode === 'handoff') {
    if (
      recipient !== 'p4' ||
      !entries.every(
        (e) => e.result.ready && e.work.tracking?.stage !== 'cancelled' && !trackingError(e.work),
      )
    )
      return ''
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
  const en = language === 'en'
  const groups = new Map()
  for (const { work, result } of entries) {
    if (work.tracking?.stage === 'cancelled') continue
    const rows = result.rows.filter((row) =>
      relay ? canRelay(row) && scope.includes(work.service + ':' + row.id) : direct(row, recipient),
    )
    const pending = questionItems(work, rows, mode, recipient, true, language)
    for (const detail of pending) {
      const group = groups.get(detail.question) ?? { ...detail, services: [] }
      if (!group.services.includes(work.service)) group.services.push(work.service)
      groups.set(detail.question, group)
    }
  }
  const title = services[entries[0].work.service].outbound ? '【遷出結戶】' : '【入住申請】'
  const intro = relay ? '你好，麻煩代為向租客確認以下事項。' : '你好，麻煩你確認以下公用服務事項。'
  return replyForm(
    en
      ? relay
        ? 'Hello, please ask the tenant to confirm these utility details.'
        : 'Hello, could you confirm these utility details?'
      : title + '\n' + intro,
    Array.from(groups.values(), (group) => {
      const labels = group.services.map((id) => (en ? englishNames[id] : services[id].label))
      const prefix = en ? '[' + labels.join(', ') + '] ' : '【' + labels.join('、') + '】'
      return { ...group, question: prefix + group.question }
    }),
    language,
  )
}
