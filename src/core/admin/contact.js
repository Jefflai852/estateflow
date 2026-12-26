// 日常聯絡電話可包含海外區號。申請電話及代辦人電話另按機構和辦理途徑驗證，不能直接截取末八位。
// Only a local number or an explicit HK prefix can be used in a fixed +852 field.
const compact = (value) => value.replace(/[ -]/g, '')
function local(value) {
  return compact(value).match(/^(?:\+?852)?(\d{8})$/)?.[1] || ''
}
export function telephone(value) {
  return /^(?:\+?[1-9]\d{7,14}|\d{8})$/.test(compact(value))
}

export function contactGuide({ service, path }) {
  if (service === 'gas' || service === 'gasOut')
    return '煤氣網上登記人電話須填 8 位數字。外地電話可留作日常聯絡，只有外地號碼請致電 2880 6988。'
  if (service === 'clp') {
    if (path === 'agent')
      return '代交資料頁的手提電話可留空。填寫時限香港 8 位、4 至 9 字頭。雙方須用不同電郵，已填手機亦不能相同。客戶仍須親自完成驗證。'
    if (path === 'centre') return '請致電 2678 2678 或到客戶服務中心核實聯絡方式。'
    if (path === 'paper') return '紙本手提電話必填，外地號碼是否適用請致電 2678 2678。'
    return '中電 One 可用電郵登入。手機登入限香港 8 位，只有外地號碼請先致電 2678 2678 核實。'
  }
  if (service === 'hke')
    return '轉名客戶的外地電話須向港燈核實。物業代理以授權代表申請時另填手機，網上欄位限 8 至 18 位，不接受 2、3 字頭。'
  if (service === 'hkeOut') return '結戶聯絡電話欄接受 8 至 30 位數字。海外回電安排請向港燈核實。'
  if (service.startsWith('water'))
    return '水務署未列明接受的區號。只有外地電話請先致電 2824 5000 核實。'
  return '外地號碼請按申請途徑向機構核實。'
}

export function contactError(work, key, records) {
  const { service, path } = work
  const value = records[key]
  if (!value) return ''
  if (service === 'clp' && path === 'agent') {
    if (key === 'agentEmail' && records.email?.toLowerCase() === value.toLowerCase())
      return '代理與客戶須使用不同電郵。'
    if (key === 'agentPhone' || key === 'applicationPhone') {
      if (!/^[4-9]\d{7}$/.test(local(value)))
        return '中電代交限 +852、4 至 9 字頭共 8 位。可留空，外地號碼請改存日常聯絡。'
      if (key === 'agentPhone' && local(value) === local(records.applicationPhone || ''))
        return '代理與客戶的手機不可相同。'
    }
  }
  if (!['applicationPhone', 'agentPhone'].includes(key)) return ''
  if (service === 'gas' || service === 'gasOut')
    return local(value) ? '' : '煤氣網上申請限 8 位電話。請改存日常聯絡，勿截短號碼。'
  if (
    service === 'hke' &&
    key === 'agentPhone' &&
    !/^[^23]\d{7,17}$/.test(local(value) || compact(value).replace(/^\+/, ''))
  )
    return '授權代表手機須為 8 至 18 位，不能以 2 或 3 開始。'
  return ''
}
