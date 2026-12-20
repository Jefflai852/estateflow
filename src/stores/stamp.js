import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { calculateLease, summary } from '@/core/stamp/lease'
import { estimate } from './estimate'
function initial() {
  return { term: 'fixed', start: '', end: '', method: 'total', amount: '', copies: '0', signed: '' }
}
export const useStamp = defineStore('stamp', () => {
  const form = ref(initial())
  const result = computed(() => calculateLease(form.value))
  return { result, ...estimate(form, initial, () => summary(form.value, result.value)) }
})
