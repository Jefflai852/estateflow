import { expect, it } from 'vitest'
import { locateLine } from '@/core/ocr/line'

it('leaves blank and over-dark crops alone', () => {
  expect(locateLine([], [], 50, 50)).toBeNull()
  const dark = Array.from({ length: 1500 }, () => 0)
  expect(locateLine(dark, dark, 50, 50)).toBeNull()
})

it.each([-8, 0, 5])('isolates the main print at %i degrees below clipped ink', (degrees) => {
  const slope = Math.tan((degrees * Math.PI) / 180)
  const xs = [],
    ys = []
  for (let x = 10; x < 160; x++) {
    if (x % 9 > 3) continue
    xs.push(x)
    ys.push(1)
    for (let y = 40; y < 56; y++) {
      xs.push(x)
      ys.push(y + Math.round(x * slope))
    }
  }
  expect(locateLine(xs, ys, 180, 90)).toEqual({ slope, top: 40, bottom: 56 })
})
