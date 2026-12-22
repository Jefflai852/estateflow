import { validLeaseDate } from '../stamp/lease'
const day = 86400000
const iso = (time) => new Date(time).toISOString().slice(0, 10)
const offset = (date, n) => iso(Date.parse(date) + n * day)
const days = (from, to) => (Date.parse(to) - Date.parse(from)) / day
export const hkTime = (now = Date.now()) => new Date(now + 8 * 3600000).toISOString().slice(0, 16)

// Missing anniversaries (e.g. Jan 31 + 1 month) start the next period on day 1.
function boundary(start, months) {
  const date = new Date(start)
  const first = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1)
  const next = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 1)
  return iso(Math.min(first + (date.getUTCDate() - 1) * day, next))
}
function monthlyValue(raw) {
  const amount = String(raw).trim()
  if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(amount)) return ''
  const digits = amount.replaceAll(',', '')
  return Number(digits) > 0 ? digits : ''
}

// Reverse the same calendar rule used by termDates, including short months.
export function rentalImport({ start, end, term, method, amount }) {
  if (!validLeaseDate(start)) return null
  let months = ''
  if (term === 'fixed' && validLeaseDate(end) && end >= start) {
    const a = new Date(start),
      b = new Date(end)
    const distance =
      12 * (b.getUTCFullYear() - a.getUTCFullYear()) + b.getUTCMonth() - a.getUTCMonth()
    for (const m of [distance, distance + 1]) {
      if (m >= 1 && m <= 600 && offset(boundary(start, m), -1) === end) months = String(m)
    }
  }
  const rent = term === 'fixed' && method === 'monthly' ? monthlyValue(amount) : ''
  return { start, months, rent, from: '', to: '' }
}
export function termDates({ start, months, fixed, notice, free, early }) {
  if (!validLeaseDate(start)) return { error: '請填寫起租日（1990 至 2999 年）。' }
  if (![months, fixed, notice, free].every((v) => /^\d{1,5}$/.test(v)))
    return { error: '月數和免租日數須為非負整數。' }
  const term = Number(months),
    lock = Number(fixed),
    n = Number(notice),
    grace = Number(free)
  if (term < 1 || term > 600 || lock > term || n > term)
    return { error: '租期須為 1 至 600 個月，死約及通知期不可超過租期。' }
  const end = offset(boundary(start, term), -1)
  if (!validLeaseDate(end)) return { error: '到期日超出適用範圍。' }
  const totalDays = days(start, end) + 1
  if (grace > totalDays) return { error: '免租期不可超過租期。' }
  const live = boundary(start, lock)
  const earliest = early ? Math.max(lock, n) : lock + n
  const noticeStart = early ? boundary(start, earliest - n) : live
  return {
    end,
    totalDays,
    lockedUntil: lock ? offset(live, -1) : '',
    liveFrom: lock < term ? live : '',
    noticeStart: earliest < term ? noticeStart : '',
    breakEnd: earliest < term && earliest > 0 ? offset(boundary(start, earliest), -1) : '',
    paidFrom: grace < totalDays ? offset(start, grace) : '',
    freeEnd: grace ? offset(start, grace - 1) : '',
  }
}

// One calendar month per calculation, inclusive of both end dates.
export function partialRent({ rent, from, to, basis }, start, term) {
  if (
    !validLeaseDate(from) ||
    !validLeaseDate(to) ||
    from > to ||
    from.slice(0, 7) !== to.slice(0, 7)
  )
    return { error: '請選擇同一曆月內的起迄日，跨月請分開計算。' }
  if (term.error || from < start || to > term.end)
    return { error: '請核對租期，計租日必須在租期內。' }
  const monthly = monthlyValue(rent)
  if (!monthly) return { error: '請填寫正數月租，最多兩位小數。' }
  const count = term.paidFrom
    ? Math.max(0, days(from > term.paidFrom ? from : term.paidFrom, to) + 1)
    : 0
  const d = new Date(from)
  const actual = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  const divisor = basis === 'annual' ? 365 : basis === 'thirty' ? 30 : actual
  const factor = basis === 'annual' ? 12 : 1
  const cents = Math.round(Number(monthly) * 100)
  return { count, divisor, factor, amount: Math.round((cents * count * factor) / divisor) / 100 }
}
export function dueLabel(when, now) {
  if (when.length > 10 && when <= now) return '已到驗證時間'
  const diff = days(now.slice(0, 10), when.slice(0, 10))
  if (diff < 0) return '已過 ' + -diff + ' 天'
  return diff === 0 ? '今日' : diff === 1 ? '明日' : diff + ' 天後'
}
