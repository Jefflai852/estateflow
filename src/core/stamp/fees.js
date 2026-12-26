// 簽約費用以港仙整數計算。先扣除已付訂金，再按分攤方式算出雙方金額，最後按收件人挑選摘要欄位。
import { money } from './lease'

export function cents(input) {
  const raw = String(input).trim()
  if (!/^(?:\d{1,10}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,2})?$/.test(raw)) return null
  const [units, decimals = ''] = raw.replaceAll(',', '').split('.')
  return Number(units) * 100 + Number(decimals.padEnd(2, '0'))
}
export function settlement(form, stamp) {
  const { deposit, advance, tenantFee, ownerFee, paid } = Object.fromEntries(
    ['deposit', 'advance', 'tenantFee', 'ownerFee', 'paid'].map((k) => [k, cents(form[k])]),
  )
  if ([deposit, advance, tenantFee, ownerFee, paid].includes(null))
    return { error: '請填妥各項港元金額，沒有請填 0，最多兩位小數。' }
  if (form.linked && stamp.error) return { error: '請先完成釐印費計算，或改為自行輸入。' }
  const duty = form.linked ? stamp.total * 100 : cents(form.duty)
  if (duty === null || !['equal', 'tenant', 'owner'].includes(form.share))
    return { error: '請確認釐印費及分攤方式。' }
  // 平分出現單數港仙時，租客份額向上取整，業主取餘額，兩者相加必須等於原稅款。
  const tenant = form.share === 'equal' ? Math.ceil(duty / 2) : form.share === 'tenant' ? duty : 0
  const owner = duty - tenant
  const balance = deposit + advance - paid
  if (balance < 0) return { error: '已付訂金不能超過按金及上期合計。' }
  return {
    deposit,
    advance,
    paid,
    balance,
    tenantFee,
    ownerFee,
    tenant,
    owner,
    tenantDue: balance + tenantFee + tenant,
    ownerDue: ownerFee + owner,
  }
}
export function feeSummary(r, recipient) {
  if (r.error) return ''
  const rows = [
    '租務簽約費用預算（港元）',
    ['按金', r.deposit],
    ['上期租金', r.advance],
    ['已付訂金（扣減）', r.paid],
    ['尚付業主', r.balance],
  ]
  if (recipient !== 'p2')
    rows.push(['租客佣金', r.tenantFee], ['租客釐印費', r.tenant], ['租客尚付合計', r.tenantDue])
  if (recipient !== 'p1')
    rows.push(['業主佣金', r.ownerFee], ['業主釐印費', r.owner], ['業主另付合計', r.ownerDue])
  return (
    rows.map((row) => (Array.isArray(row) ? row[0] + '　' + money(row[1] / 100) : row)).join('\n') +
    '\n實際金額及分攤以雙方協議為準。'
  )
}
