<template>
  <div class="health-score-page">
    <div class="health-score__head">
      <div class="db-tabs db-tabs--sub">
        <button
          v-for="item in modelTabs"
          :key="item.name"
          type="button"
          class="db-tab"
          :class="{ 'db-tab--active': modelTab === item.name }"
          :title="item.label"
          @click="modelTab = item.name"
        >
          <span class="db-tab__label">{{ item.label }}</span>
        </button>
      </div>
      <template v-if="modelTab === 'overview'">
        <SearchBox
          class="health-score__search"
          :search-list="scoreSearchList"
          :show-reset="true"
          :reset-search="true"
          @search="onScoreSearch"
          @reset="onScoreReset"
        />
      </template>
    </div>

    <div v-show="modelTab === 'overview'" class="health-score__panel">
      <div class="sit-panel health-score-table">
        <div class="health-score-table__body">
          <TablePage
            ref="scoreTableRef"
            class="health-score-table__page"
            :table-height="0"
            :table-params="scoreTableParams"
            @db-selected="openHealthDetail"
            @button-handle="onScoreTableAction"
          />
        </div>
      </div>
    </div>

    <div v-show="modelTab === 'config'" class="health-score__panel health-score__panel--config">
      <profile-config-panel
        v-model="healthConfig"
        @save="onSaveConfig"
        @reset="onResetConfig"
      />
    </div>

    <Dialog
      v-model="detailVisible"
      title="健康指数构成"
      class="health-detail-dialog"
      :width="healthDetailDialogWidth"
      align-center
      destroy-on-close
      append-to-body
    >
      <div v-if="currentRow" class="health-detail-dialog__body">
        <div class="health-detail-section">
          <div class="health-detail-section__title">综合评分</div>
          <el-form
            class="health-detail-form health-detail-form--detail"
            :model="currentRow"
            :label-width="healthDetailLabelWidth"
            label-position="left"
          >
            <el-form-item label="设备：">
              <span class="health-detail-form__text">
                {{ currentRow.name }}（{{ currentRow.location }}）
              </span>
            </el-form-item>
            <el-form-item label="健康指数：">
              <span class="health-detail-form__text health-detail-form__text--score" :class="currentRow.riskLevel">
                {{ currentRow.score }}
              </span>
              <el-tag :type="currentRow.riskTagType" size="small" effect="plain">
                {{ currentRow.riskLabel }}
              </el-tag>
            </el-form-item>
            <el-form-item label="评分方案：">
              <span class="health-detail-form__text">{{ currentRow.profileName || '—' }}</span>
            </el-form-item>
          </el-form>
        </div>

        <div class="health-detail-section">
          <div class="health-detail-section__title">权重公式</div>
          <p class="health-detail-dialog__formula">
            温度 × {{ weightPct.temperature }}% + 振动 × {{ weightPct.vibration }}% + 电流 ×
            {{ weightPct.current }}% + 告警 × {{ weightPct.alarm }}%
          </p>
        </div>

        <div class="health-detail-section health-detail-section--table">
          <div class="health-detail-section__title">各维度得分</div>
          <el-table
            :data="currentRow.dimensions"
            size="small"
            class="health-detail-dialog__table"
            empty-text="暂无维度数据"
          >
            <el-table-column prop="dimension" label="维度" align="center" header-align="center" width="80" />
            <el-table-column label="实测值" align="center" header-align="center" width="110">
              <template #default="{ row }">
                <span class="health-detail-dialog__cell-text">
                  {{ row.raw != null ? `${row.raw}${row.rawUnit}` : '—' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="score" label="维度分" align="center" header-align="center" width="80" />
            <el-table-column prop="weight" label="权重" align="center" header-align="center" width="72" />
            <el-table-column prop="remark" label="说明" align="center" header-align="center" min-width="160">
              <template #default="{ row }">
                <span class="health-detail-dialog__cell-text" :title="row.remark">{{ row.remark }}</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { filterByRiskFilter, validateConfigBundle, INFINITY_SENTINEL, dedupeEquipmentAssignments } from '../healthScoreEngine'
import ProfileConfigPanel from './ProfileConfigPanel.vue'
import {
  healthConfig,
  healthDevices,
  dataSourceHint,
  persistHealthConfig,
  resetHealthConfig,
  loadHealthDataFromSystem,
} from '../healthMonitoring'

const healthDetailDialogWidth = 'calc(640 * 100vw / var(--design-w))'
const healthDetailDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'
const healthDetailDialogBodyMaxHeight = 'calc(600 * 100vh / var(--design-h))'
const healthDetailLabelWidth = 'calc(108 * 100vw / var(--design-w))'

const modelTabs = [
  { name: 'overview', label: '设备健康评分' },
  { name: 'config', label: '评分规则配置' },
]

const RISK_FILTER_OPTIONS = [
  { label: '高风险', value: 'high' },
  { label: '中风险', value: 'medium' },
  { label: '低风险', value: 'low' },
]

const scoreSearchList = {
  quck: [
    {
      label: '风险等级',
      key: 'risk',
      type: 'select',
      default: '',
      isclarable: true,
      placeholder: '请选择风险等级',
      options: RISK_FILTER_OPTIONS,
    },
  ],
}

function formatMetric(v) {
  return v == null || v === '' ? '—' : String(v)
}

function formatMetricsTagCell(row) {
  if (row.metricsSimulated) {
    return '<span class="el-tag el-tag--warning el-tag--small">缺测</span>'
  }
  return '<span class="el-tag el-tag--success el-tag--small">实测</span>'
}

function formatScoreCell(row) {
  const score = row.score ?? '—'
  const level = row.riskLevel || ''
  return `<span class="score-cell ${level}">${score}</span>`
}

function formatRiskCell(row) {
  const label = row.riskLabel || '—'
  const type = row.riskTagType || 'info'
  return `<span class="el-tag el-tag--${type} el-tag--small">${label}</span>`
}

const modelTab = ref('overview')
const scoreFilters = ref({ risk: '' })
const detailVisible = ref(false)
const currentRow = ref(null)
const scoreTableRef = ref(null)

const filteredList = computed(() => filterByRiskFilter(healthDevices.value, scoreFilters.value.risk))

const scoreTableParams = computed(() => ({
  rowNumber: true,
  rows: filteredList.value,
  toolbar: [
    {
      methods: 'detail',
      name: '详情',
      type: 'primary',
      iconame: 'svg-icon:jurs-detail',
    },
  ],
  columns: [
    { name: '设备名称', key: 'name', align: 'left', width: '' },
    { name: '评分方案', key: 'profileName', width: '' },
    { name: '位置', key: 'location', width: '' },
    { name: '测点', key: 'metricsSimulated', width: '', formatter: (row) => formatMetricsTagCell(row) },
    { name: '温度(℃)', key: 'temperature', width: '', formatter: (row) => formatMetric(row.temperature) },
    { name: '振动(mm/s)', key: 'vibration', width: '', formatter: (row) => formatMetric(row.vibration) },
    { name: '电流(A)', key: 'current', width: '', formatter: (row) => formatMetric(row.current) },
    { name: '告警(次)', key: 'alarmCount', width: '' },
    { name: '健康指数', key: 'score', width: '', formatter: (row) => formatScoreCell(row) },
    { name: '风险等级', key: 'riskLabel', width: '', formatter: (row) => formatRiskCell(row) },
  ],
}))

const weightPct = computed(() => {
  const row = currentRow.value
  const prof =
    healthConfig.value?.profiles?.find((p) => p.key === row?.profileKey) ||
    healthConfig.value?.profiles?.[0]
  const w = prof?.weights || { temperature: 0.3, vibration: 0.4, current: 0.2, alarm: 0.1 }
  return {
    temperature: Math.round(w.temperature * 100),
    vibration: Math.round(w.vibration * 100),
    current: Math.round(w.current * 100),
    alarm: Math.round(w.alarm * 100),
  }
})

function reloadScoreTable() {
  nextTick(() => scoreTableRef.value?.reloadTable())
}

function onScoreSearch(data) {
  scoreFilters.value = { risk: data?.risk ?? '' }
  reloadScoreTable()
}

function onScoreReset() {
  scoreFilters.value = { risk: '' }
}

function onScoreTableAction(row, methods) {
  if (methods === 'detail') openHealthDetail(row)
}

async function refreshList() {
  await loadHealthDataFromSystem()
  reloadScoreTable()
}

function openHealthDetail(row) {
  currentRow.value = row
  detailVisible.value = true
}

function normalizeWeights(weights) {
  const sum = weights.temperature + weights.vibration + weights.current + weights.alarm
  if (sum <= 0) return { temperature: 0.3, vibration: 0.4, current: 0.2, alarm: 0.1 }
  return {
    temperature: weights.temperature / sum,
    vibration: weights.vibration / sum,
    current: weights.current / sum,
    alarm: weights.alarm / sum,
  }
}

function normalizeBandsForSave(config) {
  const next = JSON.parse(JSON.stringify(config))
  const mapUpper = (arr) =>
    [...(arr || [])]
      .map((b) => ({
        max: Number(b.max) >= INFINITY_SENTINEL ? Infinity : Number(b.max),
        score: Number(b.score),
        label: b.label || '',
      }))
      .sort((a, b) => a.max - b.max)
  next.temperature = mapUpper(next.temperature)
  next.vibration = mapUpper(next.vibration)
  next.current = [...(next.current || [])]
    .map((b) => ({
      min: Number(b.min ?? 0),
      max: Number(b.max) >= INFINITY_SENTINEL ? Infinity : Number(b.max),
      score: Number(b.score),
      label: b.label || '',
    }))
    .sort((a, b) => a.min - b.min)
  return next
}

async function onSaveConfig(bundleFromPanel) {
  const bundle = dedupeEquipmentAssignments(bundleFromPanel || healthConfig.value)
  const err = validateConfigBundle(bundle)
  if (err) {
    ElMessage.warning(err)
    return
  }
  const normalized = {
    ...bundle,
    profiles: bundle.profiles.map((p) => {
      const next = normalizeBandsForSave(p)
      next.weights = normalizeWeights(next.weights)
      next.key = p.key
      next.name = p.name
      next.equipmentIds = p.equipmentIds
      return next
    }),
  }
  try {
    const n = normalized.profiles?.length ?? 0
    await persistHealthConfig(normalized)
    ElMessage.success(`已保存 ${n} 套评分方案，全厂设备已重新计算`)
    reloadScoreTable()
  } catch (e) {
    ElMessage.error(e?.message || '保存失败')
  }
}

async function onResetConfig() {
  try {
    await resetHealthConfig()
    ElMessage.success('已恢复默认方案')
    reloadScoreTable()
  } catch (e) {
    ElMessage.error(e?.message || '恢复失败')
  }
}

watch(filteredList, () => {
  if (modelTab.value === 'overview') reloadScoreTable()
})

watch(
  () => healthDevices.value.length,
  () => {
    if (modelTab.value === 'overview') reloadScoreTable()
  },
)

watch(modelTab, (tab) => {
  if (tab === 'overview') reloadScoreTable()
})
</script>

<style scoped lang="less">
@import '../sbjk-scroll.less';
@import '../sbjk-db-tabs.less';

.health-score-page {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 0;
  box-sizing: border-box;
}

.health-score__head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  flex-shrink: 0;
  gap: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  min-width: 0;
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  > .db-tabs {
    flex-shrink: 0;
  }
}

.health-score__search {
  flex: 1;
  min-width: calc(240 * 100vw / var(--design-w));

  :deep(.v-searchbox) {
    width: 100%;
    flex-wrap: nowrap;
  }

  :deep(.v-searchbox__fields) {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  :deep(.v-searchbox__actions) {
    flex-shrink: 0;
  }
}

.health-score__actions {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--app-control-btn-gap);
}

.health-score__refresh {
  --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
  min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  height: auto !important;
  padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
  font-size: var(--app-control-btn-font-size);
  line-height: 1.4;
}

.health-score__live-hint {
  flex: 1 1 100%;
  min-width: calc(200 * 100vw / var(--design-w));
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #64748b;
}

.health-score__live-dot {
  flex-shrink: 0;
  width: max(6px, calc(8 * 100vw / var(--design-w)));
  height: max(6px, calc(8 * 100vw / var(--design-w)));
  border-radius: 50%;
  background: #2ecc71;
  animation: health-score-pulse 1.5s ease-in-out infinite;
}

@keyframes health-score-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.health-score__panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.health-score__panel--config {
  overflow: auto;
  .sbjk-scroll-y();
}

.sit-panel {
  box-sizing: border-box;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
}

.health-score-table {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

.health-score-table__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));

  .health-score-table__page,
  :deep(.v-tablepage) {
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100% !important;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #f0f7ff;
  }

  :deep(.v-tablepage__table .el-table__header-wrapper .el-table__cell) {
    color: #606266 !important;
    font-weight: 600;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }

  :deep(.v-tablepage__table .el-table__body .el-table__cell) {
    color: #303133;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }

  :deep(.v-tablepage__table .el-table__body tr) {
    cursor: pointer;
  }

  :deep(.score-cell) {
    font-weight: 700;
    font-size: max(13px, calc(15 * 100vw / var(--design-w)));
  }

  :deep(.score-cell.high) {
    color: #e74c3c;
  }

  :deep(.score-cell.medium) {
    color: #e67e22;
  }

  :deep(.score-cell.low) {
    color: #2ecc71;
  }
}
</style>

