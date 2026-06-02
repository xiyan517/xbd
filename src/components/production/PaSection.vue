<template>
  <div class="pa-card pa-section" :class="{ 'pa-card--flat': flat }">
    <div v-if="title" class="pa-card-title">{{ title }}</div>
    <slot></slot>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  flat: { type: Boolean, default: false },
})
</script>

<style scoped>
.pa-card--flat {
  box-shadow: none;
}
</style>
