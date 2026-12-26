<script setup>
// 在同一交接方向選取需要辦理的服務。電力選項互斥的規則由 bundle.toggle 執行。
import { useTransfer } from '@/stores/transfer'
import { Check, Zap, Droplets, Flame } from '@lucide/vue'
const store = useTransfer()
const icons = { electric: Zap, water: Droplets, gas: Flame }
defineEmits(['continue'])
</script>
<template>
  <section class="panel stack p-4">
    <h1 class="font-bold text-xl">{{ store.movingOut ? '遷出結戶' : '入住開戶' }}</h1>
    <p class="muted">選擇本次物業需要辦理的服務。可單獨辦理，亦可同時處理水、電及煤氣。</p>
    <template v-for="electric in [true, false]" :key="String(electric)">
      <strong>{{ electric ? '電力供應 · 可選一項' : '水務及煤氣 · 可多選' }}</strong>
      <div class="grid gap-2 sm:grid-cols-2">
        <template v-for="(s, id) in store.available" :key="id">
          <button
            v-if="(s.utility === 'electric') === electric"
            :aria-pressed="store.bundle.ids.includes(id)"
            @click="store.bundle.toggle(id)"
          >
            <component :is="icons[s.utility]" :size="19" />
            <span>{{ s.title }}</span><Check
              v-if="store.bundle.ids.includes(id)"
              class="ml-auto"
              :size="18"
            />
          </button>
        </template>
      </div>
    </template>
    <button class="btn" :disabled="!store.bundle.ids.length" @click="$emit('continue')">
      開始辦理（{{ store.bundle.ids.length }} 項服務）
    </button>
  </section>
</template>
<style scoped>
button[aria-pressed] {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--line);
  border-radius: 12px;
  min-height: 58px;
  padding: 10px 14px;
  text-align: left;
}
button[aria-pressed='true'] {
  border-color: var(--teal);
  background: color-mix(in srgb, var(--teal) 10%, transparent);
  color: var(--teal);
  font-weight: 650;
}
</style>
