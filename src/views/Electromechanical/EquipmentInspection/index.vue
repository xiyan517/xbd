<template>
  <div class="cm-page">
    <el-card shadow="never" class="page-card">
      <div class="inspection-dashboard">
        <h2 class="cm-title">设备巡检</h2>
        <p class="inspection-dashboard__hint">
          五个步骤都在本页切换：<strong>检查标准</strong> → <strong>巡检路线</strong> →
          <strong>任务下发</strong> → <strong>巡检填报</strong>（执行人填写）→ <strong>记录查询</strong>
        </p>
        <div class="inspection-dashboard__nav">
          <div class="db-tabs db-tabs--main">
            <button
              v-for="item in mainTabs"
              :key="item.name"
              type="button"
              class="db-tab"
              :class="{ 'db-tab--active': activeTab === item.name }"
              :title="item.label"
              @click="switchTab(item.name)"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <div class="inspection-dashboard__body">
          <section v-show="activeTab === 'standards'" class="inspection-dashboard__panel">
            <Standards />
          </section>
          <section v-show="activeTab === 'routes'" class="inspection-dashboard__panel">
            <Routes />
          </section>
          <section v-show="activeTab === 'tasks'" class="inspection-dashboard__panel">
            <Tasks />
          </section>
          <section v-show="activeTab === 'fill'" class="inspection-dashboard__panel">
            <Fill />
          </section>
          <section v-show="activeTab === 'records'" class="inspection-dashboard__panel">
            <Records />
          </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import Standards from './Standards.vue'
import Routes from './Routes.vue'
import Tasks from './Tasks.vue'
import Fill from './Fill.vue'
import Records from './Records.vue'

const mainTabs = [
  { name: 'standards', label: '检查标准' },
  { name: 'routes', label: '巡检路线' },
  { name: 'tasks', label: '任务下发' },
  { name: 'fill', label: '巡检填报' },
  { name: 'records', label: '记录查询' }
]

const activeTab = ref('standards')

function switchTab(name) {
  if (activeTab.value === name) return
  activeTab.value = name
}
</script>

<style scoped lang="less">
.cm-page {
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

.inspection-dashboard {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.cm-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.inspection-dashboard__hint {
  margin: 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.6;
  color: var(--el-text-color-secondary);

  strong {
    font-weight: 500;
    color: var(--el-text-color-regular);
  }
}

.inspection-dashboard__nav {
  flex-shrink: 0;
  min-width: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.inspection-dashboard__body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.inspection-dashboard__panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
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

.db-tabs--main .db-tab {
  flex: 0 1 auto;
  min-width: calc(88 * 100vw / var(--design-w));
  max-width: calc(160 * 100vw / var(--design-w));
  overflow: hidden;
  text-overflow: ellipsis;
}

.db-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(20 * 100vw / var(--design-w));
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
</style>
