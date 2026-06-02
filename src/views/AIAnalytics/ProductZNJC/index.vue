<template>
  <div class="product-znjc">
    <div class="redirect-tip">
      <el-icon class="loading-icon"><Loading /></el-icon>
      <p>正在跳转到智能检测系统...</p>
      <p class="link-hint">若未自动跳转，请<a :href="targetUrl" target="_blank" rel="noopener noreferrer">点击此处</a></p>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { Loading } from '@element-plus/icons-vue'

const targetUrl = 'http://175.27.233.79/login.aspx?u=amin&token=3cd24fb0d6963f7d88'

onMounted(() => {
  window.location.href = targetUrl
})
</script>

<style lang="less" scoped>
.product-znjc {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  background: var(--el-bg-color-page);
}

.redirect-tip {
  text-align: center;
  color: var(--el-text-color-regular);

  .loading-icon {
    font-size: 48px;
    margin-bottom: 16px;
    animation: rotate 1s linear infinite;
  }

  p {
    margin: 8px 0;
    font-size: 14px;
  }

  .link-hint {
    margin-top: 16px;
    font-size: 12px;
    color: var(--el-text-color-secondary);

    a {
      color: var(--el-color-primary);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
