<template>
  <div class="pa-kpi-grid">
    <div
      v-for="(item, idx) in items"
      :key="item.key || idx"
      class="pa-kpi-item"
      :class="item.status ? `pa-kpi-item--${item.status}` : ''"
    >
      <div class="pa-kpi-value">
        {{ formatVal(item.value) }}
        <span v-if="item.unit" class="pa-kpi-unit">{{ item.unit }}</span>
      </div>
      <div class="pa-kpi-label">{{ item.label }}</div>
      <div v-if="item.sub" class="pa-kpi-sub">{{ item.sub }}</div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  items: {
    type: Array,
    default: () => [],
  },
})

function formatVal(v) {
  if (v === undefined || v === null || v === '') return '—'
  return v
}
</script>
