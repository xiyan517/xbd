<template>
  <div class="content-page">
    <el-card shadow="never" class="page-card page-card--main">
      <div class="content content--main">
        <div class="content-head">
          <h2 class="content-title">评分内容</h2>
          <div class="content-toolbar">
            <el-date-picker
              v-model="filters.month"
              type="month"
              value-format="YYYY-MM"
              placeholder="选择月份"
              :clearable="false"
              class="content-toolbar__date"
            />
            <el-button type="primary" @click="fetchData">查询</el-button>
            <el-button type="success" @click="fetchBulkMaterial">消耗详细</el-button>
            <el-button type="warning" @click="fetchCoalAsh">原煤灰分详情</el-button>
            <el-button type="info" v-if="showImportButton" @click="handleExportDoc">导出文档</el-button>
          </div>
        </div>

        <div class="content-section content-section--dist">
          <div class="dist-section-head">
            <div class="ms-section__title ms-section__title--green-dot">评分分布</div>
            <div v-if="distributionData.length" class="dist-summary">
              <span class="dist-summary__label">综合得分</span>
              <strong class="dist-summary__value">{{ formatScore(totalScore) }}</strong>
              <span class="dist-summary__unit">分</span>
            </div>
          </div>
          <div v-if="distributionData.length" class="dist-grid">
            <div
              v-for="(item, index) in distributionData"
              :key="item.name"
              class="dist-card"
              :class="`dist-card--${getDistTheme(item, index)}`"
            >
              <div class="dist-card__head">
                <div class="dist-card__icon" aria-hidden="true">
                  <span>{{ item.name.slice(0, 1) }}</span>
                </div>
                <span class="dist-card__name">{{ item.name }}</span>
                <span class="dist-card__weight">权重 {{ item.weight }}</span>
              </div>
              <div class="dist-card__body">
                <div class="dist-card__score-wrap">
                  <span class="dist-card__score">{{ formatScore(item.score) }}</span>
                  <span class="dist-card__score-unit">分</span>
                </div>
                <span class="dist-card__pct">占比 {{ item.percent.toFixed(1) }}%</span>
              </div>
              <div class="dist-card__bar" aria-hidden="true">
                <div
                  class="dist-card__fill"
                  :style="{ width: `${Math.min(100, Math.max(0, item.percent))}%` }"
                ></div>
              </div>
            </div>
          </div>
          <div v-else class="dist-empty">暂无分布数据，请选择月份后查询</div>
        </div>

        <div class="content-section content-section--table">
          <div class="content-table-panel">
            <div class="content-table-panel__head">
              <div class="content-title">详细评分表</div>
              <p class="content-section__desc">
                查看指标的实际数值、评分区间、指标评分、权重比例、实际评分及指标类型。
              </p>
            </div>
            <div class="content-table-panel__body">
              <TablePage
                ref="scoreTableRef"
                class="content-section__table"
                :table-height="0"
                :table-params="scoreTableParams"
              />
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <Dialog
      v-model="bulkMaterialDialogVisible"
      title="消耗详细"
      :width="bulkDialogWidth"
      :max-height="bulkDialogMaxHeight"
      append-to-body
    >
      <div class="content-dialog-table">
        <TablePage
          ref="bulkTableRef"
          :table-height="bulkDialogTableHeight"
          :table-params="bulkTableParams"
        />
      </div>
    </Dialog>

    <Dialog
      v-model="coalAshDialogVisible"
      title="原煤灰分详情"
      :width="coalAshDialogWidth"
      :max-height="coalAshDialogMaxHeight"
      append-to-body
    >
      <div class="content-dialog-table">
        <TablePage
          ref="coalAshTableRef"
          :table-height="coalAshDialogTableHeight"
          :table-params="coalAshTableParams"
        />
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElButton, ElCard, ElDatePicker, ElMessage } from 'element-plus'
import {
  GetScoreByMonth,
  GetScoreBulkMaterial,
  GetScorCoalAshStatistics,
  GetManageWord,
} from '@/api/productScore'
import { Dialog } from '@/components/Dialog'
import { isScoreAdmin, scoreApiBase, lastMonthStr } from '../_shared.js'

const bulkDialogWidth = 'calc(640 * 100vw / var(--design-w))'
const bulkDialogMaxHeight = 'calc(520 * 100vh / var(--design-h))'
const coalAshDialogWidth = 'calc(720 * 100vw / var(--design-w))'
const coalAshDialogMaxHeight = 'calc(520 * 100vh / var(--design-h))'

const showImportButton = ref(false)
const scoreTableRef = ref()
const bulkTableRef = ref()
const coalAshTableRef = ref()
const filters = ref({ month: lastMonthStr() })
const scoreData = ref([])
const distributionData = ref([])
const totalScore = ref(0)
const bulkMaterialDialogVisible = ref(false)
const coalAshDialogVisible = ref(false)
const bulkMaterialData = ref([])
const coalAshData = ref([])

