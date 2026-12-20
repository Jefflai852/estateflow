import { expect, it } from 'vitest'
import { combine, reading } from '@/core/ocr/candidates'
import { normalizeName } from '@/core/rules/name'

function sample(text, confidence, scores) {
  const symbols = [...text].map((text, i) => ({ text, confidence: scores[i] }))
  return reading({
    text,
    confidence,
    blocks: [{ paragraphs: [{ lines: [{ words: [{ symbols }] }] }] }],
  })
}

it('keeps the best individual glyphs and offers alternatives for mixed script names', () => {
  const result = combine([sample('陈伟', 85, [73, 97]), sample('陳偉', 89, [98, 80])])
  expect(result.text).toBe('陳伟')
  expect(result.choices).toEqual([
    { index: 0, options: ['陳', '陈'] },
    { index: 1, options: ['偉', '伟'] },
  ])
  expect(normalizeName(result.text)).not.toBe(normalizeName('陳偉'))
})
it('never splices different length names or returns numeric noise', () => {
  expect(combine([reading({ text: '000' }), null]).text).toBe('')
  const result = combine([sample('陳文', 92, [99, 85]), sample('陈大文', 75, [70, 79, 76])])
  expect(result.choices).toEqual([{ index: -1, options: ['陳文', '陈大文'] }])
})
