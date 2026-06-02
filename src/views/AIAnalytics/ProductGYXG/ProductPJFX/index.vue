<template>
  <div class="process-evaluation">
    <div class="eval-header">
      <div class="header-left">
        <h2 class="page-title">工艺效果评价</h2>
        <p class="page-desc">
          对各工艺环节与设备进行效果评定与数据分析，为工艺优化与质量改进提供依据。
        </p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="eval-tabs">
      <el-tab-pane name="gravity">
        <template #label>
          <span class="tab-label">
            <el-icon><Aim /></el-icon>
            重选效果评定
          </span>
        </template>
        <div class="tab-pane-content">
          <GravityEffect v-if="activeTab === 'gravity'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="flotation">
        <template #label>
          <span class="tab-label">
            <el-icon><Pointer /></el-icon>
            浮选效果评定
          </span>
        </template>
        <div class="tab-pane-content">
          <FlotationEffect v-if="activeTab === 'flotation'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="classifier">
        <template #label>
          <span class="tab-label">
            <el-icon><Grid /></el-icon>
            分级效果评定
          </span>
        </template>
        <div class="tab-pane-content">
          <ClassifierEffect v-if="activeTab === 'classifier'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="magnetic">
        <template #label>
          <span class="tab-label">
            <el-icon><Magnet /></el-icon>
            磁选效果评定
          </span>
        </template>
        <div class="tab-pane-content">
          <MagneticEffect v-if="activeTab === 'magnetic'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="dewatering">
        <template #label>
          <span class="tab-label">
            <el-icon><Drizzling /></el-icon>
            脱水效果评定
          </span>
        </template>
        <div class="tab-pane-content">
          <DewateringEffect v-if="activeTab === 'dewatering'" />
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Aim, Pointer, Grid, Magnet, Drizzling } from '@element-plus/icons-vue'
import GravityEffect from './GravityEffect/index.vue'
import FlotationEffect from './FlotationEffect/index.vue'
import ClassifierEffect from './ClassifierEffect/index.vue'
import MagneticEffect from './MagneticEffect/index.vue'
import DewateringEffect from './DewateringEffect/index.vue'

const activeTab = ref('gravity')
</script>

<style scoped>
.process-evaluation {
  padding: 20px 24px;
  min-height: calc(100vh - 120px);
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.eval-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 20px 24px;
  background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(30, 58, 95, 0.25);
}

.header-left .page-title {
  margin: 0 0 6px 0;
  font-size: 20px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 0.5px;
}

.header-left .page-desc {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.6;
}

.eval-tabs {
  background: #fff;
  border-radius: 12px;
  padding: 0 20px 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.eval-tabs :deep(.el-tabs__header) {
  margin-bottom: 20px;
}

.eval-tabs :deep(.el-tabs__item.is-active) {
  font-weight: 600;
  color: #1e3a5f;
}

.eval-tabs :deep(.el-tabs__active-bar),
.eval-tabs :deep(.el-tabs__ink-bar) {
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
}

.eval-tabs :deep(.el-tabs__item:hover) {
  color: #2d5a87;
}

.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tab-label .el-icon {
  font-size: 16px;
}

.tab-pane-content {
  min-height: 500px;
  padding: 0;
  box-sizing: border-box;
}
</style>
