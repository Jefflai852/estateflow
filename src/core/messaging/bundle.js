import { services } from '@/modules/services'
import { compose, canRelay, direct, describe } from './compose'

export function combine(entries, mode, recipient, scope) {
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
      const detail =
        row.id === 'date'
          ? describe({ ...row, request: '生效日期' + (work.date ? '（' + work.date + '）' : '') })
          : describe(row)
      const labels = groups.get(detail) ?? []
      labels.push(services[work.service].label)
      groups.set(detail, labels)
    }
  }
  if (!groups.size) return ''
  return [
    services[entries[0].work.service].outbound ? '【遷出結戶】' : '【入住申請】',
    relay ? '你好，麻煩代為向租客確認以下事項：' : '你好，麻煩你確認以下公用服務事項：',
    ...Array.from(groups, ([detail, labels]) => '• ' + labels.join('、') + '｜' + detail),
    '證明文件請直接交予相關機構，毋須傳送證件號碼、銀行資料或驗證碼。',
  ].join('\n')
}
