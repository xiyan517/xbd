<template>
  <div class="mc-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card page-card--config">
      <div class="metrics-config">
        <div class="mc-head">
          <h2 class="mc-title">指标目标与预警配置</h2>
          <p class="mc-subtitle">统一维护 KPI 综合看板、能耗分析看板的目标值、预警线与报警线</p>
        </div>

        <div class="mc-toolbar">
          <div class="mc-tabs">
            <button
              type="button"
              class="mc-tab"
              :class="{ 'mc-tab--active': tab === 'kpi' }"
              @click="switchTab('kpi')"
            >
              KPI 综合看板
            </button>
            <button
              type="button"
              class="mc-tab"
              :class="{ 'mc-tab--active': tab === 'energy' }"
              @click="switchTab('energy')"
            >
              能耗分析看板
            </button>
          </div>
          <div class="mc-toolbar__actions">
            <el-button plain :loading="loading" @click="load">刷新</el-button>
            <el-button type="primary" :loading="saving" @click="save">保存全部</el-button>
          </div>
        </div>

        <el-alert
          class="mc-tip"
          type="info"
          :closable="false"
          show-icon
          title="说明：数值越高越好的指标（入洗率、产率、合格率等），低于预警/报警线会提示；单耗类指标（电耗、水耗、介耗、药耗）越高越差，超过预警/报警线会提示。"
        />

        <div ref="tableShellRef" class="mc-table-shell">
          <section v-show="tab === 'kpi'" class="mc-panel">
            <div class="mc-section__title">KPI 指标阈值</div>
            <div class="mc-table-area">
              <el-table
                :data="kpiRows"
                border
                stripe
                size="small"
                :height="tableHeight"
                class="mc-table"
              >
              <el-table-column prop="name" label="指标" :min-width="colW.nameMin" />
              <el-table-column prop="unit" label="单位" :width="colW.unit" align="center" />
              <el-table-column label="目标值" :width="colW.num" align="center">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.target"
                    :precision="4"
                    :step="0.1"
                    controls-position="right"
                    class="mc-num"
                  />
                </template>
              </el-table-column>
              <el-table-column label="预警线" :width="colW.num" align="center">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.warning"
                    :precision="4"
                    :step="0.1"
                    controls-position="right"
                    class="mc-num"
                  />
                </template>
              </el-table-column>
              <el-table-column label="报警线" :width="colW.num" align="center">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.alarm"
                    :precision="4"
                    :step="0.1"
                    controls-position="right"
                    class="mc-num"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="code" label="编码" :min-width="colW.codeMin" show-overflow-tooltip />
            </el-table>
          </div>
        </section>

          <section v-show="tab === 'energy'" class="mc-panel">
            <div class="mc-section__title">能耗指标阈值</div>
            <div class="mc-table-area">
              <el-table
                :data="energyRows"
                border
                stripe
                size="small"
                :height="tableHeight"
                class="mc-table"
              >
              <el-table-column prop="name" label="指标" :min-width="colW.nameMin" />
              <el-table-column prop="unit" label="单位" :width="colW.unit" align="center" />
              <el-table-column label="目标值" :width="colW.num" align="center">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.target"
                    :precision="4"
                    :step="0.1"
                    controls-position="right"
                    class="mc-num"
                  />
                </template>
              </el-table-column>
              <el-table-column label="预警线" :width="colW.num" align="center">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.warning"
                    :precision="4"
                    :step="0.1"
                    controls-position="right"
                    class="mc-num"
                  />
                </template>
              </el-table-column>
              <el-table-column label="报警线" :width="colW.num" align="center">
                <template #default="{ row }">
                  <el-input-number
                    v-model="row.alarm"
                    :precision="4"
                    :step="0.1"
                    controls-position="right"
                    class="mc-num"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="code" label="编码" :min-width="colW.codeMin" show-overflow-tooltip />
            </el-table>
          </div>
        </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { plantMetricsConfigGet, plantMetricsConfigUpdate } from '@/api/plantDashboards'

