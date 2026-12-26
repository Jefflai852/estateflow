// 單項訊息先按用途和收件人篩選可問的項目，再交給 questions.js 生成問題。行政交接另組成純文字。
import { progressLines, trackingError } from '@/core/admin/tracking'
import { englishNames, questions, progressQuestions } from './questions'
import { messageText, replyForm } from './reply'
import { services } from '@/modules/services'
import { parties } from '@/modules/shared'
import { evaluate } from '@/core/rules/evaluate'

export function canRelay(row) {
  return row.required && row.subject === 'p1' && !row.complete
}

// 一般追問略過驗證時段。誰能查收電郵由獨立的 verification 用途判斷。
export function direct(row, recipient) {
  if (!row.required || row.complete || row.provider !== recipient || row.id === 'verification')
    return false
  return recipient === row.subject || (recipient === 'p1' && !row.subject)
}
export function compose(...args) {
  return messageText(composeContent(...args))
}

export function composeContent(
  work,
  mode,
  recipient,
  scope = [],
  result = evaluate(work),
  language = 'zh',
) {
  const { messages, paths } = services[work.service]
  const { rows, ready, scheduled } = result
  if (work.tracking?.stage === 'cancelled') return ''
  if (!Object.hasOwn(parties, recipient) || !Object.hasOwn(messages, mode)) return ''
  const en = language === 'en'
  const intro =
    en && mode !== 'handoff'
      ? mode === 'verification'
        ? 'HK Electric will need you to verify your email.'
        : 'Hello, could you ' +
          (mode === 'relay' ? 'ask the tenant to confirm' : 'confirm') +
          ' the following details for ' +
          englishNames[work.service] +
          '?'
      : work.service === 'water' && mode !== 'relay' && paths[work.path]
        ? messages[mode].intro + '\n辦理方式：' + paths[work.path].label
        : messages[mode].intro
  // 清單核對與辦理進度分開判斷。例如已提交卻欠提交日期，仍要暫停產生交接內容。
  if (mode === 'handoff') {
    if (!ready || recipient !== 'p4' || trackingError(work)) return ''
    return [
      work.tracking?.stage && work.tracking.stage !== 'draft'
        ? services[work.service].title + ' · 請按目前進度跟進，避免重複申請。'
        : intro,
      (services[work.service].outbound ? '原登記人：' : '申請人：') + parties[work.applicant].zh,
      rows.find((row) => row.id === 'date').zh + '：' + work.date,
      ...(!paths?.[work.path]?.noMeter && /^\d{1,10}(?:\.\d{1,4})?$/.test(work.reading)
        ? ['參考錶讀數：' + work.reading]
        : []),
      ...progressLines(work),
      ...Object.entries(work.bill).map(([key, value]) => key + '：' + value),
      '已核對：' +
        rows
          .filter((row) => row.status === 'checked')
          .map((row) => row.zh)
          .join('、') +
        '。',
      work.service === 'gas' &&
      work.path === 'connected' &&
      work.items.connected.status === 'checked'
        ? '請按要求上載最新煤氣錶度數照片。'
        : paths
          ? paths[work.path].hint
          : scheduled
            ? '電郵待驗證，已安排' + parties[work.controller].zh + '配合，請於辦理時通知對方查收。'
            : '電郵驗證已完成。',
      work.tracking?.stage === 'effective'
        ? '請核對機構確認紀錄並完成交接。'
        : paths
          ? '請按官方要求辦理，並確認按金安排。'
          : '請按已確認的設定辦理，任何自動轉賬授權須另行處理。',
    ].join('\n')
  }
  if (mode === 'verification') {
    return work.verification !== 'verified' && (!work.controller || work.controller === recipient)
      ? replyForm(intro, [en ? 'When can you check your email?' : '方便查收電郵的時段'], language)
      : ''
  }
  // Asking the landlord about a tenant always requires an explicit scope.
  const relay = mode === 'relay'
  if (relay && (recipient !== 'p2' || work.applicant !== 'p1')) return ''
  const selected = rows.filter((row) => {
    if (relay) return canRelay(row) && scope.includes(row.id)
    return direct(row, recipient)
  })
  return replyForm(intro, questionItems(work, selected, mode, recipient, false, language), language)
}

export function questionItems(work, rows, mode, recipient, combined, language) {
  const pending = rows.flatMap((row) => questions(work, row, combined, language))
  // 申請進度只向本人追問。同一欄位已出現在清單問題時，不再重複加入。
  if (mode === 'request' && recipient === work.applicant) {
    for (const item of progressQuestions(work, language)) {
      if (
        !pending.some((q) => (item.field ? q.field === item.field : q.question === item.question))
      )
        pending.push(item)
    }
  }
  return pending
}
