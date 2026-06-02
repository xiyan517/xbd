<template>
  <div class="sd-page">
    <el-card shadow="never" class="page-card page-card--overview">
      <div class="sd-dashboard sd-dashboard--overview">
        <div class="sd-head">
          <div class="sd-head__text">
            <h2 class="sd-title">安全总览</h2>
            <p class="sd-desc">实时监控 · 区域状态 · 报警与隐患趋势</p>
          </div>
          <el-button type="primary" class="sd-refresh-btn" :loading="loading" @click="load">
            刷新
          </el-button>
        </div>

        <div class="sd-overview-body">
          <div class="sd-section sd-section--kpi">
            <div class="sd-section__title">今日概览</div>
            <div class="sd-kpi-grid">
              <div
                v-for="item in kpiItems"
                :key="item.key"
                class="sd-kpi"
                :class="item.status ? `sd-kpi--${item.status}` : 'sd-kpi--normal'"
              >
                <div class="sd-kpi__head">
                  <div class="sd-kpi__label">{{ item.label }}</div>
                  <div
                    v-if="item.sub"
                    class="sd-kpi__sub"
                    :class="item.status ? `sd-kpi__sub--${item.status}` : 'sd-kpi__sub--normal'"
                  >
                    {{ item.sub }}
                  </div>
                </div>
                <div class="sd-kpi__value">{{ formatKpiValue(item.value) }}</div>
              </div>
            </div>
          </div>

          <div class="sd-section sd-section--area">
            <div class="sd-section__title">区域状态</div>
            <div v-if="!areas.length" class="sd-empty">
              <el-empty description="暂无区域数据" :image-size="72" />
            </div>
            <div v-else class="sd-area-grid">
              <div
                v-for="a in areas"
                :key="a.id"
                class="sd-area-card"
                :class="'sd-area-card--' + a.status"
                @click="goDanger(a.id)"
              >
                <div class="sd-area-card__head">
                  <span class="sd-area-card__name">{{ a.name }}</span>
                  <span class="sd-area-card__dot" :title="AREA_STATUS[a.status]"></span>
                </div>
                <span class="sd-area-card__status" :class="'sd-area-card__status--' + a.status">
                  {{ AREA_STATUS[a.status] }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="page-card page-card--chart">
      <div class="sd-dashboard sd-dashboard--chart">
        <div class="sd-chart-row">
          <div class="sd-panel">
            <div class="sd-panel-head">
              <div class="sd-section__title">实时报警</div>
              <el-button link type="primary" @click="goAlarm">查看全部报警 →</el-button>
            </div>
            <div class="sd-table-wrap">
              <el-table
                class="sd-table"
                :data="alarms"
                size="small"
                highlight-current-row
                empty-text="暂无报警"
                @row-click="goAlarm"
              >
                <el-table-column prop="alarmTime" label="时间" width="140" />
                <el-table-column prop="alarmType" label="类型" width="100" />
                <el-table-column prop="level" label="等级" width="100" align="center">
                  <template #default="{ row }">
                    {{ ALARM_LEVEL[Number(row.level)] || '—' }}
                  </template>
                </el-table-column>
                <el-table-column prop="content" label="内容" min-width="160" show-overflow-tooltip />
              </el-table>
            </div>
          </div>

          <div class="sd-panel">
            <div class="sd-section__title">近 7 天趋势</div>
            <div class="sd-chart-wrap">
              <div class="sd-chart-wrap__accent sd-chart-wrap__accent--tl"></div>
              <div class="sd-chart-wrap__accent sd-chart-wrap__accent--br"></div>
              <div ref="chartRef" class="sd-chart"></div>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <p class="sd-footer-note">点击区域可查看隐患；点击报警行可进入报警列表。</p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import {
  safeDashboardStat,
  safeDashboardAreaStatus,
  safeDashboardRealtimeAlarm,
  safeDashboardTrend
} from '@/api/safeHealth'
import { AREA_STATUS, ALARM_LEVEL } from '../_shared'

const router = useRouter()
const loading = ref(false)

const statKeys = [
  { key: 'todayAlarm', label: '今日报警', statusKey: 'warning' },
  { key: 'openDanger', label: '未闭环隐患', statusKey: 'warning' },
  { key: 'highRiskCount', label: '高风险隐患', statusKey: 'alarm' },
  { key: 'todayInspection', label: '今日检查', statusKey: '' },
  { key: 'todayAbnormalInspection', label: '今日异常检查', statusKey: 'warning' }
]
const statData = ref({})
const areas = ref([])
const alarms = ref([])
const chartRef = ref()
let chart

const kpiItems = computed(() =>
  statKeys.map((c) => {
    const v = statData.value[c.key] ?? 0
    const n = Number(v)
    const hot = c.statusKey && n > 0
    return {
      key: c.key,
      label: c.label,
      value: v,
      status: hot ? c.statusKey : '',
      sub: hot ? '需关注' : '正常'
    }
  })
)

function formatKpiValue(v) {
  if (v === undefined || v === null || v === '') return '—'
  return v
}

const goAlarm = () => router.push('/Safe/alarm')
const goDanger = (areaId) =>
  router.push({ path: '/Safe/danger', query: { areaId: String(areaId) } })

function buildAreaGradient(colorRgb) {
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `rgba(${colorRgb}, 0.28)` },
    { offset: 1, color: `rgba(${colorRgb}, 0.02)` }
  ])
}

