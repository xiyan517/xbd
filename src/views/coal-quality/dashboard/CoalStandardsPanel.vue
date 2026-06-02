<template>
  <div class="coal-standards-panel">
    <p class="coal-standards-panel__hint">
      系统各维护<strong>一条</strong>商品煤标准、<strong>一条</strong>原煤标准。每条标准内用「启用」开关选择要判定的指标（如仅灰分、灰分+硫等），未启用的指标不参与判定。
      商品煤标准用于「合格率统计」与商品煤超标预警；原煤标准<strong>不参与</strong>合格率统计，仅用于原煤超标预警。
    </p>

    <div class="coal-standards-panel__scope">
      <div class="db-tabs">
        <button
          type="button"
          class="db-tab"
          :class="{ 'db-tab--active': activeScope === 'commercial' }"
          @click="activeScope = 'commercial'"
        >
          商品煤判定标准
        </button>
        <button
          type="button"
          class="db-tab"
          :class="{ 'db-tab--active': activeScope === 'raw' }"
          @click="activeScope = 'raw'"
        >
          原煤判定标准
        </button>
      </div>
    </div>

    <section v-show="activeScope === 'commercial'" class="coal-standards-panel__body">
      <div class="cm-section__head">
        <div class="cm-section__title">商品煤判定标准</div>
        <div class="coal-standards-panel__actions">
          <el-button plain class="coal-standards-panel__btn coal-standards-panel__btn--reload" @click="loadAll">
            重新加载
          </el-button>
          <el-button plain class="coal-standards-panel__btn coal-standards-panel__btn--save" @click="saveAll">
            保存
          </el-button>
        </div>
      </div>
      <p class="coal-standards-panel__table-hint">
        打开「启用」并填写上下限后，该指标参与判定；关闭则忽略此指标。
      </p>
      <div class="coal-standards-panel__table-wrap">
        <el-table :data="commercialMetricTableRows" border size="small" class="coal-standards-panel__table">
          <el-table-column label="启用" :min-width="tableColMin.switch" align="center">
            <template #default="{ row }">
              <el-switch
                v-model="commercialEnabledState[row.minKey]"
                class="coal-standards-panel__switch"
                @change="(val) => onCommercialToggle(row, val)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="label" label="指标" :min-width="tableColMin.label" align="center" />
          <el-table-column label="合格下限" :min-width="tableColMin.limit" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="commercialLocalForm[row.minKey]"
                :disabled="!commercialEnabledState[row.minKey]"
                size="small"
                :controls="false"
                :precision="row.precision"
                placeholder="不限"
                class="coal-standards-panel__input-num"
              />
            </template>
          </el-table-column>
          <el-table-column label="合格上限" :min-width="tableColMin.limit" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="commercialLocalForm[row.maxKey]"
                :disabled="!commercialEnabledState[row.minKey]"
                size="small"
                :controls="false"
                :precision="row.precision"
                placeholder="不限"
                class="coal-standards-panel__input-num"
              />
            </template>
          </el-table-column>
          <el-table-column prop="unit" label="单位" :min-width="tableColMin.unit" align="center" />
        </el-table>
      </div>
    </section>

    <section v-show="activeScope === 'raw'" class="coal-standards-panel__body">
      <p class="coal-standards-panel__warn">
        原煤标准仅用于「超标预警」中的原煤数据，不参与合格率统计。
      </p>
      <div class="cm-section__head">
        <div class="cm-section__title">原煤判定标准</div>
        <div class="coal-standards-panel__actions">
          <el-button plain class="coal-standards-panel__btn coal-standards-panel__btn--reload" @click="loadAll">
            重新加载
          </el-button>
          <el-button plain class="coal-standards-panel__btn coal-standards-panel__btn--save" @click="saveAll">
            保存
          </el-button>
        </div>
      </div>
      <p class="coal-standards-panel__table-hint">
        打开「启用」并填写上下限后，该指标参与判定；关闭则忽略此指标。
      </p>
      <div class="coal-standards-panel__table-wrap">
        <el-table :data="rawMetricTableRows" border size="small" class="coal-standards-panel__table">
          <el-table-column label="启用" :min-width="tableColMin.switch" align="center">
            <template #default="{ row }">
              <el-switch
                v-model="rawEnabledState[row.minKey]"
                class="coal-standards-panel__switch"
                @change="(val) => onRawToggle(row, val)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="label" label="指标" :min-width="tableColMin.label" align="center" />
          <el-table-column label="合格下限" :min-width="tableColMin.limit" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="rawLocalForm[row.minKey]"
                :disabled="!rawEnabledState[row.minKey]"
                size="small"
                :controls="false"
                :precision="row.precision"
                placeholder="不限"
                class="coal-standards-panel__input-num"
              />
            </template>
          </el-table-column>
          <el-table-column label="合格上限" :min-width="tableColMin.limit" align="center">
            <template #default="{ row }">
              <el-input-number
                v-model="rawLocalForm[row.maxKey]"
                :disabled="!rawEnabledState[row.minKey]"
                size="small"
                :controls="false"
                :precision="row.precision"
                placeholder="不限"
                class="coal-standards-panel__input-num"
              />
            </template>
          </el-table-column>
          <el-table-column prop="unit" label="单位" :min-width="tableColMin.unit" align="center" />
        </el-table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Ref } from 'vue'
