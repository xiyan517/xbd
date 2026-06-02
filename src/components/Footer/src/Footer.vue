<script setup lang="ts">
import { useAppStore } from '@/store/modules/app'
import { computed } from 'vue'
import { useDesign } from '@/hooks/web/useDesign'

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('footer')

const appStore = useAppStore()

const title = computed(() => appStore.getTitle)
</script>

<template>
  <div
    :class="prefixCls"
    class="shrink-0 text-center h-[var(--app-footer-height)] leading-[var(--app-footer-height)] border-rd-lg"
    :style="{
      backgroundColor: 'var(--top-header-bg-color, #07254a)',
      color: 'var(--top-header-text-color, #e6f7ff)',
      borderTop: '1px solid var(--top-tool-border-color, #0b315f)'
    }"
  >
    Copyright ©2024-present {{ title }}
  </div>
</template>

<style lang="less" scoped>
@prefix-cls: ~'@{namespace}-footer';

.@{prefix-cls} {
  // 磨砂效果
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  
  // 添加边框和阴影效果
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
}
</style>
