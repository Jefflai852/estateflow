export function normalizeName(value) {
  return value
    .normalize('NFC')
    .trim()
    .replace(/\s+/gu, ' ')
    .replace(/(\p{Script=Han}) (?=\p{Script=Han})/gu, '$1')
    .toUpperCase()
}
export function isName(value) {
  const line = value.trim()
  return line.length <= 100 && /\p{L}/u.test(line) && /^[\p{L}\p{M} ,.'’·-]+$/u.test(line)
}
