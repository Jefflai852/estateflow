import { describe, expect, it } from 'vitest'
import { fields } from '@/core/admin/intake'
import { intakeLayout } from '@/core/admin/intake-layout'
import { services } from '@/modules/services'

const layoutOf = (service, path = '', options = {}) => intakeLayout({ service, path, ...options })

const COMMON_CHOICE_KEYS = [
  'en',
  'note',
  'time',
  'visitPreference',
  'block',
  'estate',
  'floor',
  'unit',
]

const WATER_LABELS = {
  address: '用水樓宇地址',
  date: '承接用水帳戶的生效日期',
  reading: '自行報讀水錶度數',
  billing: '接收帳單方式',
  applicationPhone: '聯絡電話號碼',
}

const HKE_LABELS = {
  applicationPhone: '客戶手提電話',
  agentPhone: '授權代表手提電話',
}

const CLP_AGENT_LABELS = {
  applicationPhone: '客戶手提電話',
  agentPhone: '代理手提電話',
}

const GAS_LABELS = { applicationPhone: '登記人電話號碼' }

const PLAIN_GROUPS = [
  ['申請人', ['zh', 'en']],
  ['聯絡資料', ['phone', 'applicationPhone', 'email', 'postal']],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'reading', 'billing']],
]

const HKE_GROUPS = [
  ['申請人', ['title', 'zh', 'en']],
  ['聯絡資料', ['phone', 'applicationPhone', 'homePhone', 'email', 'postal']],
  ['授權代辦時另填', ['agentPhone']],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'reading', 'billing']],
]

const CLP_AGENT_GROUPS = [
  ['申請人', ['zh', 'en']],
  ['聯絡資料', ['phone', 'applicationPhone', 'email', 'postal']],
  ['授權代辦時另填', ['agentEmail', 'agentPhone']],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'reading', 'billing']],
]

const GAS_GROUPS = [
  ['申請人', ['zh', 'en']],
  ['聯絡資料', ['phone', 'applicationPhone', 'email', 'postal']],
  ['授權代辦時另填', ['agentPhone']],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'reading', 'billing']],
]

const WATER_APPLICANT = ['title', 'surname', 'given', 'zh']
const WATER_CONTACT = ['phone', 'applicationPhone', 'email', 'postal']

const WATER_GROUPS = [
  ['申請人', WATER_APPLICANT],
  ['聯絡資料', WATER_CONTACT],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'meter', 'reading', 'billing', 'billEmail']],
]

const WATER_READING_GROUPS = [
  ['申請人', WATER_APPLICANT],
  ['聯絡資料', WATER_CONTACT],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'meter', 'reading', 'readOn', 'billing', 'billEmail']],
]

const WATER_FIRST_GROUPS = [
  ['申請人', WATER_APPLICANT],
  ['聯絡資料', WATER_CONTACT],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'billing', 'billEmail']],
]

const VARIANTS = {
  plain: { groups: PLAIN_GROUPS, labels: {}, readOnChoice: false },
  hke: { groups: HKE_GROUPS, labels: HKE_LABELS, readOnChoice: false },
  'clp-agent': { groups: CLP_AGENT_GROUPS, labels: CLP_AGENT_LABELS, readOnChoice: false },
  gas: { groups: GAS_GROUPS, labels: GAS_LABELS, readOnChoice: false },
  'gas-out': { groups: PLAIN_GROUPS, labels: GAS_LABELS, readOnChoice: false },
  water: { groups: WATER_GROUPS, labels: WATER_LABELS, readOnChoice: true },
  'water-reading': { groups: WATER_READING_GROUPS, labels: WATER_LABELS, readOnChoice: true },
  'water-first': { groups: WATER_FIRST_GROUPS, labels: WATER_LABELS, readOnChoice: false },
}

const ROUTES = {
  hke: { '': 'hke' },
  clp: { self: 'plain', agent: 'clp-agent', paper: 'plain', centre: 'plain' },
  water: {
    online: 'water',
    joint: 'water',
    closed: 'water',
    first: 'water-first',
    removed: 'water',
  },
  gas: { connected: 'gas', connect: 'gas' },
  hkeNew: { changed: 'plain', disconnected: 'plain' },
  hkeOut: { close: 'plain', transfer: 'plain' },
  clpOut: { member: 'plain', guest: 'plain' },
  waterOut: { close: 'plain', joint: 'plain' },
  gasOut: { keep: 'gas-out', remove: 'gas-out' },
}