function buildChartOption(t) {
  const axisLabelStyle = { color: '#5b7c9d', fontSize: 11 }
  const dates = t.dates || []

  return {
    backgroundColor: 'transparent',
    color: ['#1890ff', '#ff7875'],
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(8, 32, 58, 0.92)',
      borderColor: 'rgba(0, 201, 208, 0.55)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#e8f4ff', fontSize: 12 },
      axisPointer: {
        type: 'cross',
        crossStyle: { color: 'rgba(24, 144, 255, 0.45)' },
        lineStyle: { color: 'rgba(24, 144, 255, 0.35)', type: 'dashed' }
      },
      confine: true
    },
    legend: {
      data: ['隐患', '报警'],
      top: 6,
      left: 'center',
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 16,
      icon: 'roundRect',
      textStyle: { color: '#3d5a73', fontSize: 11 }
    },
    grid: { left: 48, right: 24, top: 44, bottom: 32 },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: false,
      axisLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.35)' } },
      axisTick: { show: false },
      axisLabel: axisLabelStyle
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      nameTextStyle: { color: '#5b7c9d', fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: axisLabelStyle,
      splitLine: { lineStyle: { color: 'rgba(24, 144, 255, 0.12)', type: 'dashed' } }
    },
    series: [
      {
        name: '隐患',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: dates.length <= 14,
        data: t.dangerCounts || [],
        lineStyle: {
          width: 2.5,
          color: '#1890ff',
          shadowColor: 'rgba(24, 144, 255, 0.35)',
          shadowBlur: 8
        },
        itemStyle: { color: '#1890ff', borderColor: '#fff', borderWidth: 1.5 },
        areaStyle: { color: buildAreaGradient('24, 144, 255') },
        emphasis: { focus: 'series', scale: true }
      },
      {
        name: '报警',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: dates.length <= 14,
        data: t.alarmCounts || [],
        lineStyle: {
          width: 2.5,
          color: '#ff7875',
          shadowColor: 'rgba(255, 120, 117, 0.35)',
          shadowBlur: 8
        },
        itemStyle: { color: '#ff7875', borderColor: '#fff', borderWidth: 1.5 },
        areaStyle: { color: buildAreaGradient('255, 120, 117') },
        emphasis: { focus: 'series', scale: true }
      }
    ]
  }
}

const renderChart = (t) => {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildChartOption(t), true)
}

const load = async () => {
  loading.value = true
  try {
    const [st, ar, al, tr] = await Promise.all([
      safeDashboardStat(),
      safeDashboardAreaStatus(),
      safeDashboardRealtimeAlarm(),
      safeDashboardTrend()
    ])
    statData.value = st.data || {}
    areas.value = ar.data || []
    alarms.value = al.data || []
    await nextTick()
    renderChart(tr.data || {})
    chart?.resize()
  } finally {
    loading.value = false
  }
}

