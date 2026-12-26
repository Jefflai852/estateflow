<script setup>
// 工作台可指定收集資料的服務。以 service 作為元件鍵，切換服務後重新建立預覽，避免沿用上一項的輸入。
import { services as allServices } from '@/modules/services'
import IntakePanel from '@/components/session/IntakePanel.vue'

defineProps({
  scan: Boolean,
  service: { type: String, required: true },
  showService: Boolean,
})
const emit = defineEmits(['change-target'])
</script>

<template>
  <label v-if="showService" class="admin-form block mb-3"
    >辦理服務<select :value="service" @change="emit('change-target', $event.target)">
      <option v-for="(option, id) in allServices" :key="id" :value="id">
        {{ option.title }}
      </option>
    </select></label
  >
  <IntakePanel :key="service" :scan="scan" />
</template>
