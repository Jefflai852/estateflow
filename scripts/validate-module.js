import { readFileSync } from 'node:fs'
import Ajv from 'ajv'

const read = (path) =>
  JSON.parse(readFileSync(new URL('../src/' + path + '.json', import.meta.url), 'utf8'))
const ajv = new Ajv({ allErrors: true })
const validate = ajv.compile(read('schemas/module'))

export function validateModule() {
  const config = Object.fromEntries(
    ['checklist', 'messages', 'parties'].map((key) => [key, read('modules/hke/transfer/' + key)]),
  )
  if (!validate(config)) throw new Error(ajv.errorsText(validate.errors))
  const ids = config.checklist.map((row) => row.id)
  if (new Set(ids).size !== ids.length) throw new Error('Duplicated checklist ID')
}
