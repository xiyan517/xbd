<template>
  <div class="sbfx-page">
    <el-card shadow="never" class="page-card">
      <div class="equipment-operation-analysis">
        <div class="eq-op__head">
          <h2 class="sbfx-title">设备运行分析</h2>
          <div class="eq-op__nav">
            <div class="db-tabs db-tabs--main">
              <button
                v-for="item in mainTabs"
                :key="item.name"
                type="button"
                class="db-tab"
                :class="{ 'db-tab--active': activeTab === item.name }"
                :title="item.label"
                @click="activeTab = item.name"
              >
                <span class="db-tab__label">
                  <el-icon><component :is="item.icon" /></el-icon>
                  {{ item.label }}
                </span>
              </button>
            </div>
          </div>
        </div>
        <p class="sbfx-desc">
          综合分析：停机、运行时间、给煤机运行、设备检修、报警数据
        </p>

        <div class="eq-op__body">
          <section v-show="activeTab === 'overview'" class="eq-op__panel">
            <OverviewDashboard :tab-visible="activeTab === 'overview'" />
          </section>
          <section v-show="activeTab === 'downtime'" class="eq-op__panel">
            <DowntimeRecord v-if="activeTab === 'downtime'" />
          </section>
          <section v-show="activeTab === 'analysis'" class="eq-op__panel">
            <DowntimeAnalysis v-if="activeTab === 'analysis'" />
          </section>
          <section v-show="activeTab === 'runtime'" class="eq-op__panel">
            <RuntimeStatistics v-if="activeTab === 'runtime'" />
          </section>
          <section v-show="activeTab === 'alarm'" class="eq-op__panel">
            <AlarmRecord v-if="activeTab === 'alarm'" />
          </section>
        </div>
      </div>
    </el-card>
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

const mainTabs = [
  { name: 'overview', label: '运行分析总览看板', icon: Monitor },
  { name: 'downtime', label: '停机记录查询', icon: Document },
  { name: 'analysis', label: '深度停机分析报告', icon: DataAnalysis },
  { name: 'runtime', label: '设备运行时间统计', icon: Timer },
  { name: 'alarm', label: '设备报警记录与分析', icon: Bell },
]

const activeTab = ref('overview')
</script>

<style scoped lang="less">
@import '../ProductSBJK/sbjk-scroll.less';
@import '../ProductSBJK/sbjk-db-tabs.less';
@import './sbfx-typography.less';

.sbfx-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card {
  flex: 1;
  min-height: 0;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.equipment-operation-analysis {
  .sbfx-typography-vars();
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.eq-op__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  flex-wrap: wrap;
  min-width: 0;
}

.sbfx-title {
  margin: 0;
  flex-shrink: 0;
  font-size: var(--sbfx-font-page-title);
  font-weight: 600;
  color: #000;
  line-height: 1.3;
}

.sbfx-desc {
  margin: 0;
  flex-shrink: 0;
  font-size: var(--sbfx-font-desc);
  line-height: 1.5;
  color: #909399;
}

.eq-op__nav {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: flex-end;
}

.eq-op__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  .sbjk-scroll-y();
}

.eq-op__panel {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  height: 100%;
  box-sizing: border-box;
}
</style>
