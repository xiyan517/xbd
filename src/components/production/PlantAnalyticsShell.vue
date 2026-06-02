<template>
  <div class="app-container pa-page">
    <header class="pa-hero">
      <div>
        <h1 class="pa-hero-title">{{ titlePrefix }}{{ title }}</h1>
        <p v-if="subtitle" class="pa-hero-sub">{{ subtitle }}</p>
      </div>
      <div v-if="$slots['header-actions']" class="pa-hero-actions">
        <slot name="header-actions"></slot>
      </div>
    </header>

    <div v-if="$slots.filter" class="pa-card pa-filter-card">
      <div class="pa-card-title">{{ filterTitle }}</div>
      <slot name="filter"></slot>
    </div>

    <slot name="top"></slot>

    <div v-if="$slots.kpi" class="pa-card">
      <div v-if="kpiTitle" class="pa-card-title">{{ kpiTitle }}</div>
      <slot name="kpi"></slot>
    </div>

    <slot></slot>

    <p v-if="footerNote" class="pa-footer-note">{{ footerNote }}</p>
  </div>
</template>

<script setup>
import '@/styles/plant-analytics.css'

defineProps({
  title: { type: String, required: true },
  titlePrefix: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  filterTitle: { type: String, default: '筛选' },
  kpiTitle: { type: String, default: '关键指标' },
  footerNote: { type: String, default: '' },
})
</script>
