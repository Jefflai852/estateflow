import { expect, it } from 'vitest'
import { initialBox, dragBox, orientedSize } from '@/core/ocr/crop'
const box = { left: 0.2, top: 0.25, right: 0.8, bottom: 0.75 }
it('moves the selection within the photo without resizing it', () => {
  const moved = dragBox(box, 'move', -4, 5)
  expect(moved.left).toBe(0)
  expect(moved.right).toBeCloseTo(0.6)
  expect(moved.bottom).toBe(1)
  expect(moved.top).toBe(0.5)
})
it('clamps the corners and prevents inverted regions', () => {
  const moved = dragBox(box, 'se', -3, -3)
  expect(moved.right).toBeCloseTo(0.24)
  expect(moved.bottom).toBeCloseTo(0.27)
  expect(dragBox(box, 'nw', -3, -3)).toEqual({ ...box, left: 0, top: 0 })
})
it('preserves a pre-cropped strip and uses the rotated dimensions', () => {
  expect(initialBox(500, 100)).toEqual({ left: 0, top: 0, right: 1, bottom: 1 })
  expect(orientedSize({ width: 100, height: 500 }, 1)).toEqual({ width: 500, height: 100 })
})
