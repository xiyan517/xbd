<template>
  <BoardShell title="设备健康诊断" active-code="equipment" :loading="loading">
    <div class="equip-board">
      <div class="equip-kpi-row">
        <div class="equip-kpi equip-kpi--total">
          <div class="equip-kpi__icon">🗄</div>
          <div class="equip-kpi__body">
            <div class="equip-kpi__label">设备总数</div>
            <div class="equip-kpi__value">{{ s.total }}<small>台</small></div>
          </div>
        </div>
        <div class="equip-kpi equip-kpi--running">
          <div class="equip-kpi__icon">▶</div>
          <div class="equip-kpi__body">
            <div class="equip-kpi__label">运行设备</div>
            <div class="equip-kpi__value">{{ s.running }}<small>台</small></div>
          </div>
        </div>
        <div class="equip-kpi equip-kpi--stopped">
          <div class="equip-kpi__icon">⏻</div>
          <div class="equip-kpi__body">
            <div class="equip-kpi__label">停机设备</div>
            <div class="equip-kpi__value">{{ s.stopped }}<small>台</small></div>
          </div>
        </div>
        <div class="equip-kpi equip-kpi--alarm">
          <div class="equip-kpi__icon">🔔</div>
          <div class="equip-kpi__body">
            <div class="equip-kpi__label">报警设备</div>
            <div class="equip-kpi__value">{{ s.alarming }}<small>台</small></div>
          </div>
        </div>
      </div>

      <div class="equip-mid">
        <CockpitPanel title="故障排行 TOP10" class="equip-rank-panel" fill>
          <div class="equip-rank-wrap">
            <table v-if="data.faultTop.length" class="equip-rank-table">
              <thead>
                <tr>
                  <th class="col-rank">排名</th>
                  <th class="col-name">设备名称</th>
                  <th class="col-count">故障次数</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in data.faultTop" :key="r.code || i">
                  <td class="col-rank">{{ i + 1 }}</td>
                  <td class="col-name" :title="r.name">{{ r.name }}</td>
                  <td class="col-count">
                    <div class="equip-rank-bar">
                      <div
                        class="equip-rank-bar__fill"
                        :style="{ width: barPct(r.count, maxFault) + '%' }"
                      ></div>
                      <div class="equip-rank-bar__text">{{ r.count }}次</div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <div v-else class="equip-empty">暂无故障排行数据</div>
          </div>
        </CockpitPanel>

        <CockpitPanel title="设备状态分布" class="equip-status-panel" fill>
          <div class="equip-status-chart" ref="statusRef"></div>
        </CockpitPanel>

        <CockpitPanel title="报警排行 TOP10" class="equip-rank-panel" fill>
          <div class="equip-rank-wrap">
            <table v-if="data.alarmTop.length" class="equip-rank-table">
              <thead>
                <tr>
                  <th class="col-rank">排名</th>
                  <th class="col-name">设备名称</th>
                  <th class="col-count">报警次数</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in data.alarmTop" :key="r.code || i">
                  <td class="col-rank">{{ i + 1 }}</td>
                  <td class="col-name" :title="r.name">{{ r.name }}</td>
                  <td class="col-count">
                    <div class="equip-rank-bar equip-rank-bar--alarm">
                      <div
                        class="equip-rank-bar__fill"
                        :style="{ width: barPct(r.count, maxAlarm) + '%' }"
                      ></div>
                      <div class="equip-rank-bar__text">{{ r.count }}次</div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <div v-else class="equip-empty">暂无报警排行数据</div>
          </div>
        </CockpitPanel>
      </div>

      <CockpitPanel title="设备运行趋势" class="equip-trend-panel">
        <div class="equip-trend-chart" ref="trendRef"></div>
      </CockpitPanel>
    </div>
  </BoardShell>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { cockpitBoardEquipment } from '@/api/cockpit'
import BoardShell from './BoardShell.vue'
import CockpitPanel from '../components/CockpitPanel.vue'
import {
  buildEquipmentStatusDonutOption,
  buildMultiLineOption,
  initCockpitChart
} from '../utils/cockpitChart'