import { computed, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { coalStandardsGet, coalStandardsPut } from '@/api/coalQuality'
import {
  COMMERCIAL_STANDARD_METRICS,
  RAW_STANDARD_METRICS,
  metricHasLimit,
} from '@/utils/coalStandardMetrics'

type StandardRow = ReturnType<typeof emptyRow>

const activeScope = ref<'commercial' | 'raw'>('commercial')
const commercialRow = ref(emptyRow('Commercial'))
const rawRow = ref(emptyRow('Raw'))

const DESIGN_W = 1920
const DESIGN_H = 1080

const viewportTick = ref(0)

function artboardPx(wArtboard: number, hArtboard = 0) {
  void viewportTick.value
  if (typeof window === 'undefined') return wArtboard
  const vw = (wArtboard * window.innerWidth) / DESIGN_W
  const vh = hArtboard ? (hArtboard * window.innerHeight) / DESIGN_H : 0
  return Math.round(Math.max(vw, vh, wArtboard * 0.75))
}

const tableColMin = computed(() => ({
  switch: artboardPx(72, 40),
  label: artboardPx(150),
  limit: artboardPx(132),
  unit: artboardPx(64),
}))

function emptyRow(scope: string) {
  return {
    scope,
    productType: '',
    remark: scope === 'Commercial' ? '商品煤判定标准' : '原煤判定标准',
    ashMin: null,
    ashMax: null,
    moistureMin: null,
    moistureMax: null,
    sulfurMin: null,
    sulfurMax: null,
    calorificMin: null,
    calorificMax: null,
    volatileVdMin: null,
    volatileVdMax: null,
    volatileVdafMin: null,
    volatileVdafMax: null,
    gMin: null,
    gMax: null,
    yMin: null,
    yMax: null,
    sortOrder: 0,
    isActive: true,
  }
}

function useStandardForm(dataType: 'commercial' | 'raw', rowRef: Ref<StandardRow>) {
  const localForm = reactive<Record<string, any>>({})
  const enabledState = reactive<Record<string, boolean>>({})

  const defs = computed(() =>
    dataType === 'raw' ? RAW_STANDARD_METRICS : COMMERCIAL_STANDARD_METRICS
  )

  const metricTableRows = computed(() => [...defs.value])

  function copyFromProp(src: Record<string, unknown>) {
    Object.keys(localForm).forEach((k) => delete localForm[k])
    Object.assign(localForm, { ...src })
  }

  function syncEnabledFromModel() {
    defs.value.forEach((m) => {
      enabledState[m.minKey] = metricHasLimit(localForm, m.minKey, m.maxKey)
    })
  }

  watch(
    rowRef,
    (src) => {
      copyFromProp(src || {})
      syncEnabledFromModel()
    },
    { deep: true, immediate: true }
  )

  function onToggle(row: { minKey: string; maxKey: string }, enabled: boolean | string | number) {
    const on = enabled === true || enabled === 1
    enabledState[row.minKey] = on
    if (!on) {
      localForm[row.minKey] = null
      localForm[row.maxKey] = null
    }
  }

  function clearDisabledMetrics() {
    defs.value.forEach((m) => {
      if (!enabledState[m.minKey]) {
        localForm[m.minKey] = null
        localForm[m.maxKey] = null
      }
    })
  }

  function getFormData() {
    return { ...localForm }
  }

  return {
    localForm,
    enabledState,
    metricTableRows,
    onToggle,
    syncEnabledFromModel,
    clearDisabledMetrics,
    getFormData,
  }
}

const {
  localForm: commercialLocalForm,
  enabledState: commercialEnabledState,
  metricTableRows: commercialMetricTableRows,
  onToggle: onCommercialToggle,
  syncEnabledFromModel: syncCommercialEnabledFromModel,
  clearDisabledMetrics: clearCommercialDisabledMetrics,
  getFormData: getCommercialFormData,
} = useStandardForm('commercial', commercialRow)

const {
  localForm: rawLocalForm,
  enabledState: rawEnabledState,
  metricTableRows: rawMetricTableRows,
  onToggle: onRawToggle,
  syncEnabledFromModel: syncRawEnabledFromModel,
  clearDisabledMetrics: clearRawDisabledMetrics,
  getFormData: getRawFormData,
} = useStandardForm('raw', rawRow)

function unwrap(res: any) {
  if (res?.code != null && res.code !== 200) throw new Error(res.msg || '请求失败')
  return res?.data ?? res
}

function normalizeRow(r: any, scope: 'Commercial' | 'Raw') {
  return {
    ...emptyRow(scope),
    ...r,
    scope,
    remark: r.remark ?? r.Remark ?? (scope === 'Commercial' ? '商品煤判定标准' : '原煤判定标准'),
    productType: scope === 'Commercial' ? (r.productType ?? r.ProductType ?? '') : '',
  }
}

function pickOne(list: any[], scope: 'Commercial' | 'Raw') {
  const matched = list
    .filter((r) => (r.scope ?? r.Scope) === scope)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  return matched.length ? normalizeRow(matched[0], scope) : emptyRow(scope)
}

async function loadAll() {
  const list = unwrap(await coalStandardsGet())
  const arr = Array.isArray(list) ? list : []
  commercialRow.value = pickOne(arr, 'Commercial')
  rawRow.value = pickOne(arr, 'Raw')
  await nextTick()
  syncCommercialEnabledFromModel()
  syncRawEnabledFromModel()
}

async function saveAll() {
  clearCommercialDisabledMetrics()
  clearRawDisabledMetrics()
  const commercial = getCommercialFormData() ?? commercialRow.value
  const raw = getRawFormData() ?? rawRow.value
  const items = [commercial, raw].map((r, idx) => ({
    ...r,
    scope: r.scope === 'Raw' ? 'Raw' : 'Commercial',
    productType: null,
    remark: String(r.remark ?? '').trim() || (r.scope === 'Raw' ? '原煤判定标准' : '商品煤判定标准'),
    specification: null,
    mineName: null,
    receiverKeyword: null,
    sortOrder: idx,
    isActive: true,
  }))
  try {
    await coalStandardsPut({ items })
    ElMessage.success('判定标准已保存')
    await loadAll()
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  }
}

onMounted(() => {
  window.addEventListener('resize', onViewportResize)
  loadAll()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onViewportResize)
})

