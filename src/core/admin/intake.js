// 把手填及貼上的文字整理成可核對的欄位。回覆配對只產生預覽，真正寫入服務要經 IntakePanel 確認。
import { telephone, contactError } from './contact'
import { validDate } from '../rules/evaluate'
import { isName } from '../rules/name'

export const fields = {
  zh: '中文姓名',
  en: '英文姓名',
  phone: '日常聯絡電話（含區號）',
  applicationPhone: '申請人聯絡電話',
  agentPhone: '代辦人電話',
  agentEmail: '代辦人電郵',
  postal: '郵遞地址',
  title: '稱謂',
  surname: '姓（英文）',
  given: '名（英文）',
  meter: '水錶編號',
  readOn: '讀錶日期',
  billEmail: '收單電郵',
  homePhone: '住宅／公司電話',
  email: '電郵地址',
  date: '生效日期',
  address: '物業地址',
  estate: '屋苑／大廈',
  block: '座數',
  floor: '樓層',
  unit: '單位',
  account: '賬戶號碼',
  reading: '錶讀數',
  billing: '賬單收取方式',
  time: '驗證時段',
  visitPreference: '客戶可入屋時間（未預約）',
  note: '其他回覆',
}
// 跨服務只複製清單內的欄位。申請專用電話、賬戶及錶讀數要逐項處理。
export const shared = [
  'zh',
  'en',
  'phone',
  'email',
  'date',
  'address',
  'estate',
  'block',
  'floor',
  'unit',
]
export function splitAddress(text) {
  const match = text
    .trim()
    .match(
      /^(.+?)(?:第?([\dA-Za-z一二三四五六七八九十]+)座)?\s*([\dA-Za-z]+)(?:樓|層|\/F)\s*([\dA-Za-z]+)(?:室|單位)?$/i,
    )
  return match
    ? { estate: match[1].trim(), block: match[2] || '', floor: match[3], unit: match[4] }
    : null
}
export function normalize(key, value) {
  const text = value.trim()
  if (key === 'date' || key === 'readOn') {
    const m = text.match(/^(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})日?$/)
    const local = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (local) return [local[3], local[2].padStart(2, '0'), local[1].padStart(2, '0')].join('-')
    if (m) return [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].join('-')
  }
  return text
}
export function valid(key, s) {
  if (!s || /^[_＿\s]+$/.test(s) || s.length > 200) return false
  switch (key) {
    case 'readOn':
    case 'date':
      return validDate(s)
    case 'phone':
      return telephone(s)
    case 'applicationPhone':
    case 'agentPhone':
    case 'homePhone':
      return /^\+?\d[\d -]*$/.test(s) && /^\d{8,30}$/.test(s.replace(/[+ -]/g, ''))
    case 'meter':
      return /^[A-Za-z0-9 -]+$/.test(s) && /\d/.test(s)
    case 'agentEmail':
    case 'billEmail':
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
    case 'reading':
      return /^\d{1,10}(?:\.\d{1,4})?$/.test(s)
    case 'account':
      return /\d/.test(s) && /^[A-Za-z0-9 ()-]{4,40}$/.test(s)
    case 'zh':
      return isName(s) && /\p{Script=Han}/u.test(s)
    case 'surname':
    case 'given':
    case 'en':
      return isName(s) && /[a-z]/i.test(s)
    default:
      return Object.hasOwn(fields, key)
  }
}
function guess(q, v, field) {
  if (
    /^(?:是|否|正確|相符|已核實|有|冇|沒有|未有|不清楚|無|yes|no|n\/a|none|same|unknown|可以|已確認|未確認|不適用|ok)$/i.test(
      v,
    )
  )
    return 'note'
  if (field === 'applicationPhone' && telephone(v))
    return /^(?:\+?852)?\d{8}$/.test(v.replace(/[ -]/g, '')) ? 'applicationPhone' : 'phone'
  if (field && field !== 'applicationPhone' && Object.hasOwn(fields, field) && valid(field, v))
    return field
  if (/水錶編號|water meter number/i.test(q) && valid('meter', v)) return 'meter'
  if (/讀錶日期|meter reading date/i.test(q)) return 'readOn'
  if (/姓（英文）|surname/i.test(q)) return 'surname'
  if (/名（英文）|given name/i.test(q)) return 'given'
  if (/稱謂|preferred title/i.test(q)) return 'title'
  if (/郵遞地址|通訊地址|postal address|mailing address/i.test(q)) return 'postal'
  if (/收單電郵|billing email/i.test(q) && valid('billEmail', v)) return 'billEmail'
  if (/讀數|度數|meter reading/i.test(q) && valid('reading', v)) return 'reading'
  if (normalize('date', v) !== v || /^\d{4}-\d\d-\d\d$/.test(v)) return 'date'
  if (valid('email', v)) return 'email'
  if (/賬戶號碼|帳戶號碼|account number/i.test(q) && valid('account', v)) return 'account'
  if (valid('phone', v)) return 'phone'
  if (/時段/.test(q)) return 'time'
  if (/電子賬單|郵寄賬單/.test(v)) return 'billing'
  if (splitAddress(v) || /供電地址|供水地址|用氣地址|用水樓宇地址|service address/i.test(q))
    return 'address'
  if (!q || /姓名|full name|Chinese name/i.test(q)) {
    if (valid('en', v)) return 'en'
    if (/^[\p{Script=Han}·]{2,6}$/u.test(v)) return 'zh'
  }
  return 'note'
}
export function parseReplies(input, items = [], service) {
  const counts = new Map()
  const rows = input
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const m = line.trim().match(/^([0-9０-９]{1,3})(?:[.．、)）:：]\s*|\s+)(.*)$/)
      const n = m ? Number(m[1].normalize('NFKC')) : 0
      if (n) counts.set(n, (counts.get(n) || 0) + 1)
      const text = (m?.[2] ?? line).trim()
      // 客戶看見的編號由 1 開始。按題號查原問題，不能用貼上順序，因為客戶可能跳題。
      const item = items[n - 1]
      const expected = item?.question || ''
      const sep = text.search(/[｜|]/)
      const compact = expected && text.startsWith(expected) && sep < 0
      const label = compact ? expected : sep < 0 ? '' : text.slice(0, sep).trim()
      const value = compact
        ? text
            .slice(expected.length)
            .replace(/^\s*(?:：|:|—)\s*/, '')
            .trim()
        : text.slice(sep + 1).trim()
      const question = label || expected
      const key = guess(question, value, item?.field)
      let issue = ''
      if (!n) issue = '未編號'
      else if (items.length && !expected) issue = '超出編號'
      else if (item?.services && service && !item.services.includes(service))
        issue = '此題屬另一項服務'
      else if (label && expected && label !== expected)
        issue = '問題不同，原題為「' + expected + '」'
      else if (/^[_＿\s]*$/.test(value)) issue = '未有回覆'
      return { n: n || '', question, value: normalize(key, value), key, issue }
    })
  for (const row of rows) {
    // 讀完整批回覆後才判斷重複，確保第一個同號答案也不會被預選。
    if (counts.get(row.n) > 1) row.issue = ['重複編號', row.issue].filter(Boolean).join(' · ')
    row.selected = !row.issue
  }
  return rows
}

