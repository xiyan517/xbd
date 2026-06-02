<template>
  <div class="electrician-apply-page">
    <el-card shadow="never" class="electrician-apply-page__card">
      <div class="electrician-apply-page__inner">
        <div class="electrician-apply-page__head">
          <h2 class="electrician-apply-page__title">{{ activeTabLabel }}</h2>
          <div
            class="db-tabs db-tabs--main electrician-apply-page__tabs"
            role="tablist"
            aria-label="停送电申请类型"
          >
            <button
              v-for="tab in APPLY_TABS"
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
        <div class="electrician-apply-page__body">
          <keep-alive>
            <OutageApplyPanel v-if="activeTab === 'outage'" />
            <EnergizeApplyPanel v-else-if="activeTab === 'energize'" />
          </keep-alive>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import OutageApplyPanel from './components/OutageApplyPanel.vue'
import EnergizeApplyPanel from './components/EnergizeApplyPanel.vue'

const APPLY_TABS = [
  { key: 'outage', label: '停电申请' },
  { key: 'energize', label: '送电申请' },
]

const activeTab = ref('outage')

const activeTabLabel = computed(
  () => APPLY_TABS.find((t) => t.key === activeTab.value)?.label ?? '停送电申请'
)
</script>

<style scoped lang="less">
.electrician-apply-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.electrician-apply-page__card {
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

.electrician-apply-page__inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.electrician-apply-page__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  flex-shrink: 0;
}

.electrician-apply-page__title {
  margin: 0;
  flex-shrink: 0;
  padding: 0;
  font-size: calc(17 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.4;
  color: #303133;
}

.electrician-apply-page__tabs .db-tab {
  min-width: calc(96 * 100vw / var(--design-w));
  padding: var(--app-control-btn-padding-y) calc(20 * 100vw / var(--design-w));
}

.electrician-apply-page__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  box-sizing: border-box;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border: 1px solid #ebeef5;
  border-radius: calc(6 * 100vw / var(--design-w));
  background: #fafbfc;

  :deep(.outage-apply-panel),
  :deep(.energize-apply-panel) {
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
  .electrician-apply-page__head {
    flex-direction: column;
    align-items: stretch;
  }

  .electrician-apply-page__tabs {
    width: 100%;
  }

  .electrician-apply-page__tabs .db-tab {
    flex: 1 1 0;
    min-width: 0;
  }
}
</style>