const ROUTE_CASES = Object.entries(ROUTES).flatMap(([service, paths]) =>
  Object.entries(paths).map(([path, variant]) => ({ service, path, variant })),
)

function expectedChoiceKeys(variant) {
  const { groups, readOnChoice } = VARIANTS[variant]
  const keys = groups.flatMap(([, items]) => items)
  if (readOnChoice) keys.push('readOn')
  return [...new Set([...keys, ...COMMON_CHOICE_KEYS])]
}

function serviceKeys(layout) {
  return layout.groups.find(([title]) => title === '服務資料')[1]
}

function extraGroup(layout) {
  return layout.groups.find(([title]) => title === '授權代辦時另填')
}

describe('服務、途徑與欄位分組', () => {
  it('為 services 內每個服務及途徑聲明預期', () => {
    expect(Object.keys(ROUTES).sort()).toEqual(Object.keys(services).sort())
    for (const [service, routes] of Object.entries(ROUTES)) {
      const configured = Object.keys(services[service].paths || { '': true })
      expect(Object.keys(routes).sort()).toEqual(configured.sort())
    }
  })

  it.each(ROUTE_CASES)('$service $path 使用 $variant 分組、標籤及選項', (route) => {
    const { service, path, variant } = route
    const layout = layoutOf(service, path, {
      noMeter: Boolean(services[service].paths?.[path]?.noMeter),
    })
    const expected = VARIANTS[variant]
    const keys = expectedChoiceKeys(variant)

    expect(layout.groups).toEqual(expected.groups)
    expect(layout.labels).toEqual({ ...fields, ...expected.labels })
    expect(Object.keys(layout.choices)).toEqual(keys)
    for (const key of keys) expect(layout.choices[key]).toBe(layout.labels[key])
  })

  it('未選途徑時仍按服務本身決定佈局', () => {
    expect(layoutOf('clp').groups).toEqual(PLAIN_GROUPS)
    expect(layoutOf('water').groups).toEqual(WATER_GROUPS)
    expect(layoutOf('gas').groups).toEqual(GAS_GROUPS)
    expect(layoutOf('hke').groups).toEqual(HKE_GROUPS)
  })
})

describe('water 的讀錶日期與水錶欄位', () => {
  it('未報讀時不顯示讀錶日期欄，但選項仍可配對', () => {
    const layout = layoutOf('water', 'online')
    expect(serviceKeys(layout)).toEqual(['account', 'meter', 'reading', 'billing', 'billEmail'])
    expect(Object.keys(layout.choices)).toContain('readOn')
    expect(layout.choices.readOn).toBe('讀錶日期')
  })

  it('有讀數時把讀錶日期緊接在讀數之後，選項集合及標籤不變', () => {
    const withoutReading = layoutOf('water', 'online')
    const manualReading = layoutOf('water', 'online', { hasReading: true })
    const storedReading = layoutOf('water', 'joint', { hasReading: true })

    expect(serviceKeys(manualReading)).toEqual([
      'account',
      'meter',
      'reading',
      'readOn',
      'billing',
      'billEmail',
    ])
    expect(serviceKeys(storedReading)).toEqual(serviceKeys(manualReading))
    expect(Object.keys(manualReading.choices)).toEqual(expectedChoiceKeys('water-reading'))
    expect(Object.keys(storedReading.choices)).toEqual(expectedChoiceKeys('water-reading'))
    expect(Object.keys(manualReading.choices).sort()).toEqual(
      Object.keys(withoutReading.choices).sort(),
    )
    expect(manualReading.choices.readOn).toBe('讀錶日期')
  })

  it('首次供水 noMeter 不顯示也不提供水錶及讀錶日期，即使有讀數', () => {
    const layout = layoutOf('water', 'first', { noMeter: true, hasReading: true })
    expect(serviceKeys(layout)).toEqual(['account', 'billing', 'billEmail'])
    for (const key of ['meter', 'reading', 'readOn']) {
      expect(serviceKeys(layout)).not.toContain(key)
      expect(layout.choices).not.toHaveProperty(key)
    }
    expect(layout.choices.billEmail).toBe('收單電郵')
  })

  it('水務各途徑均使用水務標籤，noMeter 亦不影響標籤', () => {
    for (const path of ['online', 'joint', 'closed', 'first', 'removed']) {
      const layout = layoutOf('water', path, { noMeter: path === 'first' })
      expect(layout.labels).toEqual({ ...fields, ...WATER_LABELS })
      expect(layout.labels.address).toBe('用水樓宇地址')
      expect(layout.labels.date).toBe('承接用水帳戶的生效日期')
      expect(layout.labels.reading).toBe('自行報讀水錶度數')
      expect(layout.labels.billing).toBe('接收帳單方式')
      expect(layout.labels.applicationPhone).toBe('聯絡電話號碼')
    }
    expect(layoutOf('waterOut', 'close').labels).toEqual(fields)
  })
})

