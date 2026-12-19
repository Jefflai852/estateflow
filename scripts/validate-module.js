import { readFileSync } from 'node:fs'
import Ajv from 'ajv'
const read = (path) =>
  JSON.parse(readFileSync(new URL('../src/' + path + '.json', import.meta.url), 'utf8'))
const ajv = new Ajv({ allErrors: true })
const validate = ajv.compile(read('schemas/module'))
export function validateModule() {
  for (const path of ['hke/transfer', 'water', 'gas']) {
    const config = {
      parties: read('modules/hke/transfer/parties'),
      checklist: read('modules/' + path + '/checklist'),
      messages: read('modules/' + path + '/messages'),
    }
    if (!validate(config)) throw new Error(path + ': ' + ajv.errorsText(validate.errors))
    const ids = config.checklist.map((row) => row.id)
    if (
      new Set(ids).size !== ids.length ||
      !ids.includes('date') ||
      ids.includes('verification') !== Boolean(config.messages.verification)
    )
      throw new Error('Inconsistent checklist: ' + path)
  }
}
