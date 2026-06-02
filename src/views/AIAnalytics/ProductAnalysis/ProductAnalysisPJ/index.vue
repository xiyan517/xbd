<template>
  <div class="production-analysis">
    <div class="analysis-header">
      <div class="header-left">
        <h2 class="page-title">生产评价</h2>
        <p class="page-desc">评分概况、评分分析、评分内容、评分设定、指标权重</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="analysis-tabs">
      <el-tab-pane name="situation">
        <template #label>
          <span class="tab-label">
            <el-icon><DataLine /></el-icon>
            评分概况
          </span>
        </template>
        <div class="tab-pane-content" v-show="activeTab === 'situation'">
          <Situation :tab-visible="activeTab === 'situation'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="analyse">
        <template #label>
          <span class="tab-label">
            <el-icon><TrendCharts /></el-icon>
            评分分析
          </span>
        </template>
        <div class="tab-pane-content">
          <Analyse v-if="activeTab === 'analyse'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="content">
        <template #label>
          <span class="tab-label">
            <el-icon><Document /></el-icon>
            评分内容
          </span>
        </template>
        <div class="tab-pane-content">
          <Content v-if="activeTab === 'content'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="setting">
        <template #label>
          <span class="tab-label">
            <el-icon><SettingIcon /></el-icon>
            评分设定
          </span>
        </template>
        <div class="tab-pane-content">
          <Setting v-if="activeTab === 'setting'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="weight">
        <template #label>
          <span class="tab-label">
            <el-icon><ScaleToOriginal /></el-icon>
            指标权重
          </span>
        </template>
        <div class="tab-pane-content">
          <Weight v-if="activeTab === 'weight'" />
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DataLine, TrendCharts, Document, Setting as SettingIcon, ScaleToOriginal } from '@element-plus/icons-vue'
import Situation from './Situation.vue'
import Analyse from './Analyse.vue'
import Content from './Content.vue'
import Setting from './Setting.vue'
import Weight from '@/views/AIAnalytics/ProductAnalysis/ProductAnalysisPJ/Weight.vue'

const activeTab = ref('situation')
</script>

<style scoped>
.production-analysis {
  padding: 20px 24px;
  min-height: calc(100vh - 120px);
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.analysis-header {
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
  color: rgba(255, 255, 255, 0.8);
}

.analysis-tabs {
  background: #fff;
  border-radius: 12px;
  padding: 0 20px 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.analysis-tabs :deep(.el-tabs__header) {
  margin-bottom: 20px;
}

.analysis-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.analysis-tabs :deep(.el-tabs__item) {
  font-size: 14px;
}

.analysis-tabs :deep(.el-tabs__item.is-active) {
  font-weight: 600;
  color: #1e3a5f;
}

.analysis-tabs :deep(.el-tabs__active-bar) {
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
}

.analysis-tabs :deep(.el-tabs__indicator) {
  height: 3px;
}

.analysis-tabs :deep(.el-tabs__nav) {
  border: none;
}

.analysis-tabs :deep(.el-tabs__item:hover) {
  color: #2d5a87;
}

.analysis-tabs :deep(.el-tabs__ink-bar) {
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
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
  padding: 28px 32px 40px;
  box-sizing: border-box;
}
</style>