const reloadScoreTable = () => {
  nextTick(() => scoreTableRef.value?.reloadTable())
}

const fetchData = async () => {
  try {
    const res = await GetScoreByMonth(filters.value.month)
    scoreData.value = res.data.scoreData
    distributionData.value = res.data.distributionData
    totalScore.value = res.data.totalScore
    reloadScoreTable()
  } catch {
    ElMessage.error('获取评分数据失败')
  }
}

function calcDialogTableHeight(rowCount) {
  const rows = Math.max(rowCount, 1)
  return Math.min(400, Math.max(180, 52 + rows * 40))
}

const bulkDialogTableHeight = computed(() => calcDialogTableHeight(bulkMaterialData.value.length))
const coalAshDialogTableHeight = computed(() => calcDialogTableHeight(coalAshData.value.length))

const bulkTableParams = computed(() => ({
  rowNumber: true,
  rows: bulkMaterialData.value,
  toolbar: [],
  columns: [
    { name: '物料名称', key: 'objname', align: 'left' },
    { name: '东区用量', key: 'eastvalue' },
    { name: '西区用量', key: 'westvalue' },
    { name: '总量', key: 'sumvalue' },
  ],
}))

const coalAshTableParams = computed(() => ({
  rowNumber: true,
  rows: coalAshData.value,
  toolbar: [],
  columns: [
    { name: '煤矿类型', key: 'mineType', align: 'left' },
    { name: '调入量(t)', key: 'coalTransferAmount' },
    { name: '本月灰分(%)', key: 'monthlyAsh' },
    { name: '计划灰分(%)', key: 'plannedAsh' },
    { name: '偏差(%)', key: 'vsPlan' },
  ],
}))

const fetchBulkMaterial = async () => {
  try {
    const res = await GetScoreBulkMaterial(filters.value.month)
    bulkMaterialData.value = res.data
    bulkMaterialDialogVisible.value = true
    nextTick(() => bulkTableRef.value?.reloadTable())
  } catch {
    ElMessage.error('获取消耗详细失败')
  }
}

const fetchCoalAsh = async () => {
  try {
    const res = await GetScorCoalAshStatistics(filters.value.month)
    coalAshData.value = res.data
    coalAshDialogVisible.value = true
    nextTick(() => coalAshTableRef.value?.reloadTable())
  } catch {
    ElMessage.error('获取原煤灰分详情失败')
  }
}

const formatScore = (value) => {
  const n = Number(value)
  if (Number.isNaN(n)) return value ?? '—'
  return Number.isInteger(n) ? String(n) : n.toFixed(2)
}

const DIST_NAME_THEMES = {
  产量: 'blue',
  效率: 'cyan',
  质量: 'green',
  消耗: 'gold',
  管理: 'purple',
}

const DIST_THEME_ORDER = ['blue', 'cyan', 'green', 'gold', 'purple', 'orange']

const getDistTheme = (item, index = 0) =>
  DIST_NAME_THEMES[item.name] || DIST_THEME_ORDER[index % DIST_THEME_ORDER.length]

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatScoreCell(value) {
  const n = Number(value)
  if (Number.isNaN(n)) return escapeHtml(value ?? '—')
  const text = Number.isInteger(n) ? String(n) : n.toFixed(2)
  let cls = 'content-score--poor'
  if (n >= 90) cls = 'content-score--good'
  else if (n >= 80) cls = 'content-score--average'
  return `<span class="${cls}">${text}</span>`
}

function formatRemarkCell(row) {
  const remark = row.remark
  if (!remark) return '—'
  if (remark.length > 20) {
    return `<span class="content-remark" title="${escapeHtml(remark)}">${escapeHtml(remark.slice(0, 20))}...</span>`
  }
  return escapeHtml(remark)
}

const scoreTableParams = computed(() => ({
  rowNumber: true,
  rows: scoreData.value,
  toolbar: [],
  columns: [
    { name: '指标名称', key: 'name', align: 'left' },
    { name: '指标类型', key: 'type' },
    { name: '实际数值', key: 'actualValue' },
    { name: '评分区间', key: 'scoreRange', align: 'left' },
    {
      name: '指标评分',
      key: 'score',
      formatter: (row) => formatScoreCell(row.score),
    },
    { name: '权重比例', key: 'weight' },
    {
      name: '实际评分',
      key: 'actualScore',
      formatter: (row) => formatScoreCell(row.actualScore),
    },
    {
      name: '备注',
      key: 'remark',
      align: 'left',
      formatter: formatRemarkCell,
    },
  ],
}))