const onResize = () => chart?.resize()

onMounted(() => {
  load()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  chart?.dispose()
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped lang="less">
@import url('../../../styles/element.less');

.sd-page {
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

.page-card--overview {
  flex: 1.05;
}

.page-card--chart {
  flex: 0.95;
}

.sd-dashboard {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.sd-dashboard--overview {
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: calc(4 * 100vw / var(--design-w));
}

.sd-dashboard--chart {
  min-height: 0;
}

.sd-head {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  flex-wrap: wrap;
}

.sd-head__text {
  min-width: 0;
  flex: 1;
}

.sd-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
  line-height: 1.35;
}

.sd-desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.sd-refresh-btn {
  --el-button-size: max(28px, calc(32 * 100vh / var(--design-h)));
  min-height: max(28px, calc(32 * 100vh / var(--design-h)));
  padding: calc(6 * 100vh / var(--design-h)) calc(18 * 100vw / var(--design-w));
  border-radius: var(--app-filter-bar-radius);
  font-size: max(13px, calc(13 * 100vw / var(--design-w)));
  font-weight: 500;
}

.sd-section {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  min-width: 0;
}

.sd-overview-body {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
}

.sd-section__title {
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

.sd-kpi-grid {
  --sd-kpi-value-size: calc(20 * 100vw / var(--design-w));
  --sd-kpi-label-size: calc(13 * 100vw / var(--design-w));
  --sd-kpi-sub-size: calc(12 * 100vw / var(--design-w));
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: calc(8 * 100vw / var(--design-w));
}

.sd-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(64 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(6 * 100vh / var(--design-h));
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
    rgba(24, 144, 255, 0.06);
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &::after {
    content: '';
    position: absolute;
    top: -28%;
    right: -12%;
    width: 58%;
    height: 85%;
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.18) 0%, transparent 72%);
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.1);
  }
}

.sd-kpi--normal {
  border-left: calc(3 * 100vw / var(--design-w)) solid #1890ff;
}

.sd-kpi--warning {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);
  border-left: calc(3 * 100vw / var(--design-w)) solid #faad14;

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.18) 0%, transparent 72%);
  }

  .sd-kpi__value {
    color: #d48806;
  }
}

.sd-kpi--alarm {
  background: linear-gradient(135deg, #fff1f0 0%, #fffafa 52%, #ffecec 100%);
  border-left: calc(3 * 100vw / var(--design-w)) solid #ff4d4f;

  &::after {
    background: radial-gradient(ellipse at center, rgba(255, 77, 79, 0.16) 0%, transparent 72%);
  }

  .sd-kpi__value {
    color: #cf1322;
  }
}

.sd-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(6 * 100vw / var(--design-w));
  min-width: 0;
}

.sd-kpi__label {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  font-size: max(13px, var(--sd-kpi-label-size));
  font-weight: 400;
  color: #333;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sd-kpi__value {
  position: relative;
  z-index: 1;
  font-size: max(15px, var(--sd-kpi-value-size));
  font-weight: 700;
  color: #096dd9;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sd-kpi__sub {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, var(--sd-kpi-sub-size));
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}

.sd-kpi__sub--normal {
  color: #389e0d;
  background: rgba(82, 196, 26, 0.12);
}

.sd-kpi__sub--warning {
  color: #d48806;
  background: rgba(250, 173, 20, 0.14);
}

.sd-kpi__sub--alarm {
  color: #cf1322;
  background: rgba(255, 77, 79, 0.12);
}

.sd-area-grid {
  --sd-area-name-size: calc(14 * 100vw / var(--design-w));
  --sd-area-status-size: calc(13 * 100vw / var(--design-w));
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  gap: calc(10 * 100vw / var(--design-w));
  overflow-x: auto;
  overflow-y: hidden;
}

