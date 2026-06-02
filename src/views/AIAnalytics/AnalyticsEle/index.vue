<template>
  <div class="container">
    <TopSection />
    <!-- <BottomSection /> -->
  </div>
</template>

<script setup>
import TopSection from './components/TopSection.vue';
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  gap: 20px;
  padding: 20px;
}

.container>* {
  flex: 1;
}
</style>
