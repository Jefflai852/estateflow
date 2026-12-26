// 按 linked 決定是否跟隨釐印費表單。自行輸入稅款時，另一張表的改動不應令費用草稿失效。
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useStamp } from './stamp'
import { estimate } from './estimate'
import { settlement, feeSummary } from '@/core/stamp/fees'
function initial() {
  return {
    deposit: '',
    advance: '',
    tenantFee: '',
    ownerFee: '',
    paid: '0',
    linked: false,
    duty: '',
    share: '',
  }
}
export const useFees = defineStore('fees', () => {
  const stamp = useStamp()
  const form = ref(initial())
  const source = computed(() => (form.value.linked ? stamp.form : null))
  const result = computed(() => settlement(form.value, stamp.result))
  return { result, ...estimate(form, initial, (id) => feeSummary(result.value, id), [source]) }
})
