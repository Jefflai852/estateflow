<script setup>
defineProps({ items: { type: Array, required: true } })
defineEmits(['answer'])
</script>
<template>
  <div class="stack">
    <table>
      <caption>
        回覆表格
      </caption>
      <thead>
        <tr>
          <th scope="col">待確認項目</th>
          <th scope="col">回覆（選填）</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, index) in items" :key="index">
          <th scope="row">{{ index + 1 }}. {{ item.question }}</th>
          <td>
            <input
              type="text"
              autocomplete="off"
              spellcheck="false"
              :aria-label="'第' + (index + 1) + '項回覆 ' + item.question"
              :value="item.answer"
              placeholder="留空待覆"
              @input="$emit('answer', index, $event.target.value)"
            />
          </td>
        </tr>
      </tbody>
    </table>
    <p class="muted">
      可先填已知答案，留空的項目會顯示空格。WhatsApp
      收件人可複製填寫或按編號回覆。填表不會更改核對進度。
    </p>
    <p class="muted">只填確認狀態或安排，毋須輸入個人資料。直接修改下方草稿後將轉為純文字。</p>
  </div>
</template>
<style scoped>
table {
  table-layout: fixed;
  width: 100%;
  text-align: left;
  font-size: 14px;
  line-height: 1.5;
}
caption {
  text-align: left;
  font-weight: 700;
  margin-bottom: 8px;
}
thead {
  background: color-mix(in srgb, var(--teal) 9%, transparent);
}
th,
td {
  padding: 8px;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
}
th:first-child {
  width: 55%;
}
tbody th {
  font-weight: 500;
}
input {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  font-size: 16px;
  padding: 6px;
  border: 1px solid #91a6b5;
  border-radius: 8px;
}
</style>
