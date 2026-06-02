<template>
  <div class="coalagent-stat-page">
    <el-card shadow="never" class="page-card page-card--data">
      <div class="coalagent-stat coalagent-stat--data">
        <div class="ca-head">
          <h2 class="ca-title">煤泥药剂统计</h2>
          <div class="db-tabs db-tabs--main">
            <button
              v-for="item in statTabs"
              :key="item.index"
              type="button"
              class="db-tab"
              :class="{ 'db-tab--active': tabIndex === item.index }"
              @click="switchTab(item.index)"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
        <SearchBox
          :key="tabIndex"
          class="header__search"
          :searchList="activeSearchList"
          @search="search"
        />
        <div class="ca-section">
          <div class="ca-section__title">历史数据</div>
          <TablePage
            :key="tabIndex"
            ref="tablepage"
            class="ca-table-area page-card__table"
            :tableParams="activeTableParams"
            :row-number="false"
          />
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="page-card page-card--chart">
      <div class="coalagent-stat coalagent-stat--chart">
        <div class="ca-section__title">图表展示</div>
        <div class="ca-chart-wrap">
          <div class="ca-chart-wrap__accent ca-chart-wrap__accent--tl"></div>
          <div class="ca-chart-wrap__accent ca-chart-wrap__accent--br"></div>
          <div class="ca-chart-slot">
            <ClassEchart v-show="tabIndex === 1" ref="classEchartRef" />
            <DayEchart v-show="tabIndex === 2" ref="dayEchartRef" />
            <MonthEchart v-show="tabIndex === 3" ref="monthEchartRef" />
            <YearEchart v-show="tabIndex === 4" ref="yearEchartRef" />
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import ClassEchart from './component/classEchart.vue'
import DayEchart from './component/dayEchart.vue'
import MonthEchart from './component/monthEchart.vue'
import YearEchart from './component/yearEchart.vue'

const tabIndex = ref(1)
const classEchartRef = ref()
const dayEchartRef = ref()
const monthEchartRef = ref()
const yearEchartRef = ref()
const tablepage = ref()

const statTabs = [
  { index: 1, label: '班统计' },
  { index: 2, label: '日统计' },
  { index: 3, label: '月统计' },
  { index: 4, label: '年统计' }
]

const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth() + 1

const startDate = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`
const endDate = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-${new Date(currentYear, currentMonth, 0).getDate()}`
const startDate3 = `${currentYear}-01`
const endDate3 = `${currentYear}-12`
const startDate4 = currentYear.toString()
const endDate4 = (currentYear + 5).toString()

const SearchList = {
  quck: [
    {
      type: 'timepick',
      placeholder: '请选择日期',
      label: '日期选择',
      key: 'dateRange',
      default: [startDate, endDate],
      isclarable: false
    },
    { key: 'serachType', default: 1 }
  ]
}

const SearchList2 = {
  quck: [
    {
      type: 'timepick',
      placeholder: '请选择日期',
      label: '日期选择',
      key: 'dateRange',
      default: [startDate, endDate],
      isclarable: false
    },
    { key: 'serachType', default: 2 }
  ]
}

const SearchList3 = {
  quck: [
    {
      type: 'm-mpicker',
      placeholder: '请选择月份',
      label: '月份选择',
      key: 'dateRange',
      default: [startDate3, endDate3],
      isclarable: false
    },
    { key: 'serachType', default: 3 }
  ]
}

const SearchList4 = {
  quck: [
    {
      type: 'y-ypicker',
      placeholder: '请选择年份',
      label: '年份选择',
      key: 'dateRange',
      default: [startDate4, endDate4],
      isclarable: false
    },
    { key: 'serachType', default: 4 }
  ]
}

const tableParams = ref({
  url: '/api/Energy/GetEnergyInfos',
  listQuery: { dateRange: [startDate, endDate], serachType: 1 },
  toolbar: [],
  columns: [
    { name: '日期', key: 'day', width: '' },
    { name: '班次', key: 'shiftDetailName', width: '' },
    { name: '入洗量 t', key: 'sumRawCoal', width: '' },
    {
      name: '凝絮剂',
      childrens: [
        { name: '用量 L', key: 'sumFlocculant', width: '' },
        { name: '吨煤药耗 L/t', key: 'flocculantPer', width: '' }
      ]
    },
    {
      name: '凝聚剂',
      childrens: [
        { name: '用量 L', key: 'sumCoagulant', width: '' },
        { name: '吨煤药耗 L/t', key: 'coagulantPer', width: '' }
      ]
    }
  ]
})

const tableParams2 = ref({
  url: '/api/Energy/GetEnergyInfos',
  listQuery: { dateRange: [startDate, endDate], serachType: 2 },
  toolbar: [],
  columns: [
    { name: '日期', key: 'day', width: '' },
    { name: '入洗量 t', key: 'sumRawCoal', width: '' },
    {
      name: '凝絮剂',
      childrens: [
        { name: '用量 L', key: 'sumFlocculant', width: '' },
        { name: '吨煤药耗 L/t', key: 'flocculantPer', width: '' }
      ]
    },
    {
      name: '凝聚剂',
      childrens: [
        { name: '用量 L', key: 'sumCoagulant', width: '' },
        { name: '吨煤药耗 L/t', key: 'coagulantPer', width: '' }
      ]
    }
  ]
})

