import { expect, it } from 'vitest'
import { services } from '@/modules/services'
import { validateModule } from '../../scripts/validate-module'

it('validates every registered service and rejects missing and unknown paths', () => {
  expect(() => validateModule()).not.toThrow()
  const water = structuredClone(services.water)
  delete water.paths.online
  expect(() => validateModule({ water })).toThrow(/online/)
  expect(() =>
    validateModule({ gas: { ...services.gas, paths: { ...services.gas.paths, extra: {} } } }),
  ).toThrow(/extra/)
})
