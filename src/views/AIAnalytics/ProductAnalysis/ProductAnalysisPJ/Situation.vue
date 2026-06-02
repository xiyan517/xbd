<template>
  <div class="situation-page">
    <!-- 筛选栏：简洁横条 -->
    <div class="toolbar">
      <el-date-picker
        v-model="filters.month"
        type="month"
        value-format="YYYY-MM"
        placeholder="选择月份"
        class="toolbar-date"
      />
      <el-button type="primary">查询</el-button>
      <el-button type="success" plain @click="showNoPermission">导入分析</el-button>
    </div>

    <!-- 概况指标：6 张卡片，2 行 x 3 列 -->
    <div class="kpi-grid">
      <div
        v-for="item in overview"
        :key="item.label"
        class="kpi-card"
        :style="{ '--accent': item.color }"
      >
        <div class="kpi-value">{{ item.value }}</div>
        <div class="kpi-label">{{ item.label.replace(/\n/g, ' ') }}</div>
        <div class="kpi-meta">
          <span class="kpi-score">{{ item.score }}分</span>
          <span :class="['kpi-trend', item.isUp ? 'up' : 'down']">
            {{ item.diff }}{{ item.isUp ? '↑' : '↓' }}
          </span>
        </div>
      </div>
    </div>

    <!-- 总评分 + 扣分 TOP3：左右两栏 -->
    <div class="main-row">
      <div class="panel score-panel">
        <div class="panel-title">总评分</div>
        <div class="score-content">
          <div class="gauge-wrap">
            <div ref="gaugeChart" class="gauge-dom"></div>
            <div class="gauge-caption">总得分</div>
          </div>
          <div ref="barChart" class="bar-dom"></div>
        </div>
      </div>
      <div class="panel top3-panel">
        <div class="panel-title">扣分 TOP3</div>
        <ul class="top3-list">
          <li v-for="(item, idx) in top3" :key="idx" class="top3-item">
            <span class="top3-rank" :class="'rank-' + (idx + 1)">{{ idx + 1 }}</span>
            <div class="top3-body">
              <div class="top3-name">{{ item.name }}</div>
              <div class="top3-nums">
                得分 <strong>{{ item.score }}</strong>
                <span class="sep">扣分</span>
                <strong class="deduct">{{ item.deduct }}</strong>
              </div>
              <div v-if="item.remark" class="top3-remark" :title="item.remark">{{ item.remark }}</div>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- 分项指标 -->
    <div class="panel chart-panel">
      <div class="panel-head">
        <span class="panel-title">分项指标</span>
        <div class="panel-actions">
          <el-button
            v-for="btn in indicatorBtns"
            :key="btn"
            size="small"
            :type="activeIndicator === btn ? 'primary' : 'default'"
            @click="showNoPermission"
          >
            {{ btn }}
          </el-button>
        </div>
      </div>
      <div ref="lineChart" class="line-dom"></div>
    </div>

    <el-dialog v-model="dialogVisible" fullscreen>
      <SituationAnalyse v-if="dialogVisible" @close="dialogVisible = false" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import SituationAnalyse from './SituationAnalyse.vue'

const props = defineProps({
  tabVisible: { type: Boolean, default: true }
})

function showNoPermission() {
  ElMessage.warning('权限不足')
}

const filters = ref({ month: '2025-11' })
const dialogVisible = ref(false)
const activeIndicator = ref('产量')
const indicatorBtns = ['产量', '效率', '质量', '消耗', '管理']

const overview = [
  { label: '原煤调入量\n（万吨）', value: '116.86', score: 86.86, weight: 87, color: '#2ecc71', diff: '12.7', isUp: true },
  { label: '精煤外销量\n（万吨）', value: '53.77', score: 87.54, weight: 88, color: '#3498db', diff: '12.3', isUp: false },
  { label: '精煤产率\n（折水）', value: '44.56', score: 71.2, weight: 71, color: '#e67e22', diff: '16.1', isUp: false },
  { label: '精煤灰分区间\n合格率（%）', value: '98.48', score: 100, weight: 100, color: '#e74c3c', diff: '01', isUp: false },
  { label: '原煤灰分（%）', value: '44.03', score: 69.7, weight: 70, color: '#9b59b6', diff: '13.8', isUp: false },
  { label: '煤质煤种合格率（%）', value: '100', score: 100, weight: 100, color: '#1abc9c', diff: '01', isUp: false }
]

const top3 = [
  { name: '氯化钙(g/吨原煤)东区', score: 0, deduct: 100, remark: '絮凝剂和氯化钙:东西区未完成考核值,一是袁—8煤、临涣煤、青东煤、桃园原煤的煤泥含量高,特别是当临涣焦煤配洗时其63...' },
  { name: '西区普焦外运精煤平均灰分(%)', score: 9.19, deduct: 90.81, remark: '精煤灰分区间合格率98.48%,其中东区97.63%,西区98.79%。东区考核精煤区间合格率98%,西区考核精煤区间合格率96%,...' },
  { name: '氯化钙(g/吨原煤)西区', score: 41.14, deduct: 58.86, remark: '絮凝剂和氯化钙:东西区未完成考核值,一是袁—8煤、临涣煤、青东煤、桃园原煤的煤泥含量高,特别是当临涣焦煤配洗时其63...' }
]

const gaugeChart = ref(null)
const barChart = ref(null)
const lineChart = ref(null)
const totalScore = 84.55
const barCategories = ['产量', '管理', '消耗', '效率', '质量']
const barLastMonth = [180, 280, 680, 150, 1600]
const barThisMonth = [180, 290, 580, 180, 1680]
const lineMonths = ['2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11']
const lineRawCoal = [120, 125, 118, 132, 128, 135, 130, 122, 113, 126, 117]
const lineCleanCoal = [100, 105, 102, 110, 108, 112, 108, 105, 98, 109, 104]

