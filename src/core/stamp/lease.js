// 租約釐印費依租期挑選稅率，再處理租金基數、向上取整和複本費。顯示格式由 money 統一處理。
// IRD lease calculator (csdta.htm). Use UTC civil dates and inclusive lease ends.
const day = 86400000
const iso = (time) => new Date(time).toISOString().slice(0, 10)
export function validLeaseDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value) || value < '1990-01-01' || value > '2999-12-31') return false
  const time = Date.parse(value)
  return Number.isFinite(time) && iso(time) === value
}
function anniversary(start, years) {
  const date = new Date(start)
  // 29 February rolls forward to 1 March in non-leap years.
  return date.setUTCFullYear(date.getUTCFullYear() + years)
}
export function lastDay(start, years) {
  return validLeaseDate(start) ? iso(anniversary(start, years) - day) : ''
}
export function deadline(signed) {
  return validLeaseDate(signed) ? iso(Date.parse(signed) + 30 * day) : ''
}
export function leaseBand({ term, start, end }) {
  if (!validLeaseDate(start)) return null
  if (term === 'open') return { label: '非固定租期', rate: 0.25 }
  if (term !== 'fixed' || !validLeaseDate(end) || end < start) return null
  if (end <= lastDay(start, 1)) return { label: '不超過 1 年', rate: 0.25 }
  if (end <= lastDay(start, 3)) return { label: '超過 1 年至 3 年', rate: 0.5 }
  return { label: '超過 3 年', rate: 1 }
}
function duration(start, end) {
  const until = Date.parse(end) + day
  let years = new Date(until).getUTCFullYear() - new Date(start).getUTCFullYear()
  if (anniversary(start, years) > until) years--
  const anchor = anniversary(start, years)
  return { years, days: (until - anchor) / day, yearDays: (anniversary(anchor, 1) - anchor) / day }
}
const ceilDiv = (a, b) => (a + b - 1n) / b
export function calculateLease(form) {
  const { term, start, end, method, amount, copies, signed } = form
  const band = leaseBand(form)
  if (!band)
    return {
      error:
        term === 'fixed' && validLeaseDate(end) && end < start
          ? '終止日期不可早於開始日期。'
          : '請填妥租期日期（1990 至 2999 年）。',
    }
  if (signed && !validLeaseDate(signed)) return { error: '請核對簽立日期。' }
  if (!/^\d{1,6}$/.test(copies)) return { error: '複本份數請填 0 至 999999 的整數。' }
  const monthly = term === 'fixed' && method === 'monthly'
  if (monthly && band.rate === 0.25) return { error: '一年或以下請輸入全期租金總額。' }
  const raw = String(amount).trim()
  if (
    !/^(?:\d{1,12}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,2})?$/.test(raw) ||
    Number(raw.replaceAll(',', '')) <= 0
  )
    return { error: '請輸入大於零、少於一萬億元的租金，最多兩位小數。' }
  const [whole, fraction = ''] = raw.replaceAll(',', '').split('.')
  // 先將港元字串精確轉為港仙，再把 base 擴至萬分之一元，避免浮點誤差跨過百元進位界線。
  const cents = BigInt(whole + fraction.padEnd(2, '0'))
  let base = cents * 100n
  let period
  let basis = term === 'open' ? '平均年租' : '全期租金'
  if (monthly) {
    base *= 12n
    basis = '年租（月租 × 12）'
  } else if (band.rate > 0.25) {
    period = duration(start, end)
    const { years, days, yearDays } = period
    const divisor = BigInt(years * yearDays + days)
    // Average annual rent rounded to four decimal places before rounding up to $100.
    base = (base * BigInt(yearDays) + divisor / 2n) / divisor
    basis = '平均年租'
  }
  const hundreds = ceilDiv(base, 1000000n)
  const duty = Number(ceilDiv(hundreds * BigInt(band.rate * 4), 4n))
  const fees = Number(copies) * 5
  return {
    ...band,
    basis,
    period,
    base: Number(base) / 10000,
    taxable: Number(hundreds) * 100,
    duty,
    fees,
    total: duty + fees,
    due: deadline(signed),
  }
}

export const money = (value) => 'HK$' + value.toLocaleString('en-HK', { maximumFractionDigits: 4 })
export function summary(form, result) {
  if (result.error) return ''
  return [
    '租約釐印費估算',
    form.start + ' 至 ' + (form.term === 'open' ? '租期不固定' : form.end),
    result.basis +
      '按百元向上調整後 ' +
      money(result.taxable) +
      ' × ' +
      result.rate +
      '% = ' +
      money(result.duty) +
      '（不足一元向上取整）',
    '複本及對應本 ' + form.copies + ' 份，共 ' + money(result.fees),
    '合計 ' + money(result.total),
    result.due ? '簽立日 ' + form.signed + '，簽立後第 30 天為 ' + result.due : '',
    '只供參考，未包括其他代價及逾期罰款，以稅務局評定為準。',
  ]
    .filter(Boolean)
    .join('\n')
}
