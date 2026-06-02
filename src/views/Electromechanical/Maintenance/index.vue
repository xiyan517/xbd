<template>
  <div class="cm-page">
    <el-card shadow="never" class="page-card">
      <div class="maintenance-dashboard">
        <h2 class="cm-title">设备维护</h2>
        <div class="maintenance-dashboard__nav">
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

        <div class="maintenance-dashboard__body">
          <section v-show="activeTab === 'periodicConfig'" class="maintenance-dashboard__panel">
            <PeriodicConfig ref="refPeriodicConfig" />
          </section>
          <section v-show="activeTab === 'periodicAlarm'" class="maintenance-dashboard__panel">
            <PeriodicAlarm ref="refPeriodicAlarm" />
          </section>
          <section v-show="activeTab === 'routine'" class="maintenance-dashboard__panel">
            <RoutineMaintenance ref="refRoutine" />
          </section>
          <section v-show="activeTab === 'overhaul'" class="maintenance-dashboard__panel">
            <OverhaulRecord ref="refOverhaul" />
          </section>
          <section v-show="activeTab === 'accident'" class="maintenance-dashboard__panel">
            <AccidentRecord ref="refAccident" />
          </section>
          <section v-show="activeTab === 'query'" class="maintenance-dashboard__panel">
            <MaintenanceQuery ref="refQuery" />
          </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import PeriodicConfig from './PeriodicConfig.vue'
import PeriodicAlarm from './PeriodicAlarm.vue'
import RoutineMaintenance from './RoutineMaintenance.vue'
import OverhaulRecord from './OverhaulRecord.vue'
import AccidentRecord from './AccidentRecord.vue'
import MaintenanceQuery from './MaintenanceQuery.vue'

const mainTabs = [
  { name: 'periodicConfig', label: '定期维护配置' },
  { name: 'periodicAlarm', label: '定期维护报警' },
  { name: 'routine', label: '常规维护' },
  { name: 'overhaul', label: '大修记录' },
  { name: 'accident', label: '事故记录' },
  { name: 'query', label: '维护记录查询' }
]

const route = useRoute()
const validTabNames = new Set(mainTabs.map((item) => item.name))
const activeTab = ref('periodicConfig')

const refPeriodicConfig = ref()
const refPeriodicAlarm = ref()
const refRoutine = ref()
const refOverhaul = ref()
const refAccident = ref()
const refQuery = ref()

function onTabChange(name) {
  nextTick(() => {
    const map = {
      periodicConfig: refPeriodicConfig,
      periodicAlarm: refPeriodicAlarm,
      routine: refRoutine,
      overhaul: refOverhaul,
      accident: refAccident,
      query: refQuery
    }
    map[name]?.value?.reload?.()
  })
}

function switchTab(name) {
  if (activeTab.value === name) return
  activeTab.value = name
  onTabChange(name)
}

function applyTabFromRoute(tab) {
  if (typeof tab !== 'string' || !validTabNames.has(tab) || activeTab.value === tab) return
  activeTab.value = tab
  onTabChange(tab)
}

onMounted(() => {
  applyTabFromRoute(route.query.tab)
})

watch(
  () => route.query.tab,
  (tab) => applyTabFromRoute(tab)
)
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

.maintenance-dashboard {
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

.maintenance-dashboard__nav {
  flex-shrink: 0;
  min-width: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.maintenance-dashboard__body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.maintenance-dashboard__panel {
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
