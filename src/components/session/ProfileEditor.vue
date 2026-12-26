<script setup>
// 同一角色可新增多個代稱。選用時把資料複製到個別服務，後續修改只影響該服務。
import { ref, computed } from 'vue'
import { useTransfer } from '@/stores/transfer'
import { fields, valid } from '@/core/admin/intake'
const store = useTransfer()
const input = ref({})
const role = ref('p1')
const alias = ref('')
const records = computed(() =>
  Object.fromEntries(
    Object.entries(input.value)
      .map(([k, v]) => [k, v.trim()])
      .filter(([, v]) => v),
  ),
)
const error = computed(() => {
  if (store.bundle.people.some((p) => p.alias === alias.value.trim()))
    return '代稱已使用，請另選一個。'
  for (const [key, value] of Object.entries(records.value))
    if (!valid(key, value)) return '請檢查' + fields[key] + '格式。'
  return ''
})
function add() {
  if (!alias.value.trim() || error.value) return
  store.bundle.addPerson(role.value, alias.value.trim(), records.value)
  alias.value = ''
  input.value = {}
}
</script>
<template>
  <details>
    <summary class="text-link">管理多名申請人（{{ store.bundle.people.length }}）</summary>
    <p class="muted my-2">
      同一物業可為每項服務揀一位登記人。用代稱區分同角色人士，例如租客甲、租客乙。代稱只供本次工作辨認。
    </p>
    <div
      v-for="p in store.bundle.people"
      :key="p.id"
      class="flex items-center justify-between gap-2"
    >
      <strong class="break-all">{{ p.alias }} · {{ p.role === 'p1' ? '租客' : '業主' }}</strong>
      <span v-if="store.bundle.inUse(p.id)" class="muted">使用中</span>
      <button v-else class="text-link" @click="store.bundle.removePerson(p.id)">移除</button>
    </div>
    <div class="grid gap-3 sm:grid-cols-2 my-3">
      <label
        >申請人代稱<input
          v-model="alias"
          maxlength="24"
          autocomplete="off"
          placeholder="例如租客甲"
      /></label>
      <label
        >角色<select v-model="role">
          <option value="p1">租客</option>
          <option value="p2">業主</option>
        </select></label
      >
      <label v-for="key in ['zh', 'en', 'phone', 'email']" :key="key"
        >{{ fields[key] }}（選填）<input v-model="input[key]" maxlength="150" autocomplete="off"
      /></label>
    </div>
    <p v-if="error" class="notice">{{ error }}</p>
    <button class="btn secondary" :disabled="!alias.trim() || !!error" @click="add">
      新增申請人
    </button>
    <p class="muted mt-2">
      新增後在「快速填寫」按服務選用。資料會複製到該服務，之後可獨立修正，毋須傳送證件。
    </p>
  </details>
</template>
