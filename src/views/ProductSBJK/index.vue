<template>
  <div class="sbjk-page">
    <el-card shadow="never" class="page-card">
      <div class="equipment-health">
        <div class="equipment-health__head">
          <h2 class="sbjk-title">设备健康</h2>
          <div class="equipment-health__nav">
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
        <p class="sbjk-desc">
          综合监控看板、资产统计、专家知识库（附件上传）、健康评分与风险预警；基础数据对接设备台账、运行分析（停机/报警/运行时间）、检修维护
        </p>

        <div class="equipment-health__body">
          <section v-show="activeTab === 'dashboard'" class="equipment-health__panel">
            <Dashboard :tab-visible="activeTab === 'dashboard'" />
          </section>
          <section v-show="activeTab === 'asset'" class="equipment-health__panel">
            <AssetCenter v-if="activeTab === 'asset'" />
          </section>
          <section v-show="activeTab === 'knowledge'" class="equipment-health__panel">
            <KnowledgeBase v-if="activeTab === 'knowledge'" />
          </section>
          <section v-show="activeTab === 'score'" class="equipment-health__panel">
            <HealthModel v-if="activeTab === 'score'" />
          </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Monitor, Files, Collection, TrendCharts } from '@element-plus/icons-vue'
import Dashboard from './Dashboard/index.vue'
import AssetCenter from './AssetCenter/index.vue'
import KnowledgeBase from './KnowledgeBase/index.vue'
import HealthModel from './HealthModel/index.vue'
import {
  loadHealthDataFromSystem,
  startHealthPolling,
  stopHealthPolling,
} from './healthMonitoring'

const mainTabs = [
  { name: 'dashboard', label: '设备综合监控看板', icon: Monitor },
  { name: 'asset', label: '设备资产与统计分析', icon: Files },
  { name: 'knowledge', label: '专家知识库', icon: Collection },
  { name: 'score', label: '健康评分与风险预警', icon: TrendCharts },
]

const activeTab = ref('dashboard')

onMounted(async () => {
  await loadHealthDataFromSystem()
  startHealthPolling()
})

onUnmounted(() => {
  stopHealthPolling()
})
</script>

<style scoped lang="less">
@import './sbjk-scroll.less';
@import './sbjk-db-tabs.less';

.sbjk-page {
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

.equipment-health {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.equipment-health__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  flex-wrap: wrap;
  min-width: 0;
}

.sbjk-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
  line-height: 1.3;
}

.sbjk-desc {
  margin: 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.equipment-health__nav {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: flex-end;
}

.equipment-health__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  .sbjk-scroll-y();
}

.equipment-health__panel {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  height: 100%;
  box-sizing: border-box;
}
</style>
