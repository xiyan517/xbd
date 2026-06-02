<template>
  <BoardShell title="智能报警看板" active-code="alarm" :loading="loading">
    <div class="alarm-board">
      <!-- 顶部 KPI -->
      <div class="alarm-kpi-row">
        <div class="alarm-kpi alarm-kpi--total">
          <div class="alarm-kpi__icon">🔔</div>
          <div class="alarm-kpi__body">
            <div class="alarm-kpi__label">报警总数</div>
            <div class="alarm-kpi__value">{{ s.total }}</div>
          </div>
        </div>
        <div class="alarm-kpi alarm-kpi--pending">
          <div class="alarm-kpi__icon">!</div>
          <div class="alarm-kpi__body">
            <div class="alarm-kpi__label">未处理</div>
            <div class="alarm-kpi__value">{{ s.unprocessed }}</div>
          </div>
        </div>
        <div class="alarm-kpi alarm-kpi--processing">
          <div class="alarm-kpi__icon">⚠</div>
          <div class="alarm-kpi__body">
            <div class="alarm-kpi__label">处理中</div>
            <div class="alarm-kpi__value">{{ s.processing }}</div>
          </div>
        </div>
        <div class="alarm-kpi alarm-kpi--done">
          <div class="alarm-kpi__icon">✓</div>
          <div class="alarm-kpi__body">
            <div class="alarm-kpi__label">已处理</div>
            <div class="alarm-kpi__value">{{ s.processed }}</div>
          </div>
        </div>
      </div>

      <!-- 中部：左图 + 中心枢纽 + 右图 -->
      <div class="alarm-mid">
        <div class="alarm-side">
          <CockpitPanel title="报警排行（今日）" class="alarm-chart-box" fill>
            <div class="alarm-chart" ref="rankRef"></div>
          </CockpitPanel>
          <CockpitPanel title="报警趋势（24小时）" class="alarm-chart-box" fill>
            <div class="alarm-chart" ref="trendRef"></div>
          </CockpitPanel>
        </div>

        <div class="alarm-hub-wrap">
          <div class="alarm-hub">
            <div class="alarm-hub__core">智能<br />报警中心</div>
            <div
              v-for="(node, i) in hubNodes"
              :key="node.name"
              class="alarm-hub__node"
              :style="hubPos(i, hubNodes.length)"
            >
              <div class="alarm-hub__node-icon">{{ node.icon }}</div>
              <div class="alarm-hub__node-label">{{ node.name }}</div>
              <div class="alarm-hub__node-count">{{ node.count }}</div>
            </div>
          </div>
        </div>

        <div class="alarm-side">
          <CockpitPanel title="报警分类统计" class="alarm-chart-box" fill>
            <div class="alarm-chart" ref="catRef"></div>
          </CockpitPanel>
          <CockpitPanel title="报警状态统计" class="alarm-chart-box" fill>
            <div class="alarm-chart" ref="statusRef"></div>
          </CockpitPanel>
        </div>
      </div>

      <!-- 底部列表 -->
      <CockpitPanel title="报警列表（最新）" class="alarm-list-panel">
        <div class="alarm-list-wrap">
          <table class="alarm-table">
            <thead>
              <tr>
                <th>报警时间</th>
                <th>报警类型</th>
                <th>报警级别</th>
                <th>报警内容</th>
                <th>报警位置</th>
                <th>触发设备/人员</th>
                <th>处理状态</th>
                <th>处理人</th>
                <th>处理时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in data.details" :key="i">
                <td>{{ r.alarmTime }}</td>
                <td>{{ r.type }}</td>
                <td :class="levelClass(r.level)">{{ r.level }}</td>
                <td>{{ r.content }}</td>
                <td>{{ r.location }}</td>
                <td>{{ r.trigger }}</td>
                <td :class="statusClass(r.status)">{{ r.status }}</td>
                <td>{{ r.handler }}</td>
                <td>{{ r.handleTime }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CockpitPanel>
    </div>
  </BoardShell>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { cockpitBoardAlarm } from '@/api/cockpit'
import BoardShell from './BoardShell.vue'
import CockpitPanel from '../components/CockpitPanel.vue'
import {
  buildDonutOption,
  buildHBarRankOption,
  buildMultiLineOption,
  buildStatusDonutOption,
  initCockpitChart
} from '../utils/cockpitChart'

/** 仅展示图标；分类名称与数量由接口 hubCategories 返回（实际业务五类） */
const CATEGORY_ICONS = {
  设备报警: '⚙',
  环境报警: '🌿',
  能耗报警: '⚡',
  隐患: '⚠',
  其他: '●'
}

const loading = ref(false)
const data = reactive({
  summary: { total: 0, unprocessed: 0, processing: 0, processed: 0 },
  rank: [],
  categoryStats: [],
  statusStats: [],
  trend24h: [],
  hubCategories: [],
  details: []
})

const s = computed(() => data.summary || {})

const hubNodes = computed(() =>
  (data.hubCategories || []).map((h) => ({
    name: h.name,
    count: h.count ?? 0,
    icon: CATEGORY_ICONS[h.name] || '●'
  }))
)

const rankRef = ref()
const trendRef = ref()
const catRef = ref()
const statusRef = ref()
const charts = []

function hubPos(index, total) {
  const n = total || 1
  const step = 360 / n
  const deg = -90 + index * step
  const rad = (deg * Math.PI) / 180
  const rx = 38
  const ry = 42
  const left = 50 + rx * Math.cos(rad)
  const top = 50 + ry * Math.sin(rad)
  return { left: `${left}%`, top: `${top}%` }
}

function levelClass(level) {
  if (level === '严重') return 'lv-serious'
  if (level === '重要') return 'lv-important'
  return 'lv-normal'
}

function statusClass(status) {
  if (status === '未处理') return 'st-pending'
  if (status === '处理中') return 'st-processing'
  return 'st-done'
}

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] !== undefined) return obj[k]
  }
  return undefined
}