// Keep entered values visible while resolving conflicts.
export function rowErrors(rows, work) {
  // 先合併既有與本次選取的值，令代理和客戶聯絡方式的衝突檢查不受輸入次序影響。
  const records = { ...work?.records }
  for (const row of rows) if (row.selected) records[row.key] = row.value.trim()
  const keys = new Set(),
    numbers = new Set(),
    errors = new Map()
  for (const row of rows) {
    if (!row.selected) continue
    let error = ''
    if (row.n && numbers.has(row.n)) error = '相同編號只可選一個答案。'
    else if (row.key !== 'note' && keys.has(row.key)) error = '重複欄位，請改配對或取消其中一項。'
    else if (!valid(row.key, normalize(row.key, row.value)))
      error = '請檢查' + fields[row.key] + '格式。'
    if (!error && work) {
      error = contactError(work, row.key, records)
      if (row.key === 'email' && !keys.has('agentEmail') && records.agentEmail)
        error ||= contactError(work, 'agentEmail', records)
      if (row.key === 'applicationPhone' && !keys.has('agentPhone') && records.agentPhone)
        error ||= contactError(work, 'agentPhone', records)
      if (row.key === 'readOn' && !records.reading && !work.reading)
        error = '有水錶度數才可填寫讀錶日期。'
    }
    if (error) errors.set(row, error)
    keys.add(row.key)
    if (row.n) numbers.add(row.n)
  }
  return errors
}
