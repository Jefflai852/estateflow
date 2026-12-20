<script setup>
import { ref, computed, onBeforeUnmount, shallowRef } from 'vue'
import { straighten } from '@/core/ocr/line'
import { reading, combine } from '@/core/ocr/candidates'
import NameCrop from './NameCrop.vue'
import { isName, normalizeName } from '@/core/rules/name'
const emit = defineEmits(['mismatch'])
const choices = ref([])
const manual = ref(false)
const revised = ref(false)
function editResult() {
  manual.value = true
  revised.value = true
  choices.value = []
}
function choose(index, value) {
  revised.value = true
  if (index < 0) text.value = value
  else {
    const chars = [...text.value]
    chars[index] = value
    text.value = chars.join('')
  }
}
const jobPhoto = ref(0)
const photo = shallowRef(null)
const reference = ref(''),
  text = ref(''),
  busy = ref(false),
  error = ref(''),
  lang = ref('eng')
let job = 0,
  worker
const mismatch = computed(
  () =>
    isName(reference.value) &&
    isName(text.value) &&
    normalizeName(text.value) !== normalizeName(reference.value),
)
function flagMismatch() {
  if (!mismatch.value) return
  emit('mismatch')
  clear()
}
const message = computed(() => {
  if (!text.value || !reference.value) return ''
  if (!isName(reference.value) || !isName(text.value)) return '請只輸入姓名。'
  return !mismatch.value ? '拼寫一致，請對照原件人工核實。' : '拼寫不同或辨識有誤，請逐字覆核。'
})
function clear() {
  photo.value = null
  job++
  worker?.terminate()
  worker = null
  invalidate()
  reference.value = ''
  busy.value = false
}
onBeforeUnmount(clear)
function invalidate() {
  choices.value = []
  manual.value = revised.value = false
  text.value = error.value = ''
}
function invalidPhoto() {
  photo.value = null
  error.value = '相片未能載入，請選用 15 MB 以內的 PNG、JPEG 或 WebP。'
}
function select(input) {
  const file = input.files[0]
  input.value = ''
  if (!file) return
  invalidate()
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > 15 * 1024 * 1024
  )
    return invalidPhoto()
  jobPhoto.value++
  photo.value = file
}
async function read(crop) {
  const current = ++job
  invalidate()
  busy.value = true
  let active
  try {
    const { createWorker, PSM } = await import('tesseract.js')
    if (current !== job) return
    const path = new URL('/ocr/', location.href).href
    // Language-load failures are reported via errorHandler even when
    // Tesseract's startup promise stays pending.
    active = await new Promise((resolve, reject) => {
      createWorker(lang.value === 'eng' ? 'eng' : 'chi_sim', 1, {
        workerPath: path + 'worker.min.js',
        workerBlobURL: false,
        corePath: path + 'tesseract-core-lstm.wasm.js',
        langPath: path.slice(0, -1),
        cacheMethod: 'none',
        gzip: false,
        errorHandler: reject,
      }).then(resolve, reject)
    })
    if (current !== job) return
    worker = active
    const corrected = straighten(crop)
    const chinese = lang.value !== 'eng'
    const readings = []
    const images = corrected ? [corrected, crop] : [crop]
    if (chinese && corrected && corrected.height > 90) {
      const small = document.createElement('canvas')
      small.height = 68
      small.width = Math.round((corrected.width * small.height) / corrected.height)
      small.getContext('2d').drawImage(corrected, 0, 0, small.width, small.height)
      images.unshift(small)
    }
    for (let pass = 0; pass < (chinese ? 2 : 1); pass++) {
      if (pass) await active.reinitialize('chi_tra')
      if (current !== job) return
      await active.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE })
      if (current !== job) return
      let best = null
      for (const image of images) {
        const { data } = await active.recognize(image, {}, { text: true, blocks: chinese })
        if (current !== job) return
        const result = reading(data)
        if (result && (!best || result.confidence > best.confidence)) best = result
        if (best?.confidence >= 90) break
      }
      readings.push(best)
    }
    const combined = combine(readings)
    text.value = combined.text
    choices.value = combined.choices
    if (!text.value)
      error.value = '未讀到單行姓名。請確認語言，縮窄範圍避開信封邊線及其他文字，再試一次。'
  } catch {
    if (current === job)
      error.value = active
        ? '本機辨識中斷，請重試。'
        : '本機 OCR 引擎或語言檔未能載入，請重新開啟應用程式。'
  } finally {
    if (active) await active.terminate()
    if (current === job) {
      worker = null
      busy.value = false
    }
  }
}
</script>
<template>
  <details @toggle="!$event.target.open && clear()">
    <summary class="text-link cursor-pointer">本機 OCR 姓名核對</summary>
    <div class="stack py-3 private">
      <p class="notice">
        先取得同意，選相後裁剪出單行印刷姓名。避免選用完整證件。相片只在本機處理，收起工具即清除相片、輸入及結果。
      </p>
      <label
        >辨識語言<select v-model="lang" :disabled="busy" @change="invalidate">
          <option value="eng">英文</option>
          <option value="zh">中文（繁簡混合）</option>
        </select></label
      >
      <label
        >待核對姓名<input
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          maxlength="100"
          v-model="reference"
      /></label>
      <label
        >選擇相片（最多 15 MB）<input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          :disabled="busy"
          @change="select($event.target)"
      /></label>
      <NameCrop
        v-if="photo"
        :key="jobPhoto"
        :file="photo"
        :busy="busy"
        @recognize="read"
        @changed="invalidate"
        @invalid="invalidPhoto"
      />
      <p role="status">{{ busy ? '正在本機辨識…' : error }}</p>
      <label v-if="manual"
        >人手修正姓名<input v-model="text" maxlength="100" autocomplete="off" spellcheck="false"
      /></label>
      <p v-else-if="text">
        {{ revised ? '選字結果' : '辨識結果' }} <strong>{{ text }}</strong>
      </p>
      <div v-if="choices.length" class="stack">
        <p>兩次辨識有差異，請對照原件選字。</p>
        <div v-for="item in choices" :key="item.index" class="flex flex-wrap items-center gap-2">
          <span>{{ item.index < 0 ? '姓名' : '第 ' + (item.index + 1) + ' 字' }}</span>
          <button
            v-for="option in item.options"
            :key="option"
            class="btn secondary"
            :aria-pressed="(item.index < 0 ? text : [...text][item.index]) === option"
            @click="choose(item.index, option)"
          >
            {{ option }}
          </button>
        </div>
      </div>
      <button class="text-link" v-if="!manual && (text || (photo && error))" @click="editResult">
        人手修正姓名
      </button>
      <p v-if="message" class="notice">{{ message }}</p>
      <button v-if="mismatch" class="btn secondary" @click="flagMismatch">
        人工確認不符，標記待補交
      </button>
      <button class="text-link" @click="clear">{{ busy ? '取消辨識' : '清除姓名及結果' }}</button>
    </div>
  </details>
</template>
<style scoped>
@media print {
  .private {
    display: none !important;
  }
}
input {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  font-size: 16px;
}
button[aria-pressed='true'] {
  outline: 3px solid var(--teal);
  outline-offset: -3px;
  font-weight: 750;
}
p {
  overflow-wrap: anywhere;
}
</style>
