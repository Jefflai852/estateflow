<script setup>
// 按所選欄位載入語言模型，辨識裁剪後的單行資料，再送到收集預覽供人工確認。
import { ref, shallowRef, onBeforeUnmount } from 'vue'
import NameCrop from '../checklist/NameCrop.vue'
import { useTransfer } from '@/stores/transfer'
import { fields } from '@/core/admin/intake'
import { localWorker } from '@/core/ocr/worker'
import { straighten } from '@/core/ocr/line'
const store = useTransfer()
const emit = defineEmits(['add'])
const field = ref('account'),
  file = shallowRef(null),
  busy = ref(false),
  error = ref('')
let worker,
  disposed = false
onBeforeUnmount(() => {
  disposed = true
  worker?.terminate()
})
function invalid() {
  file.value = null
  error.value = '請選用 15 MB 以內的 JPEG、PNG 或 WebP 相片。'
}
function select(input) {
  const image = input.files[0]
  input.value = ''
  if (!image) return
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(image.type) ||
    image.size > 15 * 1024 * 1024
  )
    return invalid()
  file.value = image
  error.value = ''
}
async function scan(canvas) {
  const key = field.value
  busy.value = true
  error.value = ''
  try {
    const { createWorker, PSM } = await import('tesseract.js')
    if (disposed) return
    worker = await localWorker(
      createWorker,
      key === 'zh' ? 'chi_tra+chi_sim' : key === 'address' ? 'chi_tra+chi_sim+eng' : 'eng',
    )
    if (disposed) return
    const params = { tessedit_pageseg_mode: PSM.SINGLE_LINE }
    if (key === 'reading') params.tessedit_char_whitelist = '0123456789.'
    await worker.setParameters(params)
    const { data } = await worker.recognize(straighten(canvas) || canvas)
    if (disposed) return
    const value = data.text
      .trim()
      .replace(/\s+/gu, key === 'reading' ? '' : ' ')
      .replace(/(\p{Script=Han}) (?=\p{Script=Han})/gu, '$1')
    if (!value) error.value = '未讀到文字，請調整裁剪範圍。'
    else {
      emit('add', key, value)
      if (data.confidence < 80) error.value = '辨識信心偏低，請對照原圖逐字核實。'
    }
  } catch {
    error.value = '本機辨識失敗，請重試或手動輸入。'
  } finally {
    worker?.terminate()
    worker = null
    busy.value = false
  }
}
</script>
<template>
  <div class="stack">
    <label
      >相片欄位<select v-model="field" :disabled="busy" @change="error = ''">
        <option
          v-for="key in [
            'account',
            ...(store.work.service === 'water' && !store.pathInfo?.noMeter ? ['meter'] : []),
            'address',
            'zh',
            'en',
            ...(store.pathInfo?.noMeter ? [] : ['reading']),
            'email',
          ]"
          :key="key"
          :value="key"
        >
          {{ fields[key] }}
        </option>
      </select></label
    >
    <label
      >選擇賬單或錶面相片<input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        :disabled="busy"
        @change="select($event.target)"
    /></label>
    <label class="text-link" v-if="!busy"
      >即時拍攝<input
        class="sr-only"
        type="file"
        accept="image/*"
        capture="environment"
        @change="select($event.target)"
    /></label>
    <NameCrop
      v-if="file"
      :key="file"
      :file="file"
      :target="fields[field]"
      :busy="busy"
      @invalid="invalid"
      @recognize="scan"
      @changed="error = ''"
    />
    <p role="status">{{ busy ? '正在本機辨識…' : error }}</p>
    <button class="text-link" v-if="file" :disabled="busy" @click="file = null">清除相片</button>
  </div>
</template>
