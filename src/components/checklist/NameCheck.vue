<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { isName, normalizeName } from '@/core/rules/name'
const emit = defineEmits(['mismatch'])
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
    !!text.value &&
    normalizeName(text.value) !== normalizeName(reference.value),
)
function flagMismatch() {
  if (!mismatch.value) return
  emit('mismatch')
  clear()
}
const message = computed(() => {
  if (!text.value || !reference.value) return ''
  if (!isName(reference.value)) return '請只輸入姓名。'
  return !mismatch.value ? '拼寫一致，請對照原件人工核實。' : '拼寫不同或辨識有誤，請逐字覆核。'
})
function clear() {
  job++
  worker?.terminate()
  worker = null
  text.value = reference.value = error.value = ''
  busy.value = false
}
onBeforeUnmount(clear)
async function read(input) {
  const file = input.files[0]
  input.value = ''
  if (!file) return
  const current = ++job
  text.value = error.value = ''
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  ) {
    error.value = '請選擇 5 MB 以內的 PNG、JPEG 或 WebP 姓名截圖。'
    return
  }
  busy.value = true
  let active
  try {
    const { createWorker, PSM } = await import('tesseract.js')
    if (current !== job) return
    const path = new URL('/ocr/', location.href).href
    active = await createWorker(lang.value, 1, {
      workerPath: path + 'worker.min.js',
      workerBlobURL: false,
      corePath: path + 'tesseract-core-lstm.wasm.js',
      langPath: path.slice(0, -1),
      cacheMethod: 'none',
      gzip: false,
      errorHandler: () => {},
    })
    if (current !== job) return
    worker = active
    await active.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE })
    const { data } = await active.recognize(file)
    if (current !== job) return
    if (!isName(data.text)) throw new Error('Invalid line')
    text.value = data.text.trim()
  } catch {
    if (current === job) error.value = '未能辨識單行姓名，請重新裁剪或改用人工核對。'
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
    <div class="stack py-3">
      <p class="notice">
        先取得同意，只選已裁剪的單行印刷姓名。切勿選整張證件。圖片只在本機辨識，收起工具即清除輸入及結果。
      </p>
      <label
        >辨識語言<select v-model="lang" :disabled="busy" @change="clear">
          <option value="eng">英文</option>
          <option value="chi_tra">繁體中文</option>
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
        >選擇姓名截圖<input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          :disabled="busy"
          @change="read($event.target)"
      /></label>
      <p role="status">{{ busy ? '正在本機辨識…' : error }}</p>
      <p v-if="text">
        辨識結果 <strong>{{ text }}</strong>
      </p>
      <p v-if="message" class="notice">{{ message }}</p>
      <button v-if="mismatch" class="btn secondary" @click="flagMismatch">
        人工確認不符，標記待補交
      </button>
      <button class="text-link" @click="clear">{{ busy ? '取消辨識' : '清除姓名及結果' }}</button>
    </div>
  </details>
</template>
<style scoped>
input {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  font-size: 16px;
}
p {
  overflow-wrap: anywhere;
}
</style>