function mapData(raw) {
  const d = raw || {}
  data.summary = {
    total: pick(d.summary, 'total', 'Total') ?? 0,
    unprocessed: pick(d.summary, 'unprocessed', 'Unprocessed') ?? 0,
    processing: pick(d.summary, 'processing', 'Processing') ?? 0,
    processed: pick(d.summary, 'processed', 'Processed') ?? 0
  }
  data.rank = d.rank ?? d.Rank ?? []
  data.categoryStats = d.categoryStats ?? d.CategoryStats ?? []
  data.statusStats = d.statusStats ?? d.StatusStats ?? []
  data.trend24h = d.trend24h ?? d.Trend24h ?? d.trend ?? d.Trend ?? []
  data.hubCategories = d.hubCategories ?? d.HubCategories ?? []
  data.details = (d.details ?? d.Details ?? []).map((r) => ({
    alarmTime: r.alarmTime ?? r.AlarmTime,
    type: r.type ?? r.Type,
    level: r.level ?? r.Level,
    content: r.content ?? r.Content,
    location: r.location ?? r.Location ?? '—',
    trigger: r.trigger ?? r.Trigger ?? r.deviceCode ?? r.DeviceCode ?? '—',
    status: r.status ?? r.Status,
    handler: r.handler ?? r.Handler ?? '—',
    handleTime: r.handleTime ?? r.HandleTime ?? '—'
  }))
}

function renderCharts() {
  charts.forEach((c) => c?.dispose())
  charts.length = 0

  const rank = data.rank || []
  if (rankRef.value && rank.length) {
    charts.push(
      initCockpitChart(
        rankRef.value,
        buildHBarRankOption(
          rank.map((r) => r.name),
          rank.map((r) => r.count)
        )
      )
    )
  }

  const tr = data.trend24h || []
  if (trendRef.value && tr.length) {
    charts.push(
      initCockpitChart(
        trendRef.value,
        buildMultiLineOption(
          tr.map((t) => t.time),
          [
            { name: '报警总数', data: tr.map((t) => t.total), color: '#ff4d6a' },
            { name: '未处理', data: tr.map((t) => t.unprocessed), color: '#ff6b6b' },
            { name: '处理中', data: tr.map((t) => t.processing ?? 0), color: '#ffb347' },
            { name: '已处理', data: tr.map((t) => t.processed), color: '#5dffb0' }
          ]
        )
      )
    )
  }

  const cats = data.categoryStats || []
  if (catRef.value && cats.length) {
    charts.push(
      initCockpitChart(
        catRef.value,
        buildDonutOption(
          cats.map((c) => ({ name: `${c.name} ${c.percent}%`, value: c.count })),
          `${s.value.total}\n总计`
        )
      )
    )
  }

  const sts = data.statusStats || []
  if (statusRef.value && sts.length) {
    charts.push(
      initCockpitChart(
        statusRef.value,
        buildStatusDonutOption(
          sts.map((x) => ({ name: `${x.name} ${x.percent}%`, value: x.count })),
          `${s.value.total}\n总计`
        )
      )
    )
  }
}

async function load() {
  loading.value = true
  try {
    const res = await cockpitBoardAlarm()
    if (res?.code === 200) {
      mapData(res.data)
      await nextTick()
      renderCharts()
    } else ElMessage.error(res?.msg || '加载失败')
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
onUnmounted(() => charts.forEach((c) => c?.dispose()))
</script>

<style scoped lang="less">
@import '../styles/alarm-board.less';
</style>
