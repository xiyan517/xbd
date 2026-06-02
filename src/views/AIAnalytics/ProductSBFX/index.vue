<template>
  <div class="equipment-operation-analysis">
    <div class="analysis-header">
      <div class="header-left">
        <h2 class="page-title">设备运行分析</h2>
        <p class="page-desc">
          协议(8)综合分析：停机、运行时间、给煤机运行、设备检修、报警数据在同一模块内融合展示
        </p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="analysis-tabs">
      <el-tab-pane name="overview">
        <template #label>
          <span class="tab-label">
            <el-icon><Monitor /></el-icon>
            运行分析总览看板
          </span>
        </template>
        <div class="tab-pane-content" v-show="activeTab === 'overview'">
          <OverviewDashboard :tab-visible="activeTab === 'overview'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="downtime">
        <template #label>
          <span class="tab-label">
            <el-icon><Document /></el-icon>
            停机记录与查询中心
          </span>
        </template>
        <div class="tab-pane-content">
          <DowntimeRecord v-if="activeTab === 'downtime'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="analysis">
        <template #label>
          <span class="tab-label">
            <el-icon><DataAnalysis /></el-icon>
            深度停机分析报告
          </span>
        </template>
        <div class="tab-pane-content">
          <DowntimeAnalysis v-if="activeTab === 'analysis'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="runtime">
        <template #label>
          <span class="tab-label">
            <el-icon><Timer /></el-icon>
            设备运行时间统计
          </span>
        </template>
        <div class="tab-pane-content">
          <RuntimeStatistics v-if="activeTab === 'runtime'" />
        </div>
      </el-tab-pane>
      <el-tab-pane name="alarm">
        <template #label>
          <span class="tab-label">
            <el-icon><Bell /></el-icon>
            设备报警记录与分析
          </span>
        </template>
        <div class="tab-pane-content">
          <AlarmRecord v-if="activeTab === 'alarm'" />
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Monitor, Document, DataAnalysis, Timer, Bell } from '@element-plus/icons-vue'
import OverviewDashboard from './OverviewDashboard.vue'
import DowntimeRecord from './DowntimeRecord.vue'
import DowntimeAnalysis from './DowntimeAnalysis.vue'
import RuntimeStatistics from './RuntimeStatistics.vue'
import AlarmRecord from './AlarmRecord.vue'

const activeTab = ref('overview')
</script>

<style scoped>
.equipment-operation-analysis {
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

.analysis-tabs :deep(.el-tabs__item) {
  font-size: 14px;
}

.analysis-tabs :deep(.el-tabs__item.is-active) {
  font-weight: 600;
  color: #1e3a5f;
}

.analysis-tabs :deep(.el-tabs__active-bar),
.analysis-tabs :deep(.el-tabs__ink-bar) {
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
}

.analysis-tabs :deep(.el-tabs__nav) {
  border: none;
}

.analysis-tabs :deep(.el-tabs__item:hover) {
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
  padding: 28px 32px 40px;
  box-sizing: border-box;
}
</style>