const tableParams3 = ref({
  url: '/api/Energy/GetEnergyInfos',
  listQuery: { dateRange: [startDate3, endDate3], serachType: 3 },
  toolbar: [],
  columns: [
    { name: '月份', key: 'month', width: '' },
    { name: '入洗量 t', key: 'sumRawCoal', width: '' },
    {
      name: '凝絮剂',
      childrens: [
        { name: '用量 L', key: 'sumFlocculant', width: '' },
        { name: '吨煤药耗 L/t', key: 'flocculantPer', width: '' }
      ]
    },
    {
      name: '凝聚剂',
      childrens: [
        { name: '用量 L', key: 'sumCoagulant', width: '' },
        { name: '吨煤药耗 L/t', key: 'coagulantPer', width: '' }
      ]
    }
  ]
})

const tableParams4 = ref({
  url: '/api/Energy/GetEnergyInfos',
  listQuery: { dateRange: [startDate4, endDate4], serachType: 4 },
  toolbar: [],
  columns: [
    { name: '年份', key: 'year', width: '' },
    { name: '入洗量 t', key: 'sumRawCoal', width: '' },
    {
      name: '凝絮剂',
      childrens: [
        { name: '用量 L', key: 'sumFlocculant', width: '' },
        { name: '吨煤药耗 L/t', key: 'flocculantPer', width: '' }
      ]
    },
    {
      name: '凝聚剂',
      childrens: [
        { name: '用量 L', key: 'sumCoagulant', width: '' },
        { name: '吨煤药耗 L/t', key: 'coagulantPer', width: '' }
      ]
    }
  ]
})

const searchListMap = { 1: SearchList, 2: SearchList2, 3: SearchList3, 4: SearchList4 }
const tableParamsMap = { 1: tableParams, 2: tableParams2, 3: tableParams3, 4: tableParams4 }

const activeSearchList = computed(() => searchListMap[tabIndex.value])
const activeTableParams = computed(() => tableParamsMap[tabIndex.value].value)

function getListQueryForTab(index) {
  return tableParamsMap[index].value.listQuery
}

function reloadChartForTab(index, searchData) {
  const data = searchData ?? getListQueryForTab(index)
  const chartRefMap = {
    1: classEchartRef,
    2: dayEchartRef,
    3: monthEchartRef,
    4: yearEchartRef
  }
  chartRefMap[index].value?.ReloadData(data)
}

function search(data) {
  if (data.serachType === 1) {
    tableParams.value.listQuery = { dateRange: data.dateRange, serachType: data.serachType }
  } else if (data.serachType === 2) {
    tableParams2.value.listQuery = { dateRange: data.dateRange, serachType: data.serachType }
  } else if (data.serachType === 3) {
    tableParams3.value.listQuery = { dateRange: data.dateRange, serachType: data.serachType }
  } else {
    tableParams4.value.listQuery = { dateRange: data.dateRange, serachType: data.serachType }
  }
  reloadTable(data.serachType, data)
}

function reloadTable(index, searchData) {
  nextTick(() => {
    tablepage.value?.reloadTable()
    reloadChartForTab(index, searchData)
  })
}

function switchTab(index) {
  if (tabIndex.value === index) return
  tabIndex.value = index
  nextTick(() => {
    reloadChartForTab(index)
    const chartRefMap = {
      1: classEchartRef,
      2: dayEchartRef,
      3: monthEchartRef,
      4: yearEchartRef
    }
    chartRefMap[index].value?.resize?.()
  })
}

onMounted(() => {
  reloadChartForTab(1)
})
</script>

<style scoped lang="less">
.coalagent-stat-page {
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

.page-card--data {
  flex: 1.15;
}

.page-card--chart {
  flex: 0.85;
}

.coalagent-stat {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.coalagent-stat--data {
  .header__search {
    flex-shrink: 0;
    width: 100%;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
}

.coalagent-stat--chart {
  .ca-section__title {
    flex-shrink: 0;
  }

  .ca-chart-wrap {
    flex: 1;
    min-height: 0;
  }
}

.ca-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  flex-wrap: wrap;
}

.ca-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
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

.ca-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.ca-section__title {
  position: relative;
  min-width: 0;
  padding-left: var(--app-section-title-padding-left);
  font-size: var(--app-section-title-font-size);
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width);
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.ca-table-area {
  flex: 1;
  min-height: 0;
  width: 100%;
}

.ca-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.28);
  background:
    linear-gradient(165deg, rgba(245, 250, 255, 0.98) 0%, rgba(228, 241, 252, 0.92) 100%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent calc(18 * 100vh / var(--design-h)),
      rgba(24, 144, 255, 0.035) calc(18 * 100vh / var(--design-h)),
      rgba(24, 144, 255, 0.035) calc(19 * 100vh / var(--design-h))
    );
  box-shadow:
    inset 0 0 calc(28 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.07),
    0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.1);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 42%;
    height: 55%;
    background: radial-gradient(ellipse at top right, rgba(0, 201, 208, 0.12) 0%, transparent 68%);
    pointer-events: none;
  }
}

.ca-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.ca-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.ca-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.ca-chart-slot {
  position: relative;
  z-index: 0;
  flex: 1;
  min-height: calc(180 * 100vh / var(--design-h));

  > * {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
}
</style>
