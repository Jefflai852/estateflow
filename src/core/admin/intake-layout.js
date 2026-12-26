// 從服務與申請情況推算填表分組、顯示名稱和配對選項。例如首次供水未裝錶時隱藏讀數。
import { fields } from './intake'

export function intakeLayout({ service, path = '', noMeter = false, hasReading = false } = {}) {
  const water = service === 'water'
  const agent = service === 'clp' && path === 'agent'
  const hke = service === 'hke'
  const gas = service === 'gas'
  const groups = [
    [
      '申請人',
      water ? ['title', 'surname', 'given', 'zh'] : [...(hke ? ['title'] : []), 'zh', 'en'],
    ],
    ['聯絡資料', ['phone', 'applicationPhone', ...(hke ? ['homePhone'] : []), 'email', 'postal']],
    ...(agent || hke || gas
      ? [['授權代辦時另填', agent ? ['agentEmail', 'agentPhone'] : ['agentPhone']]]
      : []),
    ['物業及生效日', ['address', 'date']],
    [
      '服務資料',
      [
        'account',
        ...(noMeter
          ? []
          : water
            ? ['meter', 'reading', ...(hasReading ? ['readOn'] : [])]
            : ['reading']),
        'billing',
        ...(water ? ['billEmail'] : []),
      ],
    ],
  ]
  const labels = {
    ...fields,
    ...(water
      ? {
          address: '用水樓宇地址',
          date: '承接用水帳戶的生效日期',
          reading: '自行報讀水錶度數',
          billing: '接收帳單方式',
          applicationPhone: '聯絡電話號碼',
        }
      : {}),
    ...(gas || service === 'gasOut' ? { applicationPhone: '登記人電話號碼' } : {}),
    ...(hke || agent
      ? {
          applicationPhone: '客戶手提電話',
          agentPhone: hke ? '授權代表手提電話' : '代理手提電話',
        }
      : {}),
  }
  const keys = new Set([
    ...groups.flatMap(([, items]) => items),
    ...(water && !noMeter ? ['readOn'] : []),
    'en',
    'note',
    'time',
    'visitPreference',
    'block',
    'estate',
    'floor',
    'unit',
  ])
  const choices = Object.fromEntries([...keys].map((key) => [key, labels[key]]))
  return { groups, labels, choices }
}
