<template>
  <div class="content-page">
    <el-card shadow="never" class="page-card page-card--main">
      <div class="content-layout content-layout--main">
        <div class="content-head">
          <h2 class="content-title">指标权重</h2>
          <div class="content-toolbar">
            <el-button type="primary" @click="handleSave">保存设定</el-button>
          </div>
        </div>

        <div v-if="summaryList.length" class="content-section content-section--dist">
          <div class="ms-section__title ms-section__title--green-dot">类型权重合计</div>
          <div class="dist-grid">
            <div
              v-for="(item, index) in summaryList"
              :key="item.name"
              class="dist-card"
              :class="`dist-card--${getDistTheme(item, index)}`"
            >
              <div class="dist-card__head">
                <div class="dist-card__icon" aria-hidden="true">
                  <span>{{ item.name.slice(0, 1) }}</span>
                </div>
                <span class="dist-card__name">{{ item.name }}</span>
              </div>
              <div class="dist-card__body">
                <span class="dist-card__score">{{ item.value }}</span>
                <span class="dist-card__score-unit">%</span>
              </div>
            </div>
          </div>
        </div>

        <div class="content-section content-section--table">
          <div class="content-table-panel">
            <div class="content-table-panel__head">
              <div class="content-subtitle">指标权重设置</div>
              <p class="content-section__desc">
                设定指标的权重，结合生产的实际情况以及关注指标的重要程度的不同来设定以及调整不同维度数据的重要性权重。
              </p>
            </div>
            <div class="content-table-panel__body">
              <TablePage
                ref="weightTableRef"
                class="content-section__table"
                :row-number="false"
                :table-height="0"
                :table-params="weightTableParams"
                @switch-change="onWeightCellChange"
                @slider-change="onWeightCellChange"
              />
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElButton, ElCard, ElMessage } from 'element-plus'
import { GetScoreStandard, SaveScoreIndicator } from '@/api/productScore'
import { parseScorePayload } from '../_shared.js'

const weightTableRef = ref()
const baseData = ref({ ScoreRange: '100' })
const tableData = ref([])
const listSocre = ref(new Map())

function formatWeightPercent(row) {
  return `${row.Weight ?? 0}%`
}

const weightTableParams = computed(() => ({
  rows: tableData.value,
  spanMethod: objectSpanMethod,
  toolbar: [],
  columns: [
    { name: '指标类型', key: 'IndicatorType', align: 'center' },
    { name: '指标名称', key: 'IndicatorName', align: 'center' },
    {
      name: '当前权重',
      key: 'Weight',
      align: 'center',
      formatter: formatWeightPercent,
    },
    {
      name: '权重调整',
      key: 'Weight',
      align: 'center',
      slider: true,
      sliderShowStops: true,
      className: 'weight-slider-col',
    },
    {
      name: '状态',
      key: 'Forbidden',
      align: 'center',
      switch: true,
      switchNoConfirm: true,
      // Forbidden=true 表示禁用；开关 ON 展示「启用」
      switchInvert: true,
      switchActiveText: '启用',
      switchInactiveText: '禁用',
      switchInlinePrompt: true,
      switchActiveValue: true,
      switchInactiveValue: false,
    },
  ],
}))

const reloadWeightTable = () => {
  nextTick(() => weightTableRef.value?.reloadTable())
}