function onViewportResize() {
  viewportTick.value += 1
}

defineExpose({ loadAll, saveAll })
</script>

<style scoped lang="less">
.coal-standards-panel {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-height: 0;
}

.coal-standards-panel__hint {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.coal-standards-panel__warn {
  margin: 0;
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #e6a23c;
  background: #fdf6ec;
  border: 1px solid #f5dab1;
  border-radius: calc(4 * 100vw / var(--design-w));
}

.coal-standards-panel__scope {
  flex-shrink: 0;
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

.coal-standards-panel__body {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  min-width: 0;
}

.cm-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  min-width: 0;
}

.cm-section__title {
  position: relative;
  min-width: 0;
  padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
  font-size: var(--app-section-title-font-size, max(14px, calc(15 * 100vw / var(--design-w))));
  font-weight: var(--app-section-title-font-weight, 600);
  line-height: 1.4;
  color: var(--app-section-title-color, #303133);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width, calc(3 * 100vw / var(--design-w)));
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.coal-standards-panel__actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  flex-shrink: 0;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.coal-standards-panel__btn {
  --el-button-size: max(26px, calc(28 * 100vh / var(--design-h)));
  box-sizing: border-box;
  min-height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  padding: 0 calc(12 * 100vw / var(--design-w)) !important;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  border-radius: calc(4 * 100vw / var(--design-w));
  border-width: 1px;
  font-weight: 400;
}

.coal-standards-panel__btn--save {
  background: #1890ff;
  border-color: #1890ff;
  color: #fff;

  &:hover,
  &:focus {
    background: #40a9ff;
    border-color: #40a9ff;
    color: #fff;
  }
}

.coal-standards-panel__btn--reload {
  background: #fff;
  border-color: #dcdfe6;
  color: #606266;

  &:hover,
  &:focus {
    background: #f5f7fa;
    border-color: #c0c4cc;
    color: #303133;
  }
}

.coal-standards-panel__table-hint {
  margin: 0;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.coal-standards-panel__table-wrap {
  --csp-control-height: max(
    var(--app-control-input-min-height-px),
    calc(30 * 100vh / var(--design-h))
  );
  --csp-control-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --csp-input-width: calc(120 * 100vw / var(--design-w));
  --csp-switch-core-width: max(32px, calc(36 * 100vw / var(--design-w)));
  --csp-switch-core-height: max(16px, calc(18 * 100vh / var(--design-h)));
  --csp-switch-action-size: max(12px, calc(14 * 100vh / var(--design-h)));
  --csp-cell-padding-y: calc(6 * 100vh / var(--design-h));
  --csp-cell-padding-x: calc(8 * 100vw / var(--design-w));

  box-sizing: border-box;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.18);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.06);

  :deep(.el-table) {
    width: 100% !important;
    font-size: var(--csp-control-font-size);
  }

  :deep(.el-table__header th.el-table__cell) {
    background: #f5f8fc;
    color: #606266;
    font-weight: 500;
    font-size: var(--csp-control-font-size);
    padding: var(--csp-cell-padding-y) var(--csp-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    padding: var(--csp-cell-padding-y) var(--csp-cell-padding-x);
    font-size: var(--csp-control-font-size);
  }

  :deep(.el-table .cell) {
    padding-left: calc(4 * 100vw / var(--design-w));
    padding-right: calc(4 * 100vw / var(--design-w));
    line-height: 1.4;
  }

  :deep(.coal-standards-panel__switch.el-switch) {
    height: var(--csp-switch-core-height);
    line-height: var(--csp-switch-core-height);
  }

  :deep(.coal-standards-panel__switch .el-switch__core) {
    min-width: var(--csp-switch-core-width);
    width: var(--csp-switch-core-width);
    height: var(--csp-switch-core-height);
    border-radius: calc(var(--csp-switch-core-height) / 2);
  }

  :deep(.coal-standards-panel__switch .el-switch__action) {
    width: var(--csp-switch-action-size);
    height: var(--csp-switch-action-size);
  }

  :deep(.coal-standards-panel__switch.is-checked .el-switch__action) {
    left: calc(100% - var(--csp-switch-action-size) - 2px);
  }

  :deep(.coal-standards-panel__input-num) {
    width: var(--csp-input-width);
    max-width: 100%;
  }

  :deep(.coal-standards-panel__input-num.el-input-number) {
    line-height: var(--csp-control-height);
  }

  :deep(.coal-standards-panel__input-num .el-input__wrapper) {
    min-height: var(--csp-control-height);
    padding: calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    box-sizing: border-box;
  }

  :deep(.coal-standards-panel__input-num .el-input__inner) {
    height: auto;
    min-height: 0;
    font-size: var(--csp-control-font-size);
    line-height: 1.4;
    text-align: center;
  }
}
</style>
