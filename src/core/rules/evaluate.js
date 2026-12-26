// 將目前工作與機構清單合併成畫面所需的列、進度及下一步。只推算結果，不回寫原始狀態。
import { services } from '@/modules/services'
import { parties } from '@/modules/shared'

export function validDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function billingConfirmed(work) {
  return Object.entries(services[work.service].billing).every(([key, options]) =>
    options.includes(work.bill?.[key]),
  )
}

export function evaluate(work) {
  const { checklist, paths, question, messages } = services[work.service]
  const blockers = []
  if (paths && !Object.hasOwn(paths, work.path))
    blockers.push({ target: 'path', text: '請確認' + question, short: '未選申請情況' })
  if (!work.applicant)
    blockers.push({ target: 'people', text: '未確認申請人', short: '申請人未定' })
  // 延後驗證須同時選定能收信的人並確認已安排配合。交接時仍要提醒驗證尚未完成。
  const scheduled = work.verification === 'later' && Boolean(work.controller) && work.arranged
  const verified = work.verification === 'verified'
  if (messages.verification && !scheduled && !verified) {
    const text = !work.controller
      ? '未確認電郵控制者'
      : !work.arranged
        ? '未安排電郵驗證配合'
        : '請確認驗證已完成或選擇延後'
    blockers.push({
      target: 'verification',
      text,
      short: work.controller ? '驗證未安排' : '未定電郵控制者',
    })
  }

  const rows = checklist
    .filter((row) => !row.path || row.path === work.path)
    .map((config) => {
      const item = work.items[config.id]
      const email = config.id === 'verification'
      let status = item.status
      if (email) status = verified ? 'checked' : scheduled ? 'later' : 'pending'
      if (config.id === 'date' && status === 'checked' && !validDate(work.date)) status = 'received'
      if (config.id === 'billing' && status === 'checked' && !billingConfirmed(work))
        status = 'received'
      // subject 是資料所屬的人，provider 是提供資料的人。代為提供資料不代表獲准接收所有問題。
      const subject = config.subject === 'owner' ? 'p2' : work.applicant
      return {
        ...config,
        ...(paths?.[work.path]?.noMeter && config.id === 'account'
          ? {
              zh: '首次供水地址',
              hint: '確認屋苑、座數、樓層和單位，未裝錶毋須提供讀數。',
              request: '供水地址是否已確認',
            }
          : {}),
        reason: item.reason,
        subject,
        status,
        provider: email ? work.controller : item.provider,
        complete: status === 'checked' || status === 'later',
      }
    })
  // 只計算目前途徑適用的必填項。即使全部完成，仍要檢查申請人等清單以外的條件。
  const required = rows.filter((row) => row.required)
  const count = required.filter((row) => row.complete).length
  const remaining = required.find((row) => !row.complete)
  const ready = !remaining && blockers.length === 0
  const action =
    remaining?.status === 'missing' ? '向' + parties[remaining.provider].zh + '確認' : '核對'
  const title = remaining?.zh
  const next =
    blockers[0]?.target === 'path'
      ? blockers[0].text
      : !work.applicant
        ? '請確認申請人'
        : remaining && remaining.id !== 'verification'
          ? action + title
          : blockers[0]?.text ||
            (scheduled ? '交接時提醒行政人員仍待電郵驗證' : '覆核交接訊息及收件人')
  return { rows, count, total: required.length, blockers, next, ready, scheduled }
}
