<script setup>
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
