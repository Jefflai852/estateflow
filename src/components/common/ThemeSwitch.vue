<script setup>
// 跟隨系統或套用使用者選擇，將模式寫到根元素的 data-theme，供全站樣式使用。
import { ref, watchEffect, onUnmounted } from 'vue'
import { Monitor, Sun, Moon } from '@lucide/vue'
const settings = [
  { icon: Monitor, label: '跟隨系統' },
  { icon: Sun, label: '淺色' },
  { icon: Moon, label: '深色' },
]
const index = ref(0)
const system = window.matchMedia('(prefers-color-scheme: dark)')
const dark = ref(system.matches)
function sync() {
  dark.value = system.matches
}
system.addEventListener('change', sync)
onUnmounted(() => system.removeEventListener('change', sync))
watchEffect(() => {
  const night = index.value === 2 || (!index.value && dark.value)
  document.documentElement.dataset.theme = night ? 'dark' : 'light'
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', night ? '#10242b' : '#0f766e')
})
function cycle() {
  index.value = (index.value + 1) % settings.length
}
defineExpose({ cycle })
</script>
<template>
  <button
    class="theme-switch icon-btn ml-auto"
    :aria-label="'外觀：' + settings[index].label + '，切換至' + settings[(index + 1) % 3].label"
    @click="cycle"
  >
    <component :is="settings[index].icon" :size="18" />
    <span>{{ settings[index].label }}</span>
  </button>
</template>
