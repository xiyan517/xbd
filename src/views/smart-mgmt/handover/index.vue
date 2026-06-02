<template>
  <div class="handover-page">
    <el-card shadow="never" class="handover-page__card">
      <div class="handover-page__inner">
        <div class="handover-page__head">
          <h2 class="handover-page__title">{{ activeTabLabel }}</h2>
          <div class="db-tabs db-tabs--main handover-page__tabs" role="tablist" aria-label="交接类型">
            <button
              v-for="tab in handoverTabs"
              :key="tab.key"
              type="button"
              class="db-tab"
              role="tab"
              :aria-selected="activeTab === tab.key"
              :class="{ 'db-tab--active': activeTab === tab.key }"
              @click="activeTab = tab.key"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>
        <div class="handover-page__body">
          <keep-alive>
            <component :is="activeComponent" />
          </keep-alive>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElCard } from 'element-plus'
import HandoverRun from './components/HandoverRun.vue'
import HandoverLeader from './components/HandoverLeader.vue'
import HandoverElectric from './components/HandoverElectric.vue'

const handoverTabs = [
  { key: 'run', label: '集控运行交接', component: HandoverRun },
  { key: 'leader', label: '班组长交接', component: HandoverLeader },
  { key: 'electric', label: '供配电交接', component: HandoverElectric },
]

const activeTab = ref('run')

const activeTabLabel = computed(
  () => handoverTabs.find((t) => t.key === activeTab.value)?.label ?? '交接班'
)

const activeComponent = computed(
  () => handoverTabs.find((t) => t.key === activeTab.value)?.component ?? HandoverRun
)
</script>

<style scoped lang="less">
.handover-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.handover-page__card {
  height: 100%;
  margin: 0;
  overflow: hidden;
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  }
}

.handover-page__inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.handover-page__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  flex-shrink: 0;
}

.handover-page__title {
  margin: 0;
  flex-shrink: 0;
  padding: 0;
  font-size: calc(17 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.4;
  color: #303133;
}

.handover-page__tabs .db-tab {
  min-width: calc(96 * 100vw / var(--design-w));
  padding: var(--app-control-btn-padding-y) calc(20 * 100vw / var(--design-w));
}

.handover-page__body {
  flex: 1;
  min-height: 0;
  overflow: auto;

  :deep(.handover-run),
  :deep(.handover-leader),
  :deep(.handover-electric) {
    min-height: 100%;
    box-sizing: border-box;
  }
}

.db-tabs {
  display: inline-flex;
  align-items: stretch;
  flex-shrink: 0;
  box-sizing: border-box;
  padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
  border: 1px solid #e4e7ed;
  border-radius: calc(4 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
}

.db-tabs--main {
  display: inline-flex;
  align-items: stretch;
  align-self: flex-start;
  flex-shrink: 0;
  max-width: 100%;
  flex-wrap: wrap;
}

.db-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(16 * 100vw / var(--design-w));
  border: none;
  border-radius: 0;
  background: transparent;
  font-size: max(13px, var(--app-filter-control-font-size));
  font-weight: 400;
  line-height: 1.4;
  color: #909399;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;

  &:hover:not(.db-tab--active) {
    color: #606266;
  }
}

.db-tab--active {
  background: #e8f4ff;
  color: #1890ff;
  font-weight: 500;

  &:first-child {
    border-radius: calc(3 * 100vw / var(--design-w)) 0 0 calc(3 * 100vw / var(--design-w));
  }

  &:last-child {
    border-radius: 0 calc(3 * 100vw / var(--design-w)) calc(3 * 100vw / var(--design-w)) 0;
  }
}

@media (max-width: 992px) {
  .handover-page__head {
    flex-direction: column;
    align-items: stretch;
  }

  .handover-page__tabs {
    width: 100%;
  }

  .handover-page__tabs .db-tab {
    flex: 1 1 0;
    min-width: 0;
  }
}
</style>