const handleExportDoc = async () => {
  try {
    const res = await GetManageWord(filters.value.month)
    if (res && res.msg) {
      window.open(`${scoreApiBase()}${res.msg}`, '_blank')
    } else {
      ElMessage.error('导出文档失败：未获取到文档路径')
    }
  } catch (err) {
    ElMessage.error('导出文档失败：' + err.message)
  }
}

onMounted(() => {
  fetchData()
  if (isScoreAdmin()) {
    showImportButton.value = true
  }
})
</script>

<style scoped lang="less">
.content-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  margin: 1vw;
  min-height: calc(var(--app-page-fill-height) - 2vw);
  overflow: auto;
}

.page-card--main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.page-card {
  flex-shrink: 0;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.content {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  gap: calc(16 * 100vh / var(--design-h));
}

.content--main {
  min-height: calc(520 * 100vh / var(--design-h));
}

.content-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  flex-shrink: 0;
}

.content-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.content-toolbar {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-filter-date-width: calc(132 * 100vw / var(--design-w));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-input-icon-size: calc(14 * 100vw / var(--design-w));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--app-filter-bar-item-gap, calc(12 * 100vw / var(--design-w)));
  font-size: var(--app-filter-control-font-size);

  &__date {
    width: var(--app-filter-date-width);
    vertical-align: middle;
  }

  :deep(.el-date-editor) {
    height: max(var(--app-control-input-min-height-px), var(--app-filter-control-height));
    vertical-align: middle;

    .el-input__wrapper {
      min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
      padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
      box-sizing: border-box;
      border-radius: var(--app-filter-bar-radius, 4px);
    }

    .el-input__inner {
      font-size: var(--app-control-input-font-size);
      height: auto;
      line-height: 1.4;
      padding: 0;
      box-sizing: border-box;
    }

    .el-input__prefix,
    .el-input__suffix {
      font-size: var(--app-control-input-icon-size);

      .el-icon,
      svg {
        width: 1em;
        height: 1em;
        font-size: var(--app-control-input-icon-size);
      }
    }
  }

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: auto !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius, 4px);
  }
}

.content-section {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
}

.content-section--table {
  flex: 1;
  min-height: calc(320 * 100vh / var(--design-h));
  padding: 0;
  display: flex;
  flex-direction: column;
}

.content-table-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.content-table-panel__head {
  flex-shrink: 0;

  .content-section__desc {
    margin: calc(6 * 100vh / var(--design-h)) 0 0;
  }
}

.content-table-panel__body {
  box-sizing: border-box;
  flex: 1;
  min-height: calc(280 * 100vh / var(--design-h));
  max-height: calc(560 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    0 calc(1 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

  .content-section__table,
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
  }

  :deep(.v-tablepage__table .el-table__body .el-table__cell) {
    color: #303133;
  }

  :deep(.content-score--good) {
    color: #389e0d;
    font-weight: 600;
  }

  :deep(.content-score--average) {
    color: #d48806;
    font-weight: 600;
  }

  :deep(.content-score--poor) {
    color: #cf1322;
    font-weight: 600;
  }

  :deep(.content-remark) {
    cursor: help;
    border-bottom: 1px dotted #c0c4cc;
  }
}

.content-section__desc {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.55;
}

.ms-section__title {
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
    transform: translateY(-50%);
    width: var(--app-section-title-accent-width);
    height: var(--app-section-title-accent-height);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }

  &--green-dot::before {
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background-color: #52c41a;
    box-shadow: 0 0 0 calc(2 * 100vw / var(--design-w)) rgba(82, 196, 26, 0.25);
  }
}

.content-dialog-table {
  box-sizing: border-box;
  width: 100%;
  padding: calc(4 * 100vh / var(--design-h)) 0 0;

  :deep(.v-tablepage) {
    width: 100%;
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
  }

  :deep(.v-tablepage__table .el-table__body .el-table__cell) {
    color: #303133;
  }
}

