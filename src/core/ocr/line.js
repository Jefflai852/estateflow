// 估算單行文字的位置與傾斜角度，讓辨識元件可比較校正圖與原裁剪圖。
// Project the ink onto rows. A level line of print has the sharpest peaks.
export function locateLine(xs, ys, width, height) {
  if (xs.length < 20 || xs.length > width * height * 0.4) return null
  const offset = Math.ceil(width * 0.22)
  let best = 0,
    line
  // 逐個角度試算墨點落在哪一行。行內墨點越集中，平方和越大，越可能是文字水平的角度。
  for (let degrees = -12; degrees <= 12; degrees++) {
    const slope = Math.tan((degrees * Math.PI) / 180)
    const rows = new Uint16Array(height + 2 * offset)
    for (let i = 0; i < xs.length; i++) rows[offset + ys[i] - Math.round(xs[i] * slope)]++
    let score = 0
    for (const n of rows) score += n * n
    if (score <= best) continue
    best = score
    line = { rows, slope }
  }
  const { rows, slope } = line
  const peak = Math.max(...rows)
  const min = Math.max(3, peak * 0.09)
  // Ignore isolated border pixels. Prefer the band with the most ink.
  let mass = 0,
    top = 0,
    bottom = 0
  for (let i = 0; i < rows.length;) {
    if (rows[i] < min) {
      i++
      continue
    }
    const start = i
    let sum = 0
    while (rows[i] >= min) sum += rows[i++]
    if (sum > mass) {
      mass = sum
      top = start
      bottom = i
    }
  }
  const size = bottom - top
  if (size < 7 || mass < xs.length * 0.45) return null
  return { slope, top: top - offset, bottom: bottom - offset }
}

export function straighten(crop) {
  const { width, height } = crop
  const pixels = crop.getContext('2d').getImageData(0, 0, width, height).data
  const xs = [],
    ys = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      if (pixels[i] + pixels[i + 1] + pixels[i + 2] < 3 * 128) {
        xs.push(x)
        ys.push(y)
      }
    }
  }
  const line = locateLine(xs, ys, width, height)
  if (!line) return null
  const { top, bottom, slope } = line
  const h = bottom - top
  // A slanted window edge extends far beyond the name band. Mask only
  // isolated outer strips, separated from the letters by a large gap.
  const ink = new Uint16Array(width)
  for (let i = 0; i < xs.length; i++) {
    const y = ys[i] - Math.round(slope * xs[i])
    if (y >= top - 4 && y < bottom + 4) ink[xs[i]]++
  }
  function margin(reverse) {
    let first = -1,
      last = -1
    for (let x = 0; x < width; x++) {
      if (!ink[reverse ? width - 1 - x : x]) continue
      if (first === -1) first = x
      if (last !== -1 && x - last > 2 * h && last < width * 0.15 && last - first < h / 2) {
        const extendsOutside = ys.some((y, i) => {
          const col = reverse ? width - 1 - xs[i] : xs[i]
          const row = y - Math.round(slope * xs[i])
          return col <= last + h / 2 && (row < top - h || row > bottom + h)
        })
        if (extendsOutside) return last + 3
      }
      last = x
    }
    return 0
  }
  const left = margin(false),
    right = margin(true)
  const out = document.createElement('canvas')
  out.width = width
  out.height = h + 32
  const ctx = out.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, width, out.height)
  ctx.beginPath()
  ctx.rect(left, 12, width - left - right, h + 8)
  ctx.clip()
  ctx.transform(1, -slope, 0, 1, 0, 16 - top)
  ctx.drawImage(crop, 0, 0)
  return out
}
