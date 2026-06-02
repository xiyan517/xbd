<template>
  <DashboardImpl :tab-visible="tabVisible" />
</template>

<script setup>
import DashboardImpl from '../../../ProductSBJK/Dashboard/index.vue'

defineProps({
  tabVisible: { type: Boolean, default: true }
})
</script>
