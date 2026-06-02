<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(
  () => (route.meta?.title as string) || (route.name as string) || '功能建设中'
)
</script>

<template>
  <div class="module-placeholder">
    <div class="module-placeholder__card">
      <h2 class="module-placeholder__title">{{ title }}</h2>
      <p class="module-placeholder__desc">页面建设中，敬请期待。</p>
    </div>
  </div>
</template>

<style scoped lang="less">
.module-placeholder {
  display: flex;
  min-height: calc(100vh - var(--top-tool-height) - var(--tags-view-height) - 40px);
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
}

.module-placeholder__card {
  max-width: 480px;
  padding: 40px 48px;
  text-align: center;
  background: var(--el-bg-color);
  border-radius: 8px;
  box-shadow: var(--el-box-shadow-light);
}

.module-placeholder__title {
  margin: 0 0 12px;
  font-size: 20px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.module-placeholder__desc {
  margin: 0;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}
</style>