describe('clp 代辦途徑', () => {
  it('只有 agent 途徑加入代理電郵、代理電話及代理標籤', () => {
    const agent = layoutOf('clp', 'agent')
    expect(extraGroup(agent)).toEqual(['授權代辦時另填', ['agentEmail', 'agentPhone']])
    expect(agent.labels.applicationPhone).toBe('客戶手提電話')
    expect(agent.labels.agentPhone).toBe('代理手提電話')
    expect(agent.choices).toHaveProperty('agentEmail', '代辦人電郵')
    expect(agent.choices).toHaveProperty('agentPhone', '代理手提電話')

    for (const path of ['self', 'paper', 'centre']) {
      const layout = layoutOf('clp', path)
      expect(extraGroup(layout)).toBeUndefined()
      expect(layout.choices).not.toHaveProperty('agentEmail')
      expect(layout.choices).not.toHaveProperty('agentPhone')
      expect(layout.labels.applicationPhone).toBe('申請人聯絡電話')
      expect(layout.labels.agentPhone).toBe('代辦人電話')
    }
  })
})

describe('hke 港燈特例', () => {
  it('申請人、聯絡資料及授權代表欄位使用港燈專用規則', () => {
    const layout = layoutOf('hke')
    expect(layout.groups[0]).toEqual(['申請人', ['title', 'zh', 'en']])
    expect(layout.groups[1]).toEqual([
      '聯絡資料',
      ['phone', 'applicationPhone', 'homePhone', 'email', 'postal'],
    ])
    expect(extraGroup(layout)).toEqual(['授權代辦時另填', ['agentPhone']])
    expect(layout.labels.applicationPhone).toBe('客戶手提電話')
    expect(layout.labels.agentPhone).toBe('授權代表手提電話')
    expect(layout.choices).toHaveProperty('homePhone', '住宅／公司電話')
    expect(layout.choices).toHaveProperty('agentPhone', '授權代表手提電話')
    expect(layout.choices).not.toHaveProperty('agentEmail')
  })

  it('hkeNew 及 hkeOut 沿用通用分組和預設標籤', () => {
    for (const [service, path] of [
      ['hkeNew', 'changed'],
      ['hkeNew', 'disconnected'],
      ['hkeOut', 'close'],
      ['hkeOut', 'transfer'],
    ]) {
      const layout = layoutOf(service, path)
      expect(layout.groups).toEqual(PLAIN_GROUPS)
      expect(layout.labels).toEqual(fields)
      expect(layout.choices).not.toHaveProperty('homePhone')
    }
  })
})

describe('煤氣及煤氣終止的差異', () => {
  it('gas 兩個途徑都加入授權人電話欄，但不加入代辦電郵', () => {
    for (const path of ['connected', 'connect']) {
      const layout = layoutOf('gas', path)
      expect(extraGroup(layout)).toEqual(['授權代辦時另填', ['agentPhone']])
      expect(layout.labels.applicationPhone).toBe('登記人電話號碼')
      expect(layout.labels.agentPhone).toBe('代辦人電話')
      expect(layout.choices).toHaveProperty('agentPhone', '代辦人電話')
      expect(layout.choices).not.toHaveProperty('agentEmail')
    }
  })

  it('gasOut 只改登記人電話標籤，不加煤氣授權人欄', () => {
    for (const path of ['keep', 'remove']) {
      const layout = layoutOf('gasOut', path)
      expect(layout.groups).toEqual(PLAIN_GROUPS)
      expect(extraGroup(layout)).toBeUndefined()
      expect(layout.labels.applicationPhone).toBe('登記人電話號碼')
      expect(layout.choices).toHaveProperty('applicationPhone', '登記人電話號碼')
      expect(layout.choices).not.toHaveProperty('agentPhone')
    }
  })
})