const onWeightCellChange = () => {
  changeData()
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

const summaryList = computed(() =>
  Array.from(listSocre.value.entries()).map(([name, value]) => ({
    name,
    value: Number(value) || 0,
  })),
)

const handleSave = () => {
  const data = { data: baseData.value, list: tableData.value }
  SaveScoreIndicator(data).then(() => {
    ElMessage.success('保存成功')
    initData()
  })
}

const objectSpanMethod = ({ row, rowIndex, columnIndex }) => {
  if (columnIndex === 0) {
    const indicatorType = row.IndicatorType
    let rowspan = 1

    if (rowIndex > 0 && tableData.value[rowIndex - 1].IndicatorType === indicatorType) {
      return [0, 0]
    }

    for (let i = rowIndex + 1; i < tableData.value.length; i++) {
      if (tableData.value[i].IndicatorType === indicatorType) {
        rowspan++
      } else {
        break
      }
    }
    return [rowspan, 1]
  }
}

const changeData = () => {
  const newMap = new Map()
  for (const row of tableData.value) {
    const key = row.IndicatorType
    const current = newMap.get(key) ?? 0
    if (!row.Forbidden) {
      newMap.set(key, current + row.Weight)
    } else {
      newMap.set(key, current)
    }
  }
  listSocre.value = newMap
}

const initData = () => {
  GetScoreStandard().then((res) => {
    const data = parseScorePayload(res.data)
    tableData.value = data.list
    baseData.value = data.data
    changeData()
    reloadWeightTable()
  })
}

onMounted(() => {
  initData()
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

.content-layout {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  gap: calc(16 * 100vh / var(--design-h));
}

.content-layout--main {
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
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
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

  .content-subtitle {
    margin: 0;
    font-size: max(14px, calc(15 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #303133;
    line-height: 1.4;
  }
}

.content-section__desc {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.55;
}

.content-table-panel__body {
  box-sizing: border-box;
  flex: 1;
  min-height: calc(280 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  overflow: hidden;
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
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
    overflow: hidden;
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

.content-section--dist {
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.dist-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(calc(160 * 100vw / var(--design-w)), 1fr));
  gap: calc(10 * 100vw / var(--design-w));
}

.dist-card {
  --dist-score-color: #096dd9;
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
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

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

  &--blue {
    --dist-score-color: #096dd9;
    --dist-icon-from: #5eb0f0;
    --dist-icon-to: #1890ff;
    background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
    }
  }

  &--cyan {
    --dist-score-color: #08979c;
    --dist-icon-from: #5cdbd3;
    --dist-icon-to: #00c9d0;
    background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
    }
  }

  &--green {
    --dist-score-color: #389e0d;
    --dist-icon-from: #95de64;
    --dist-icon-to: #52c41a;
    background: linear-gradient(135deg, #f6ffed 0%, #fcfff8 52%, #eff9e8 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(82, 196, 26, 0.18) 0%, transparent 72%);
    }
  }

  &--gold {
    --dist-score-color: #d48806;
    --dist-icon-from: #ffd666;
    --dist-icon-to: #faad14;
    background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
    }
  }

  &--purple {
    --dist-score-color: #531dab;
    --dist-icon-from: #b37feb;
    --dist-icon-to: #722ed1;
    background: linear-gradient(135deg, #f9f0ff 0%, #fdfaff 52%, #f3e8ff 100%);

    &::after {
      background: radial-gradient(ellipse at center, rgba(114, 46, 209, 0.18) 0%, transparent 72%);
    }
  }

  &--orange {
    --dist-score-color: #d46b08;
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

  &__body {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: calc(8 * 100vw / var(--design-w));
  }

  &__score {
    font-size: max(22px, calc(26 * 100vw / var(--design-w)));
    font-weight: 700;
    color: var(--dist-score-color);
    line-height: 1;
  }

  &__score-unit {
    margin-left: calc(2 * 100vw / var(--design-w));
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    color: #909399;
    font-weight: 500;
  }
}

:deep(.weight-slider-col .cell) {
  padding: calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

:deep(.weight-slider-col .v-tablepage__cell-slider),
:deep(.weight-slider-col .el-slider) {
  width: 100%;
  padding: 0 calc(4 * 100vw / var(--design-w));
  box-sizing: border-box;
}

:deep(.weight-slider-col .el-slider__runway) {
  background-color: #eef2f6;
}

:deep(.weight-slider-col .el-slider__bar) {
  background: linear-gradient(90deg, #69b1ff 0%, #1890ff 100%);
}

:deep(.weight-slider-col .el-slider__button) {
  border-color: #1890ff;
}
</style>