<style lang="less">
.health-detail-dialog.el-dialog {
  --health-detail-dialog-max-height: v-bind(healthDetailDialogMaxHeight);
  --health-detail-dialog-body-max-height: v-bind(healthDetailDialogBodyMaxHeight);
  --health-detail-section-title-font-size: max(12px, var(--app-section-title-font-size));
  --health-detail-form-label-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --health-detail-form-value-font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  --health-detail-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));

  display: flex;
  flex-direction: column;
  max-height: min(var(--health-detail-dialog-max-height), 90vh);
  margin: auto !important;
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 24%) !important;

  .el-dialog__header {
    flex-shrink: 0;
    margin-right: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(12 * 100vh / var(--design-h));
    background: transparent;
  }

  .el-dialog__title {
    font-size: max(14px, calc(18 * 100vw / var(--design-w)));
    font-weight: 600;
    line-height: 1.4;
    color: #000;
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    padding: calc(8 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w))
      calc(16 * 100vh / var(--design-h));
    overflow-x: hidden;
    overflow-y: auto;
    max-height: min(var(--health-detail-dialog-body-max-height), calc(90vh - 120px));
    background: transparent;
  }
}

.health-detail-dialog__body {
  box-sizing: border-box;
}

.health-detail-section {
  margin-bottom: calc(16 * 100vh / var(--design-h));
  box-sizing: border-box;

  &:last-child {
    margin-bottom: 0;
  }

  &--table {
    padding-bottom: calc(4 * 100vh / var(--design-h));
  }
}

