import Ajv from 'ajv'
import { services } from '../src/modules/services.js'
import { parties } from '../src/modules/shared/index.js'
import schema from '../src/schemas/module.json' with { type: 'json' }

const ajv = new Ajv({ allErrors: true })
const validate = ajv.compile(schema)

// 建置時先驗證資料格式，再檢查跨欄位關係，例如每個辦理途徑都要有相應清單項目。
export function validateModule(registry = services) {
  for (const [service, { checklist, messages, paths }] of Object.entries(registry)) {
    if (!validate({ parties, checklist, messages }))
      throw new Error(service + ': ' + ajv.errorsText(validate.errors))
    const ids = new Set(checklist.map((row) => row.id))
    if (
      ids.size !== checklist.length ||
      !checklist.some((row) => row.id === 'date' && row.required && !row.path) ||
      ids.has('verification') !== Boolean(messages.verification)
    )
      throw new Error('Inconsistent checklist: ' + service)
    const used = new Set(checklist.map((row) => row.path).filter(Boolean))
    for (const path of new Set([...used, ...Object.keys(paths ?? {})])) {
      if (!used.has(path) || !paths?.[path]?.label || !paths[path].hint)
        throw new Error('Invalid service path: ' + service + '/' + path)
    }
  }
}
