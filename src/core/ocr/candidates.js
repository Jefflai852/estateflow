// 整行信心較高的結果作起點。兩個中文結果字數相同才逐字比對，無法對齊則交由使用者選整行。
import { isName, normalizeName } from '../rules/name'

export function reading(data) {
  if (!isName(data.text)) return null
  const text = data.text.trim()
  const symbols = (data.blocks ?? [])
    .flatMap((b) => b.paragraphs)
    .flatMap((p) => p.lines)
    .flatMap((l) => l.words)
    .flatMap((w) => w.symbols)
  const chars = symbols.filter((s) => s.text.trim())
  return {
    text,
    confidence: data.confidence,
    chars: chars.map((s) => s.text).join('') === normalizeName(text) ? chars : [],
  }
}

// Compare only equal-length Han readings. Never use the reference as an OCR hint.
export function combine(readings) {
  const [best, other] = readings.filter(Boolean).sort((a, b) => b.confidence - a.confidence)
  if (!best) return { text: '', choices: [] }
  if (!other || normalizeName(best.text) === normalizeName(other.text))
    return { text: best.text, choices: [] }
  const a = normalizeName(best.text),
    b = normalizeName(other.text)
  if (!/^\p{Script=Han}+$/u.test(a + b) || [...a].length !== [...b].length)
    return { text: best.text, choices: [{ index: -1, options: [best.text, other.text] }] }
  const result = [...a],
    second = [...b],
    choices = []
  for (const [index, char] of result.entries()) {
    if (char === second[index]) continue
    if (other.chars[index]?.confidence > best.chars[index]?.confidence)
      result[index] = second[index]
    choices.push({ index, options: [char, second[index]] })
  }
  return { text: result.join(''), choices }
}
