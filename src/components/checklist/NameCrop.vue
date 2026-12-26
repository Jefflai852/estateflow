<script setup>
// 姓名與賬單共用的裁剪介面。這裏處理相片操作，座標限制和畫布輸出見 core/ocr/crop.js。
import { onBeforeUnmount, onMounted, ref, watch, computed } from 'vue'
import { RotateCw } from '@lucide/vue'
import { initialBox, orientedSize, drawRegion, dragBox, clamp } from '@/core/ocr/crop'
const props = defineProps({
  target: { type: String, default: '姓名' },
  file: { type: File, required: true },
  busy: Boolean,
})
const emit = defineEmits(['recognize', 'changed', 'invalid'])
const full = { left: 0, right: 1, top: 0, bottom: 1 }
const zoom = ref(1)

let pinch
function distance([a, b]) {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
function beginPinch(event) {
  if (event.touches.length !== 2) return
  drag = null
  pinch = distance(event.touches) / zoom.value
}
function scalePhoto(event) {
  if (!pinch || event.touches.length !== 2) return
  event.preventDefault()
  zoom.value = clamp(distance(event.touches) / pinch, 1, 3)
}
const frameWidth = ref('100%')
const photo = ref(),
  sample = ref(),
  box = ref({ ...full }),
  ready = ref(false),
  enhance = ref(true)
let image,
  turns = 0,
  drag,
  disposed = false
const edges = { left: '左', right: '右', top: '上', bottom: '下' }
const style = computed(() => ({
  left: box.value.left * 100 + '%',
  top: box.value.top * 100 + '%',
  width: (box.value.right - box.value.left) * 100 + '%',
  height: (box.value.bottom - box.value.top) * 100 + '%',
}))
function reset() {
  zoom.value = 1
  const { width, height } = orientedSize(image, turns)
  frameWidth.value = Math.min((55 * width) / height, 5000) + 'vh'
  drawRegion(photo.value, image, turns, full, true)
  box.value = initialBox(width, height)
}
function rotate() {
  turns = (turns + 1) % 4
  reset()
}
watch([box, enhance], () => {
  if (!image || disposed) return
  emit('changed')
  drawRegion(sample.value, image, turns, box.value, false, enhance.value)
})
onMounted(async () => {
  try {
    image = await createImageBitmap(props.file)
    if (disposed) {
      image.close()
      return
    }
    reset()
    ready.value = true
  } catch {
    if (!disposed) emit('invalid')
  }
})
onBeforeUnmount(() => {
  disposed = true
  image?.close()
  photo.value.width = sample.value.width = 0
})
function start(e) {
  if (props.busy || !e.isPrimary || e.button !== 0) return
  const { width, height } = photo.value.getBoundingClientRect()
  e.currentTarget.setPointerCapture(e.pointerId)
  drag = {
    x: e.clientX,
    y: e.clientY,
    width,
    height,
    handle: e.target.dataset.handle || 'move',
    box: box.value,
    id: e.pointerId,
  }
}
function move(e) {
  if (!drag || drag.id !== e.pointerId || props.busy) return
  box.value = dragBox(
    drag.box,
    drag.handle,
    (e.clientX - drag.x) / drag.width,
    (e.clientY - drag.y) / drag.height,
  )
}
function adjust(key, value) {
  const b = box.value
  const ranges = {
    left: [0, b.right - 0.04],
    right: [b.left + 0.04, 1],
    top: [0, b.bottom - 0.02],
    bottom: [b.top + 0.02, 1],
  }
  box.value = { ...b, [key]: clamp(Number(value), ...ranges[key]) }
}
</script>
<template>
  <div class="stack crop">
    <p v-if="!ready" role="status">正在載入相片…</p>
    <div class="stack" v-show="ready">
      <p>拖動框內移位，拉動角點調整大小。只框一行{{ target }}，避免其他文字入框。</p>
      <div
        class="zoom-window"
        @touchstart="beginPinch"
        @touchmove="scalePhoto"
        @touchend="pinch = null"
        @touchcancel="pinch = null"
      >
        <div class="frame" :style="{ width: 'calc(min(100%, ' + frameWidth + ') * ' + zoom + ')' }">
          <canvas ref="photo" aria-label="原相片" />
          <div
            class="selection"
            :style="style"
            @pointerdown="start"
            @pointermove="move"
            @lostpointercapture="drag = null"
          >
            <span
              v-for="handle in ['nw', 'ne', 'sw', 'se']"
              :key="handle"
              :data-handle="handle"
              :class="handle"
            ></span>
          </div>
        </div>
      </div>
      <div class="flex justify-between items-center">
        <button class="text-link" :disabled="zoom <= 1" @click="zoom = Math.max(1, zoom - 0.5)">
          縮小相片
        </button>
        <span>{{ Math.round(zoom * 100) }}%</span>
        <button class="text-link" :disabled="zoom >= 3" @click="zoom = Math.min(3, zoom + 0.5)">
          放大相片
        </button>
      </div>
      <div class="flex flex-wrap justify-between gap-2">
        <button class="text-link" :disabled="busy" @click="rotate">
          <RotateCw :size="16" />旋轉 90°
        </button>
        <button class="text-link" :disabled="busy" @click="reset">重設裁剪框</button>
      </div>
      <details>
        <summary class="cursor-pointer">微調裁剪範圍</summary>
        <label v-for="(name, key) in edges" :key="key"
          >{{ name }}邊界
          <input
            type="range"
            min="0"
            max="1"
            step=".001"
            :disabled="busy"
            :value="box[key]"
            @input="adjust(key, $event.target.value)"
          />
        </label>
      </details>
      <div class="flex justify-between items-center gap-2">
        <strong>裁剪預覽</strong>
        <label class="check"
          ><input type="checkbox" v-model="enhance" :disabled="busy" />文字增強</label
        >
      </div>
      <canvas ref="sample" class="sample" :aria-label="'交給 OCR 的' + target + '範圍'" />
      <button class="btn" :disabled="busy" @click="emit('recognize', sample)">
        辨識框內{{ target }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.zoom-window {
  width: 100%;
  min-width: 0;
  max-height: 55vh;
  overflow: auto;
  touch-action: pan-x pan-y;
}
.frame {
  position: relative;
  margin-inline: auto;
  overflow: hidden;
  border-radius: 8px;
  line-height: 0;
}
canvas {
  display: block;
  max-width: 100%;
  height: auto;
}
.frame canvas {
  width: 100%;
}
.selection {
  position: absolute;
  touch-action: none;
  cursor: move;
  user-select: none;
  box-shadow:
    0 0 0 200vmax #07162299,
    inset 0 0 0 2px #02ac96;
}
.selection span {
  position: absolute;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  transform: translate(-50%, -50%);
}
.selection span::after {
  content: '';
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #047467;
  border: 2px solid white;
  box-shadow: 0 1px 4px #0007;
}
.nw,
.sw {
  left: 0;
}
.ne,
.se {
  left: 100%;
}
.nw,
.ne {
  top: 0;
}
.sw,
.se {
  top: 100%;
}
.nw,
.se {
  cursor: nwse-resize;
}
.ne,
.sw {
  cursor: nesw-resize;
}
.sample {
  align-self: center;
  max-height: 160px;
  border: 1px solid var(--line);
  border-radius: 6px;
}
input[type='range'] {
  display: block;
  width: 100%;
  height: 40px;
  accent-color: var(--teal);
}
@media print {
  .crop {
    display: none !important;
  }
}
</style>
