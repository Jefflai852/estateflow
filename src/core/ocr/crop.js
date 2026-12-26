// 裁剪框座標以旋轉後的圖片寬高比例表示，範圍為 0 至 1。輸出到畫布時才換算像素。
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}
export function initialBox(width, height) {
  if (width >= 3 * height) return { left: 0, top: 0, right: 1, bottom: 1 }
  const half = Math.min(0.3, (0.1 * width) / height)
  return { left: 0.06, right: 0.94, top: 0.5 - half, bottom: 0.5 + half }
}
export function dragBox(box, handle, dx, dy) {
  const { left, right, top, bottom } = box
  if (handle === 'move') {
    const x = clamp(dx, -left, 1 - right),
      y = clamp(dy, -top, 1 - bottom)
    return { left: left + x, right: right + x, top: top + y, bottom: bottom + y }
  }
  const result = { ...box }
  if (handle.includes('w')) result.left = clamp(left + dx, 0, right - 0.04)
  if (handle.includes('e')) result.right = clamp(right + dx, left + 0.04, 1)
  if (handle.includes('n')) result.top = clamp(top + dy, 0, bottom - 0.02)
  if (handle.includes('s')) result.bottom = clamp(bottom + dy, top + 0.02, 1)
  return result
}
export function orientedSize(image, turns) {
  return turns % 2
    ? { width: image.height, height: image.width }
    : { width: image.width, height: image.height }
}
// The overlay uses fractions of the rotated image, independent of device pixel ratio.
export function drawRegion(canvas, image, turns, box, preview = false, enhance = false) {
  const { width, height } = orientedSize(image, turns)
  const w = width * (box.right - box.left),
    h = height * (box.bottom - box.top)
  const scale = preview ? Math.min(1, 1000 / w, 1300 / h) : Math.min(4, 1800 / w, 144 / h)
  const pad = preview ? 0 : 16
  const cw = Math.max(1, Math.round(w * scale)),
    ch = Math.max(1, Math.round(h * scale))
  canvas.width = cw + pad * 2
  canvas.height = ch + pad * 2
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.beginPath()
  ctx.rect(pad, pad, cw, ch)
  ctx.clip()
  ctx.translate(pad, pad)
  ctx.scale(cw / w, ch / h)
  ctx.translate(width * (0.5 - box.left), height * (0.5 - box.top))
  ctx.rotate((turns * Math.PI) / 2)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, -image.width / 2, -image.height / 2)
  ctx.restore()
  if (enhance) {
    const region = ctx.getImageData(pad, pad, cw, ch)
    const data = region.data
    const histogram = new Uint32Array(256)
    for (let i = 0; i < data.length; i += 4) {
      const grey = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
      data[i] = grey
      histogram[grey]++
    }
    // Stretch the central 98% of the grey levels to improve low-contrast photos.
    const limit = cw * ch * 0.01
    let low = 0,
      high = 255,
      count = 0
    while (low < 255 && (count += histogram[low]) < limit) low++
    count = 0
    while (high > 0 && (count += histogram[high]) < limit) high--
    for (let i = 0; i < data.length; i += 4) {
      const value = high - low > 12 ? ((data[i] - low) * 255) / (high - low) : data[i]
      data[i] = data[i + 1] = data[i + 2] = value
    }
    ctx.putImageData(region, pad, pad)
  }
}