.health-detail-section__title {
  position: relative;
  display: inline-block;
  padding-left: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: var(--health-detail-section-title-font-size);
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

.health-detail-form--detail {
  .el-form-item {
    align-items: flex-start;
    margin-bottom: calc(10 * 100vh / var(--design-h));
    margin-right: 0;
  }

  .el-form-item__label {
    height: auto;
    line-height: 1.5;
    font-size: var(--health-detail-form-label-font-size);
    font-weight: 500;
    color: #666;
  }

  .el-form-item__content {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    line-height: 1.5;
    font-size: var(--health-detail-form-value-font-size);
  }

  .el-tag {
    height: auto;
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: var(--health-detail-form-value-font-size);
    line-height: 1.4;
  }
}

.health-detail-form__text {
  display: inline-block;
  font-size: var(--health-detail-form-value-font-size);
  line-height: 1.5;
  color: #000;
  word-break: break-all;

  &--score {
    font-weight: 700;
    font-size: max(14px, calc(16 * 100vw / var(--design-w)));

    &.high {
      color: #e74c3c;
    }

    &.medium {
      color: #e67e22;
    }

    &.low {
      color: #2ecc71;
    }
  }
}

.health-detail-dialog__formula {
  margin: 0;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.55;
  color: #475569;
  background: rgba(255, 255, 255, 0.55);
  border: 1px dashed rgba(24, 144, 255, 0.25);
  border-radius: calc(6 * 100vw / var(--design-w));
}

.health-detail-dialog__table {
  --health-detail-table-cell-py: calc(6 * 100vh / var(--design-h));
  --health-detail-table-cell-px: calc(8 * 100vw / var(--design-w));

  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  .el-table {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: transparent;
    --el-table-row-hover-bg-color: rgba(24, 144, 255, 0.08);
    --el-table-tr-bg-color: transparent;
  }

  .el-table__inner-wrapper::before,
  .el-table--border::before,
  .el-table--border::after,
  .el-table__border-left-patch,
  .el-table__border-bottom-patch {
    display: none;
  }

  .el-table__header-wrapper .el-table__cell,
  .el-table__body .el-table__cell {
    border: none !important;
  }

  .el-table__header-wrapper .el-table__cell {
    background-color: transparent !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
    font-size: var(--health-detail-table-font-size);
    padding: var(--health-detail-table-cell-py) var(--health-detail-table-cell-px);
  }

  .el-table__body .el-table__cell {
    color: var(--app-section-title-color);
    font-size: var(--health-detail-table-font-size);
    padding: var(--health-detail-table-cell-py) var(--health-detail-table-cell-px);
    background-color: transparent !important;
  }

  .el-table__body tr.el-table__row:nth-child(even) > .el-table__cell {
    background-color: rgba(24, 144, 255, 0.04) !important;
  }

  .el-table__body tr.el-table__row:hover > .el-table__cell {
    background-color: rgba(24, 144, 255, 0.08) !important;
  }

  .el-table .cell {
    font-size: var(--health-detail-table-font-size);
    line-height: 1.5;
    padding: var(--health-detail-table-cell-py) var(--health-detail-table-cell-px);
  }

  .el-table__empty-text {
    font-size: var(--health-detail-table-font-size);
    line-height: 1.5;
  }
}

.health-detail-dialog__cell-text {
  display: inline-block;
  width: 100%;
  font-size: var(--health-detail-table-font-size);
  line-height: 1.5;
  color: #333;
  word-break: break-all;
  text-align: center;
}
</style>
