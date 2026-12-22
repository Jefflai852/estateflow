import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { termDates, partialRent } from '@/core/admin/tenancy'
const initial = () => ({
  start: '',
  months: '24',
  fixed: '12',
  notice: '1',
  early: false,
  free: '0',
  rent: '',
  from: '',
  to: '',
  basis: 'actual',
})
export const documents = [
  '租約草稿及雙方資料核對',
  '業權及簽署權限核實',
  '租金、按金、免租期及通知條款',
  '附表及特別條款',
  '雙方簽署及各自留存副本',
  '釐印證明及付款收據',
  '適用時核對 CR109 等申報文件',
]
export const useRental = defineStore('rental', () => {
  const form = ref(initial()),
    checked = ref([]),
    stamped = ref('')
  const term = computed(() => termDates(form.value))
  const rent = computed(() => partialRent(form.value, form.value.start, term.value))
  const started = computed(
    () =>
      !!(
        checked.value.length ||
        stamped.value ||
        Object.entries(initial()).some(([k, v]) => form.value[k] !== v)
      ),
  )
  function reset() {
    form.value = initial()
    checked.value = []
    stamped.value = ''
  }
  return { form, checked, term, rent, stamped, started, reset }
})