const loading = ref(false)
const data = reactive({
  summary: { total: 0, running: 0, stopped: 0, alarming: 0, maintenance: 0 },
  faultTop: [],
  statusDist: {},
  alarmTop: [],
  runTrend: []
})

const s = computed(() => data.summary || {})
const maxFault = computed(() => Math.max(1, ...(data.faultTop || []).map((r) => r.count || 0)))
const maxAlarm = computed(() => Math.max(1, ...(data.alarmTop || []).map((r) => r.count || 0)))

const statusRef = ref()
const trendRef = ref()
const charts = []

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] !== undefined) return obj[k]
  }
  return undefined
}

function mapRank(list) {
  return (Array.isArray(list) ? list : []).map((r) => ({
    code: r.code ?? r.Code,
    name: r.name ?? r.Name ?? r.code ?? r.Code ?? '—',
    count: pick(r, 'count', 'Count') ?? 0
  }))
}

function pct(part, total) {
  if (!total) return 0
  return Math.round((part / total) * 1000) / 10
}

function barPct(count, max) {
  return Math.min(100, Math.round(((count || 0) / max) * 100))
}

function mapData(raw) {
  const d = raw || {}
  const sum = d.summary ?? d.Summary ?? {}
  data.summary = {
    total: pick(sum, 'total', 'Total') ?? 0,
    running: pick(sum, 'running', 'Running') ?? 0,
    stopped: pick(sum, 'stopped', 'Stopped') ?? 0,
    alarming: pick(sum, 'alarming', 'Alarming') ?? 0,
    maintenance: pick(sum, 'maintenance', 'Maintenance') ?? 0
  }
  data.faultTop = mapRank(d.faultTop ?? d.FaultTop)
  data.alarmTop = mapRank(d.alarmTop ?? d.AlarmTop)
  data.statusDist = d.statusDist ?? d.StatusDist ?? {}
  data.runTrend = (d.runTrend ?? d.RunTrend ?? []).map((t) => ({
    date: t.date ?? t.Date,
    running: pick(t, 'running', 'Running') ?? 0,
    stopped: pick(t, 'stopped', 'Stopped') ?? 0,
    alarming: pick(t, 'alarming', 'Alarming') ?? 0,
    maintenance: pick(t, 'maintenance', 'Maintenance') ?? 0
  }))
}

function statusItems() {
  const st = data.statusDist || {}
  const total = pick(st, 'total', 'Total') || s.value.total || 0
  const running = pick(st, 'running', 'Running') ?? s.value.running ?? 0
  const stopped = pick(st, 'stopped', 'Stopped') ?? s.value.stopped ?? 0
  const alarming = pick(st, 'alarming', 'Alarming') ?? s.value.alarming ?? 0
  const maintenance = pick(st, 'maintenance', 'Maintenance') ?? s.value.maintenance ?? 0
  return [
    { name: `运行 ${pct(running, total)}%`, value: running },
    { name: `停机 ${pct(stopped, total)}%`, value: stopped },
    { name: `报警 ${pct(alarming, total)}%`, value: alarming },
    { name: `维护 ${pct(maintenance, total)}%`, value: maintenance }
  ].filter((x) => x.value > 0 || total === 0)
}

function renderCharts() {
  charts.forEach((c) => c?.dispose())
  charts.length = 0

  const total = s.value.total || 0
  if (statusRef.value) {
    charts.push(
      initCockpitChart(
        statusRef.value,
        buildEquipmentStatusDonutOption(statusItems(), `${total}\n设备总数`)
      )
    )
  }

  const tr = data.runTrend || []
  if (trendRef.value && tr.length) {
    charts.push(
      initCockpitChart(
        trendRef.value,
        buildMultiLineOption(
          tr.map((t) => t.date),
          [
            { name: '运行设备', data: tr.map((t) => t.running), color: '#5dffb0' },
            { name: '停机设备', data: tr.map((t) => t.stopped), color: '#ffb347' },
            { name: '报警设备', data: tr.map((t) => t.alarming), color: '#ff4d6a' },
            { name: '维护设备', data: tr.map((t) => t.maintenance), color: '#8b95a8' }
          ]
        )
      )
    )
  }
}

async function load() {
  loading.value = true
  try {
    const res = await cockpitBoardEquipment()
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
@import '../styles/equipment-board.less';
</style>