.sd-area-card {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  flex: 1 1 0;
  min-width: calc(140 * 100vw / var(--design-w));
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: calc(10 * 100vw / var(--design-w));
  min-height: calc(64 * 100vh / var(--design-h));
  height: calc(64 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.12);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &::after {
    content: '';
    position: absolute;
    top: -20%;
    right: -10%;
    width: 50%;
    height: 80%;
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.12);
  }
}

.sd-area-card--0 {
  background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.14) 0%, transparent 72%);
  }
}

.sd-area-card--1 {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff1d6 100%);
  border-color: rgba(250, 173, 20, 0.2);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.16) 0%, transparent 72%);
  }
}

.sd-area-card--2 {
  background: linear-gradient(135deg, #fff1f0 0%, #fffafa 52%, #ffecec 100%);
  border-color: rgba(255, 77, 79, 0.22);

  &::after {
    background: radial-gradient(ellipse at center, rgba(255, 77, 79, 0.14) 0%, transparent 72%);
  }
}

.sd-area-card__head {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
}

.sd-area-card__name {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  font-size: max(13px, var(--sd-area-name-size));
  color: #333;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sd-area-card__dot {
  flex-shrink: 0;
  width: calc(10 * 100vw / var(--design-w));
  height: calc(10 * 100vw / var(--design-w));
  min-width: 8px;
  min-height: 8px;
  border-radius: 50%;
  background: #52c41a;
  box-shadow: 0 0 0 calc(2 * 100vw / var(--design-w)) rgba(82, 196, 26, 0.2);
}

.sd-area-card__status {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, var(--sd-area-status-size));
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}

.sd-area-card__status--0 {
  color: #389e0d;
  background: rgba(82, 196, 26, 0.12);
}

.sd-area-card__status--1 {
  color: #d48806;
  background: rgba(250, 173, 20, 0.14);
}

.sd-area-card__status--2 {
  color: #cf1322;
  background: rgba(255, 77, 79, 0.12);
}

.sd-area-card--1 .sd-area-card__dot {
  background: #faad14;
  box-shadow: 0 0 0 3px rgba(250, 173, 20, 0.25);
}

.sd-area-card--2 .sd-area-card__dot {
  background: #ff7875;
  box-shadow: 0 0 0 3px rgba(255, 120, 117, 0.25);
}

.sd-chart-row {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
}

.sd-panel {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

/* 与 TablePage .app-list-table 一致 */
.sd-table-wrap {
  --sd-table-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-font-size: var(--sd-table-font-size);
  flex: 1;
  min-height: 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;
  background: #fff;

  .app-list-table();

  :deep(.el-table) {
    --el-font-size-base: var(--sd-table-font-size);
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    cursor: pointer;
  }

  :deep(.el-table__body .el-table__cell > .cell.el-tooltip) {
    width: 100% !important;
    max-width: 100%;
    box-sizing: border-box;
  }

  :deep(.el-table__body .el-table__cell.is-left > .cell) {
    text-align: left;
  }

  :deep(.el-table__body .el-table__cell.is-center > .cell) {
    text-align: center;
  }

  :deep(.el-table__body .el-table__cell.is-right > .cell) {
    text-align: right;
  }

  :deep(.el-table__body-wrapper) {
    overflow-y: auto;
    overflow-x: hidden;
  }
}

.sd-panel-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
}

.sd-chart-wrap {
  position: relative;
  flex: 1;
  min-height: calc(240 * 100vh / var(--design-h));
  box-sizing: border-box;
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

.sd-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.sd-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.sd-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.sd-chart {
  position: relative;
  z-index: 0;
  width: 100%;
  height: 100%;
  min-height: calc(220 * 100vh / var(--design-h));
}

.sd-empty {
  padding: calc(8 * 100vh / var(--design-h)) 0;
}

.sd-footer-note {
  flex-shrink: 0;
  margin: 0;
  text-align: center;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  color: #909399;
}

@media (max-width: 1200px) {
  .sd-chart-row {
    grid-template-columns: 1fr;
  }

  .sd-kpi-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .sd-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
