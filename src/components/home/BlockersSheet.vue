<script setup>
import { ArrowRight, ChevronRight } from '@lucide/vue'

defineProps({
  blockers: { type: Array, required: true },
  remaining: { type: Number, required: true },
})
const emit = defineEmits(['jump', 'next'])
</script>

<template>
  <button
    class="jump"
    v-for="blocker in blockers"
    :key="blocker.target"
    @click="emit('jump', blocker.target)"
  >
    {{ blocker.text }}<ChevronRight :size="18" />
  </button>
  <p class="muted my-3">還有 {{ remaining }} 項未完成。所有適用項目已核對且沒有阻擋，才可交接。</p>
  <button class="btn w-full" @click="emit('next')">處理下一步<ArrowRight :size="18" /></button>
</template>
