import { validDate } from '../rules/evaluate'
import { isName } from '../rules/name'

export const fields = {
  zh: '中文姓名',
  en: '英文姓名',
  phone: '聯絡電話',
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
  note: '其他回覆',
}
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
  if (key === 'date') {
    const m = text.match(/^(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})日?$/)
    if (m) return [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].join('-')
  }
  return text
}
export function valid(key, s) {
  if (!s || s.length > 200) return false
  switch (key) {
    case 'date':
      return validDate(s)
    case 'phone':
      return /^(?:\+?852[- ]?)?\d{4}[- ]?\d{4}$/.test(s)
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
    case 'reading':
      return /^\d{1,10}(?:\.\d{1,4})?$/.test(s)
    case 'account':
      return /\d/.test(s) && /^[A-Za-z0-9 ()-]{4,40}$/.test(s)
    case 'zh':
      return isName(s) && /\p{Script=Han}/u.test(s)
    case 'en':
      return isName(s) && /[a-z]/i.test(s)
    default:
      return Object.hasOwn(fields, key)
  }
}
function guess(q, v) {
  if (/^(?:是|否|已確認|正確|相符|已核實|未確認|不適用|可以|ok)$/i.test(v)) return 'note'
  if (valid('date', normalize('date', v))) return 'date'
  if (valid('email', v)) return 'email'
  if (/賬戶號碼|帳戶號碼/.test(q) && valid('account', v)) return 'account'
  if (valid('phone', v)) return 'phone'
  if (/時段/.test(q)) return 'time'
  if (/讀數/.test(q) && valid('reading', v)) return 'reading'
  if (/電子賬單|郵寄賬單/.test(v)) return 'billing'
  if (splitAddress(v) || /供電地址|供水地址|用氣地址/.test(q)) return 'address'
  if (!q || /姓名/.test(q)) {
    if (valid('en', v)) return 'en'
    if (/^[\p{Script=Han}·]{2,6}$/u.test(v)) return 'zh'
  }
  return 'note'
}
export function parseReplies(input, items = []) {
  const seen = new Set()
  return input
    .split(/\r?\n/)
    .filter((s) => s.trim())
    .map((line) => {
      const m = line.trim().match(/^(\d{1,3})[.、)）:：\s]+(.+)$/)
      const n = Number(m?.[1])
      const parts = (m?.[2] ?? line).split(/[｜|]/)
      const value = parts.pop().trim()
      const question = items[n - 1]?.question || ''
      const issue = !n
        ? '未編號'
        : seen.has(n)
          ? '重複編號'
          : items.length && !question
            ? '超出編號'
            : parts.length && question && parts.join('｜').trim() !== question
              ? '問題不同'
              : ''
      seen.add(n)
      const key = guess(question, value)
      return {
        n: n || '',
        question,
        value: normalize(key, value),
        key,
        issue,
        selected: !issue && !/^[_＿\s]*$/.test(value),
      }
    })
}