.content-section--dist {
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.dist-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.dist-summary {
  display: inline-flex;
  align-items: baseline;
  gap: calc(6 * 100vw / var(--design-w));
  padding: calc(6 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);
  border: 1px solid rgba(24, 144, 255, 0.15);

  &__label {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    color: #606266;
  }

  &__value {
    font-size: max(20px, calc(24 * 100vw / var(--design-w)));
    font-weight: 700;
    color: #096dd9;
    line-height: 1.1;
  }

  &__unit {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    color: #096dd9;
    font-weight: 500;
  }
}

.dist-empty {
  padding: calc(20 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  text-align: center;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
  background: #fafbfc;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px dashed #e4e7ed;
}

.dist-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: calc(10 * 100vw / var(--design-w));
}

.dist-card {
  --dist-score-color: #096dd9;
  --dist-pct-bg: rgba(255, 255, 255, 0.72);
  --dist-pct-color: #096dd9;
  --dist-bar-from: #5eb0f0;
  --dist-bar-to: #1890ff;
  --dist-icon-from: #5eb0f0;
  --dist-icon-to: #1890ff;

  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  min-width: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.04);
  transition: box-shadow 0.2s ease, transform 0.2s ease;

  &::after {
    content: '';
    position: absolute;
    top: -28%;
    right: -12%;
    width: 58%;
    height: 85%;
    pointer-events: none;
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  &:hover {
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      rgba(15, 35, 75, 0.08);
    transform: translateY(calc(-1 * 100vh / var(--design-h)));
  }

  &--blue {
    --dist-score-color: #096dd9;
    --dist-pct-color: #096dd9;
    --dist-bar-from: #5eb0f0;
    --dist-bar-to: #1890ff;
    --dist-icon-from: #5eb0f0;
    --dist-icon-to: #1890ff;
    background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
    }
  }

  &--cyan {
    --dist-score-color: #08979c;
    --dist-pct-color: #08979c;
    --dist-bar-from: #5cdbd3;
    --dist-bar-to: #00c9d0;
    --dist-icon-from: #5cdbd3;
    --dist-icon-to: #00c9d0;
    background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
    }
  }

  &--green {
    --dist-score-color: #389e0d;
    --dist-pct-color: #389e0d;
    --dist-bar-from: #95de64;
    --dist-bar-to: #52c41a;
    --dist-icon-from: #95de64;
    --dist-icon-to: #52c41a;
    background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
    }
  }

  &--gold {
    --dist-score-color: #d48806;
    --dist-pct-color: #d48806;
    --dist-bar-from: #ffd666;
    --dist-bar-to: #faad14;
    --dist-icon-from: #ffd666;
    --dist-icon-to: #faad14;
    background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
    }
  }

  &--purple {
    --dist-score-color: #531dab;
    --dist-pct-color: #531dab;
    --dist-bar-from: #b37feb;
    --dist-bar-to: #722ed1;
    --dist-icon-from: #b37feb;
    --dist-icon-to: #722ed1;
    background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
    }
  }

  &--orange {
    --dist-score-color: #d46b08;
    --dist-pct-color: #d46b08;
    --dist-bar-from: #ffc069;
    --dist-bar-to: #fa8c16;
    --dist-icon-from: #ffc069;
    --dist-icon-to: #fa8c16;
    background: linear-gradient(135deg, #fff7e6 0%, #fffbf0 52%, #fff1d6 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(250, 140, 22, 0.2) 0%, transparent 72%);
    }
  }

  &__head {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    min-width: 0;
  }

  &__icon {
    flex-shrink: 0;
    width: calc(28 * 100vw / var(--design-w));
    height: calc(28 * 100vw / var(--design-w));
    min-width: 22px;
    min-height: 22px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    font-weight: 700;
    line-height: 1;
    background: linear-gradient(180deg, var(--dist-icon-from) 0%, var(--dist-icon-to) 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w)) rgba(0, 0, 0, 0.12);
  }

  &__name {
    flex: 1;
    min-width: 0;
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #333;
    line-height: 1.35;
  }

  &__weight {
    flex-shrink: 0;
    padding: calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: max(10px, calc(11 * 100vw / var(--design-w)));
    color: #606266;
    background: rgba(255, 255, 255, 0.65);
    line-height: 1.3;
    white-space: nowrap;
  }

  &__body {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: calc(8 * 100vw / var(--design-w));
  }

  &__score-wrap {
    display: flex;
    align-items: baseline;
    gap: calc(2 * 100vw / var(--design-w));
    min-width: 0;
  }

  &__score {
    font-size: max(22px, calc(26 * 100vw / var(--design-w)));
    font-weight: 700;
    color: var(--dist-score-color);
    line-height: 1;
  }

  &__score-unit {
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    color: #909399;
    font-weight: 500;
  }

  &__pct {
    flex-shrink: 0;
    padding: calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: max(10px, calc(11 * 100vw / var(--design-w)));
    font-weight: 600;
    line-height: 1.3;
    color: var(--dist-pct-color);
    background: var(--dist-pct-bg);
  }

  &__bar {
    position: relative;
    z-index: 1;
    height: calc(6 * 100vh / var(--design-h));
    min-height: 5px;
    background: rgba(255, 255, 255, 0.55);
    border-radius: 100px;
    overflow: hidden;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.04);
  }

  &__fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--dist-bar-from) 0%, var(--dist-bar-to) 100%);
    transition: width 0.35s ease;
  }
}

@media (max-width: 1100px) {
  .content-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .content-toolbar {
    width: 100%;
  }

  .dist-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .dist-summary {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .dist-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .dist-grid {
    grid-template-columns: 1fr;
  }
}
</style>
