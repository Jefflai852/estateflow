<script setup>
// 租約文件的勾選進度存於 rental.checked，與入住或遷出的交接文件狀態分開。
import { documents, useRental } from '@/stores/rental'

const rental = useRental()
</script>

<template>
  <section class="stack">
    <strong>租約文件準備 · {{ rental.checked.length }} / {{ documents.length }}</strong>
    <progress
      aria-label="租約文件進度"
      class="w-full"
      :value="rental.checked.length"
      :max="documents.length"
    />
    <label v-for="doc in documents" :key="doc" class="check"
      ><input type="checkbox" v-model="rental.checked" :value="doc" />{{ doc }}</label
    >
  </section>
</template>