const route = useRoute()
const tab = ref('kpi')
const loading = ref(false)
const saving = ref(false)
const kpiRows = ref([])
const energyRows = ref([])
const tableShellRef = ref(null)
const tableHeight = ref(320)
const colW = ref({
  nameMin: 200,
  unit: 76,
  num: 158,
  codeMin: 160,
})

let tableResizeObserver = null

function designBaseW() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--design-w').trim()
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 1920
}

function scaleArtboardPx(px, floor) {
  const base = designBaseW()
  const w = window.innerWidth
  const scaled = Math.round((px * w) / base)
  return Math.max(floor ?? Math.round(px * 0.65), scaled)
}

function syncTableLayout() {
  colW.value = {
    nameMin: scaleArtboardPx(200, 160),
    unit: scaleArtboardPx(76, 64),
    num: scaleArtboardPx(158, 132),
    codeMin: scaleArtboardPx(160, 120),
  }
  nextTick(() => {
    const shell = tableShellRef.value
    if (!shell) return
    const panels = shell.querySelectorAll('.mc-panel')
    const idx = tab.value === 'energy' ? 1 : 0
    const area = panels[idx]?.querySelector('.mc-table-area')
    if (!area) return
    const h = area.clientHeight
    if (h > 0) tableHeight.value = h
  })
}

function switchTab(name) {
  tab.value = name
  syncTableLayout()
}

function mapRows(list) {
  return (list || []).map((r) => ({
    code: r.code,
    name: r.name,
    unit: r.unit ?? '',
    target: r.target != null ? Number(r.target) : null,
    warning: r.warning != null ? Number(r.warning) : null,
    alarm: r.alarm != null ? Number(r.alarm) : null,
  }))
}

function payloadRows(rows) {
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    unit: r.unit,
    target: r.target,
    warning: r.warning,
    alarm: r.alarm,
  }))
}

async function load() {
  loading.value = true
  try {
    const r = await plantMetricsConfigGet()
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '加载失败')
      return
    }
    const d = r.data || {}
    kpiRows.value = mapRows(d.kpi)
    energyRows.value = mapRows(d.energy)
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
    syncTableLayout()
  }
}

async function save() {
  saving.value = true
  try {
    const r = await plantMetricsConfigUpdate({
      kpi: payloadRows(kpiRows.value),
      energy: payloadRows(energyRows.value),
    })
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return
    }
    const d = r.data || {}
    kpiRows.value = mapRows(d.kpi)
    energyRows.value = mapRows(d.energy)
    ElMessage.success('已保存，看板刷新后生效')
  } catch (e) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

watch(tab, () => syncTableLayout())

onMounted(() => {
  if (route.query.tab === 'energy') tab.value = 'energy'
  syncTableLayout()
  tableResizeObserver = new ResizeObserver(() => syncTableLayout())
  if (tableShellRef.value) tableResizeObserver.observe(tableShellRef.value)
  window.addEventListener('resize', syncTableLayout)
  load()
})

onBeforeUnmount(() => {
  tableResizeObserver?.disconnect()
  window.removeEventListener('resize', syncTableLayout)
})
</script>

<style scoped lang="less">
.mc-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card--config {
  height: 100%;
  margin: 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
    overflow: hidden;
  }
}

.metrics-config {
  --mc-block-inset-x: calc(20 * 100vw / var(--design-w));
  /* 表格 / 输入框：稿面 1920×1080 → vw/vh */
  --mc-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --mc-table-line-height: calc(20 * 100vh / var(--design-h));
  --mc-input-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --mc-input-height: max(28px, calc(30 * 100vh / var(--design-h)));
  --mc-input-min-height-px: 28px;
  --mc-input-padding-x: calc(8 * 100vw / var(--design-w));
  --mc-input-padding-y: calc(4 * 100vh / var(--design-h));
  --mc-number-btn-size: max(22px, calc(26 * 100vw / var(--design-w)));
  --mc-number-btn-icon-size: max(11px, calc(12 * 100vw / var(--design-w)));
  --mc-num-col-width: calc(158 * 100vw / var(--design-w));
  --mc-unit-col-width: calc(76 * 100vw / var(--design-w));

  --app-filter-control-font-size: var(--mc-table-font-size);
  --app-filter-control-height: max(28px, calc(32 * 100vh / var(--design-h)));
  --app-filter-control-min-height-px: 28px;
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
}