function initCharts() {
  if (gaugeChart.value) {
    const gauge = echarts.init(gaugeChart.value)
    gauge.setOption({
      series: [{
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        progress: { show: true, width: 12 },
        axisLine: { lineStyle: { width: 12, color: [[0.6, '#f87171'], [0.8, '#fbbf24'], [1, '#4ade80']] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { show: true, width: 4, length: '55%' },
        detail: { formatter: '{value}', fontSize: 28, fontWeight: 'bold', color: '#1e293b', offsetCenter: [0, '65%'] },
        data: [{ value: totalScore }]
      }]
    })
  }
  if (barChart.value) {
    const bar = echarts.init(barChart.value)
    bar.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['上月', '本月'], top: 0, textStyle: { fontSize: 12 } },
      grid: { left: '8%', right: '6%', bottom: '8%', top: '15%', containLabel: true },
      xAxis: { type: 'category', data: barCategories, axisLabel: { fontSize: 11 } },
      yAxis: { type: 'value', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
      series: [
        { name: '上月', type: 'bar', barWidth: '28%', data: barLastMonth, itemStyle: { color: '#94a3b8', borderRadius: [4, 4, 0, 0] } },
        { name: '本月', type: 'bar', barWidth: '28%', data: barThisMonth, itemStyle: { color: '#2d5a87', borderRadius: [4, 4, 0, 0] } }
      ]
    })
  }
  if (lineChart.value) {
    const line = echarts.init(lineChart.value)
    line.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['精煤外销量(万吨)', '原煤调入量(万吨)'], top: 0, textStyle: { fontSize: 12 } },
      grid: { left: '8%', right: '6%', bottom: '8%', top: '15%', containLabel: true },
      xAxis: { type: 'category', boundaryGap: false, data: lineMonths, axisLabel: { fontSize: 11 } },
      yAxis: { type: 'value', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
      series: [
        { name: '原煤调入量(万吨)', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, data: lineRawCoal, itemStyle: { color: '#2d5a87' }, lineStyle: { width: 2 } },
        { name: '精煤外销量(万吨)', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, data: lineCleanCoal, itemStyle: { color: '#16a34a' }, lineStyle: { width: 2 } }
      ]
    })
  }
}

function resizeCharts() {
  nextTick(() => {
    ;[lineChart, gaugeChart, barChart].forEach((refEl) => {
      if (refEl.value) {
        const instance = echarts.getInstanceByDom(refEl.value)
        if (instance) instance.resize()
      }
    })
  })
}

watch(() => props.tabVisible, (visible) => {
  if (visible) {
    // 切换回本 tab 时容器重新显示，需 resize 图表否则分项指标等不显示
    setTimeout(resizeCharts, 50)
  }
})

onMounted(() => {
  nextTick(() => {
    initCharts()
    setTimeout(resizeCharts, 100)
  })
})
</script>

<style scoped>
.situation-page {
  min-height: 400px;
  padding: 0;
}

/* 筛选栏 */
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e2e8f0;
}
.toolbar-date {
  width: 160px;
}
.toolbar-date :deep(.el-input__wrapper) {
  border-radius: 8px;
}

/* KPI 卡片网格 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}
.kpi-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px 24px;
  border-left: 4px solid var(--accent, #64748b);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  transition: box-shadow 0.2s, transform 0.2s;
}
.kpi-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}
.kpi-value {
  font-size: 26px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.02em;
  line-height: 1.2;
  margin-bottom: 6px;
}
.kpi-label {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 10px;
  line-height: 1.4;
}
.kpi-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}
.kpi-score {
  color: #475569;
  font-weight: 600;
}
.kpi-trend {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}
.kpi-trend.up {
  background: #fef2f2;
  color: #dc2626;
}
.kpi-trend.down {
  background: #f0fdf4;
  color: #16a34a;
}

/* 主内容区：总评分 + TOP3 */
.main-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 24px;
}
.panel {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  border: 1px solid #f1f5f9;
}
.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
}

/* 总评分：仪表盘 + 柱状图 */
.score-content {
  display: flex;
  align-items: center;
  gap: 24px;
  min-height: 320px;
}
.gauge-wrap {
  flex-shrink: 0;
  width: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.gauge-dom {
  width: 160px;
  height: 140px;
}
.gauge-caption {
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
}
.bar-dom {
  flex: 1;
  min-width: 0;
  height: 280px;
}

/* 扣分 TOP3 */
.top3-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.top3-item {
  display: flex;
  gap: 14px;
  padding: 16px 0;
  border-bottom: 1px solid #f1f5f9;
}
.top3-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.top3-item:first-child {
  padding-top: 0;
}
.top3-rank {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: #fff;
}
.top3-rank.rank-1 { background: #dc2626; }
.top3-rank.rank-2 { background: #ea580c; }
.top3-rank.rank-3 { background: #2563eb; }
.top3-body {
  flex: 1;
  min-width: 0;
}
.top3-name {
  font-size: 14px;
  font-weight: 500;
  color: #1e293b;
  margin-bottom: 6px;
}
.top3-nums {
  font-size: 13px;
  color: #64748b;
}
.top3-nums strong {
  color: #334155;
  margin: 0 4px;
}
.top3-nums .deduct {
  color: #dc2626;
}
.top3-nums .sep {
  margin-left: 12px;
}
.top3-remark {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 6px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 分项指标 */
.chart-panel {
  margin-bottom: 0;
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
}
.panel-head .panel-title {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}
.panel-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.line-dom {
  height: 340px;
}

@media (max-width: 1200px) {
  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .main-row {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 768px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }
  .toolbar {
    flex-wrap: wrap;
  }
}
</style>
