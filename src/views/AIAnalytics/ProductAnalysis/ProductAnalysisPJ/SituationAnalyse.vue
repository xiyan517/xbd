<template>
  <div class="situation-analyse">
    <div class="text-center text-xl ma-3 font-bold">数据上传与分析向导</div>
    <div class="text-center text-ms mb-10">通过分步引导完成表单填写，包括数据上传、参数设置、信息确认和提交分析。</div>
    <div class="text-center">
      <el-button type="primary" @click="showNoPermission">关闭</el-button>
    </div>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus'

function showNoPermission() {
  ElMessage.warning('权限不足')
}
</script>

<style scoped>
.situation-analyse { padding: 20px; }
</style>