.mc-head,
.mc-toolbar,
.mc-tip {
  flex-shrink: 0;
}

.mc-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.mc-subtitle {
  margin: calc(4 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.mc-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w)) calc(12 * 100vw / var(--design-w));
  min-width: 0;
}

.mc-tabs {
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

.mc-toolbar__actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));

    box-sizing: border-box;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: max(13px, var(--app-control-btn-font-size)) !important;
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.mc-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-control-btn-min-height-px), var(--app-filter-control-height));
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

  &:hover:not(.mc-tab--active) {
    color: #606266;
  }
}

.mc-tab--active {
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

.mc-tip {
  margin: 0;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.15);
  background: #f0f7ff;

  :deep(.el-alert__title) {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.5;
    color: #5b7c9d;
  }
}

.mc-table-shell {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mc-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  overflow: hidden;
}

.mc-section__title {
  position: relative;
  flex-shrink: 0;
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

.mc-table-area {
  flex: 1;
  min-height: 0;
  box-sizing: border-box;
  padding-left: var(--mc-block-inset-x);
  padding-right: var(--mc-block-inset-x);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mc-table {
  width: 100%;
  font-size: var(--mc-table-font-size);
  border-radius: calc(8 * 100vw / var(--design-w));

  :deep(.el-table__header-wrapper .el-table__cell) {
    background: #f5f8fc !important;
    color: var(--app-section-title-color) !important;
    font-size: var(--mc-table-font-size);
    font-weight: var(--app-section-title-font-weight);
    line-height: var(--mc-table-line-height);
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--mc-table-font-size);
    line-height: var(--mc-table-line-height);
    padding: calc(6 * 100vh / var(--design-h)) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell .cell) {
    line-height: var(--mc-table-line-height);
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background: var(--app-list-table-row-stripe-bg, #fafcff) !important;
  }

  :deep(.el-table__body tr:hover > .el-table__cell) {
    background: #f0f7ff !important;
  }

  /* 仅表体纵向滚动，避免双滚动条 */
  :deep(.el-table__body-wrapper) {
    overflow-y: auto;
    overflow-x: hidden;
  }

  :deep(.el-table__body-wrapper::-webkit-scrollbar) {
    width: calc(6 * 100vw / var(--design-w));
    height: calc(6 * 100vw / var(--design-w));
  }

  :deep(.el-table__body-wrapper::-webkit-scrollbar-thumb) {
    border-radius: calc(3 * 100vw / var(--design-w));
    background: rgba(24, 144, 255, 0.35);
  }

  :deep(.el-table__body-wrapper::-webkit-scrollbar-track) {
    background: rgba(24, 144, 255, 0.06);
  }

  :deep(.el-scrollbar__bar.is-horizontal) {
    display: none;
  }
}

.mc-num {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  font-size: var(--mc-input-font-size);
  line-height: 1.4;

  :deep(.el-input__wrapper) {
    box-sizing: border-box;
    min-height: var(--mc-input-height);
    padding: var(--mc-input-padding-y) var(--mc-input-padding-x);
    padding-right: calc(var(--mc-number-btn-size) + 2 * 100vw / var(--design-w));
    font-size: var(--mc-input-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    font-size: var(--mc-input-font-size) !important;
    line-height: 1.4;
    height: auto;
    text-align: left;
  }

  &.is-controls-right :deep(.el-input__wrapper) {
    padding-left: var(--mc-input-padding-x);
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    width: var(--mc-number-btn-size);
    height: 50%;
    font-size: var(--mc-number-btn-icon-size);
    background: var(--el-fill-color-light);
    border-left: 1px solid var(--el-border-color);

    .el-icon,
    svg {
      font-size: var(--mc-number-btn-icon-size);
    }
  }
}

@media (max-width: 768px) {
  .mc-toolbar__actions {
    margin-left: 0;
    width: 100%;
  }
}
</style>
