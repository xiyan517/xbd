<template>
  <div class="fs-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card page-card--entry">
      <div class="float-sink-entry">
        <h2 class="fs-title">浮沉试验数据</h2>
        <p class="fs-subtitle">录入各密度级产率与灰分，供数量效率分析计算理论产率</p>

        <div ref="layoutRef" class="fs-layout">
          <section class="fs-form-section">
            <div class="fs-section__title">录入试验数据</div>
            <div class="fs-form-panel">
              <el-form :model="form" label-position="top" class="fs-form">
                <el-form-item label="试验日期" required>
                  <el-date-picker
                    v-model="form.testDate"
                    type="date"
                    value-format="YYYY-MM-DD"
                    :clearable="false"
                    size="large"
                    class="fs-date"
                  />
                </el-form-item>
                <el-form-item label="密度级" required>
                  <el-input v-model="form.densityLevel" placeholder="如 1.4-1.5" class="fs-input" />
                </el-form-item>
                <el-form-item label="产率 %" required>
                  <el-input-number
                    v-model="form.yieldRate"
                    :min="0"
                    :precision="2"
                    controls-position="right"
                    class="fs-num"
                  />
                </el-form-item>
                <el-form-item label="灰分 %" required>
                  <el-input-number
                    v-model="form.ashContent"
                    :min="0"
                    :precision="2"
                    controls-position="right"
                    class="fs-num"
                  />
                </el-form-item>
                <el-form-item label="累计产率 %">
                  <el-input-number
                    v-model="form.cumulativeYield"
                    :min="0"
                    :precision="2"
                    controls-position="right"
                    class="fs-num"
                  />
                </el-form-item>
                <el-form-item label="累计灰分 %">
                  <el-input-number
                    v-model="form.cumulativeAsh"
                    :min="0"
                    :precision="2"
                    controls-position="right"
                    class="fs-num"
                  />
                </el-form-item>
                <el-form-item class="fs-form__submit">
                  <el-button type="primary" :loading="saving" class="fs-submit-btn" @click="submit">
                    保存
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
          </section>

          <section class="fs-table-section">
            <div class="fs-section__head">
              <div class="fs-section__title">历史记录</div>
              <el-button plain :loading="loading" @click="loadList">刷新</el-button>
            </div>
            <div class="fs-table-area">
              <el-table
                :data="rows"
                border
                stripe
                :height="tableHeight"
                class="fs-table"
                style="width: 100%"
              >
                <el-table-column prop="testDate" label="日期" :min-width="colW.date" align="center" />
                <el-table-column prop="densityLevel" label="密度级" :min-width="colW.density" align="center" />
                <el-table-column prop="yieldRate" label="产率 %" :min-width="colW.pct" align="center" />
                <el-table-column prop="ashContent" label="灰分 %" :min-width="colW.pct" align="center" />
                <el-table-column prop="cumulativeYield" label="累计产率" :min-width="colW.cum" align="center" />
                <el-table-column prop="cumulativeAsh" label="累计灰分" :min-width="colW.cum" align="center" />
              </el-table>
            </div>
          </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { floatSinkAdd, floatSinkList } from '@/api/plantDashboards'

const form = reactive({
  testDate: dayjs().format('YYYY-MM-DD'),
  densityLevel: '',
  yieldRate: 0,
  ashContent: 0,
  cumulativeYield: undefined,
  cumulativeAsh: undefined
})

const rows = ref([])
const loading = ref(false)
const saving = ref(false)
const layoutRef = ref(null)
const tableHeight = ref(320)

const colW = ref({
  date: 120,
  density: 130,
  pct: 96,
  cum: 108
})

let layoutObserver = null

function designBaseW() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--design-w').trim()
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : 1920
}

function scaleArtboardPx(px, floor) {
  const base = designBaseW()
  const w = window.innerWidth
  return Math.max(floor ?? Math.round(px * 0.65), Math.round((px * w) / base))
}

function syncLayout() {
  colW.value = {
    date: scaleArtboardPx(120, 104),
    density: scaleArtboardPx(130, 112),
    pct: scaleArtboardPx(96, 88),
    cum: scaleArtboardPx(108, 96)
  }
  nextTick(() => {
    const area = layoutRef.value?.querySelector('.fs-table-area')
    if (!area) return
    const h = area.clientHeight
    if (h > 0) tableHeight.value = h
  })
}

async function loadList() {
  loading.value = true
  try {
    const r = await floatSinkList({})
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '加载失败')
      return
    }
    rows.value = Array.isArray(r.data) ? r.data : []
  } finally {
    loading.value = false
    syncLayout()
  }
}

async function submit() {
  if (!form.testDate || !form.densityLevel?.trim()) {
    ElMessage.warning('请填写试验日期和密度级')
    return
  }
  saving.value = true
  try {
    const r = await floatSinkAdd({
      testDate: form.testDate,
      densityLevel: form.densityLevel.trim(),
      yieldRate: form.yieldRate,
      ashContent: form.ashContent,
      cumulativeYield: form.cumulativeYield,
      cumulativeAsh: form.cumulativeAsh
    })
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return
    }
    ElMessage.success('已保存')
    await loadList()
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  syncLayout()
  layoutObserver = new ResizeObserver(() => syncLayout())
  if (layoutRef.value) layoutObserver.observe(layoutRef.value)
  window.addEventListener('resize', syncLayout)
  loadList()
})

onBeforeUnmount(() => {
  layoutObserver?.disconnect()
  window.removeEventListener('resize', syncLayout)
})
</script>

<style scoped lang="less">
.fs-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card--entry {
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

.float-sink-entry {
  --fs-block-inset-x: calc(20 * 100vw / var(--design-w));
  /* 表单控件：稿面 1920×1080 → vw/vh */
  --fs-control-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --fs-control-line-height: calc(20 * 100vh / var(--design-h));
  --fs-control-height: max(28px, calc(32 * 100vh / var(--design-h)));
  --fs-control-min-height-px: 28px;
  --fs-input-height: max(36px, calc(42 * 100vh / var(--design-h)));
  --fs-input-min-height-px: 36px;
  --fs-input-font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  --fs-label-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --fs-input-padding-x: calc(12 * 100vw / var(--design-w));
  --fs-input-padding-y: calc(8 * 100vh / var(--design-h));
  --fs-date-font-size: max(14px, calc(16 * 100vw / var(--design-w)));
  --fs-date-height: max(36px, calc(42 * 100vh / var(--design-h)));
  --fs-date-width: 100%;
  --fs-number-btn-size: max(26px, calc(30 * 100vw / var(--design-w)));
  --fs-number-btn-icon-size: max(11px, calc(12 * 100vw / var(--design-w)));
  --fs-icon-size: max(12px, calc(14 * 100vw / var(--design-w)));
  --fs-btn-height: var(--fs-input-height);
  --fs-btn-min-height-px: var(--fs-input-min-height-px);
  --fs-btn-font-size: var(--fs-input-font-size);
  --fs-btn-padding-x: calc(16 * 100vw / var(--design-w));
  --fs-btn-padding-y: calc(8 * 100vh / var(--design-h));
  --fs-table-font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  --fs-table-line-height: calc(22 * 100vh / var(--design-h));
  --fs-table-cell-padding-x: calc(12 * 100vw / var(--design-w));
  --fs-table-cell-padding-y: calc(10 * 100vh / var(--design-h));
  --fs-form-panel-width: calc(340 * 100vw / var(--design-w));

  --app-filter-control-font-size: var(--fs-control-font-size);
  --app-filter-control-height: var(--fs-control-height);
  --app-filter-control-min-height-px: var(--fs-control-min-height-px);
  --app-control-btn-height: var(--fs-btn-height);
  --app-control-btn-font-size: var(--fs-btn-font-size);
  --app-control-btn-min-height-px: var(--fs-btn-min-height-px);
  --app-control-btn-padding-x: var(--fs-btn-padding-x);
  --app-control-btn-padding-y: var(--fs-btn-padding-y);
  --app-control-input-font-size: var(--fs-control-font-size);
  --app-control-input-height: var(--fs-control-height);
  --app-control-input-min-height-px: var(--fs-control-min-height-px);
  --app-control-input-padding-x: var(--fs-input-padding-x);
  --app-control-input-padding-y: var(--fs-input-padding-y);
  --app-control-input-number-btn-size: var(--fs-number-btn-size);
  --app-control-input-icon-size: var(--fs-icon-size);

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
  overflow: hidden;
}

.fs-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.fs-subtitle {
  margin: calc(2 * 100vh / var(--design-h)) 0 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #5b7c9d;
  line-height: 1.4;
}

.fs-layout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(calc(280 * 100vw / var(--design-w)), var(--fs-form-panel-width)) 1fr;
  gap: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
}

.fs-form-section {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  overflow: hidden;
}

.fs-table-section {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  overflow: hidden;
  padding-right: var(--fs-block-inset-x);
}

.fs-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;

  :deep(.el-button) {
    --el-button-size: var(--fs-btn-height);

    box-sizing: border-box;
    min-height: var(--fs-btn-height) !important;
    height: var(--fs-btn-height) !important;
    padding: var(--fs-btn-padding-y) var(--fs-btn-padding-x) !important;
    font-size: var(--fs-btn-font-size) !important;
    line-height: var(--fs-control-line-height);
    border-radius: var(--app-filter-bar-radius);
  }
}

.fs-section__title {
  position: relative;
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

.fs-form-section .fs-section__title {
  padding-left: var(--app-section-title-padding-left);
}

.fs-form-panel {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.2);
  background: linear-gradient(165deg, rgba(245, 250, 255, 0.98) 0%, rgba(240, 247, 252, 0.95) 100%);
  box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.08);
}

.fs-form {
  :deep(.el-form-item) {
    margin-bottom: calc(12 * 100vh / var(--design-h));
  }

  :deep(.el-form-item__label) {
    padding-bottom: calc(4 * 100vh / var(--design-h));
    font-size: var(--fs-label-font-size);
    font-weight: 500;
    color: #5b7c9d;
    line-height: var(--fs-control-line-height);
  }

  :deep(.el-form-item__content) {
    font-size: var(--fs-control-font-size);
    line-height: var(--fs-control-line-height);
  }

  /* Element Plus 日期框宽度由 --el-date-editor-width 控制 */
  :deep(.el-date-editor.fs-date) {
    --el-date-editor-width: var(--fs-date-width);
    --el-input-height: var(--fs-date-height);

    width: 100% !important;
    min-width: 0;
    height: var(--fs-date-height) !important;
    font-size: var(--fs-date-font-size);
    vertical-align: middle;

    &.el-input {
      width: 100% !important;
      height: var(--fs-date-height) !important;
    }

    .el-input__wrapper {
      width: 100% !important;
      min-height: var(--fs-date-height) !important;
      height: var(--fs-date-height) !important;
      padding: calc(8 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
      font-size: var(--fs-date-font-size);
      line-height: var(--fs-control-line-height);
      border-radius: var(--app-filter-bar-radius);
      box-sizing: border-box;
    }

    .el-input__inner {
      font-size: var(--fs-date-font-size) !important;
      line-height: var(--fs-control-line-height);
      height: auto;
    }

    .el-input__prefix,
    .el-input__suffix {
      font-size: var(--fs-icon-size);

      .el-icon,
      svg {
        width: 1em;
        height: 1em;
        font-size: 1em;
      }
    }
  }
}

.fs-form__submit {
  margin-bottom: 0 !important;
  margin-top: calc(4 * 100vh / var(--design-h));

  :deep(.el-form-item__content) {
    justify-content: stretch;
  }
}

.fs-submit-btn {
  --el-button-size: var(--fs-btn-height);

  box-sizing: border-box;
  width: 100%;
  min-height: var(--fs-btn-height) !important;
  height: var(--fs-btn-height) !important;
  padding: var(--fs-btn-padding-y) var(--fs-btn-padding-x) !important;
  font-size: var(--fs-btn-font-size) !important;
  line-height: var(--fs-control-line-height);
  border-radius: var(--app-filter-bar-radius);
}

.fs-input {
  width: 100%;
  font-size: var(--fs-input-font-size);
  line-height: var(--fs-control-line-height);

  :deep(.el-input__wrapper) {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--fs-input-height) !important;
    height: var(--fs-input-height) !important;
    padding: var(--fs-input-padding-y) var(--fs-input-padding-x);
    font-size: var(--fs-input-font-size);
    line-height: var(--fs-control-line-height);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    font-size: var(--fs-input-font-size) !important;
    line-height: var(--fs-control-line-height);
    height: auto;
  }
}

.fs-num {
  width: 100%;
  font-size: var(--fs-input-font-size);
  line-height: var(--fs-control-line-height);

  :deep(.el-input__wrapper) {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--fs-input-height) !important;
    height: var(--fs-input-height) !important;
    padding: var(--fs-input-padding-y) var(--fs-input-padding-x);
    padding-right: calc(var(--fs-number-btn-size) + 2 * 100vw / var(--design-w));
    font-size: var(--fs-input-font-size);
    line-height: var(--fs-control-line-height);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    font-size: var(--fs-input-font-size) !important;
    line-height: var(--fs-control-line-height);
    height: auto;
    text-align: left;
  }

  &.is-controls-right :deep(.el-input__wrapper) {
    padding-left: var(--fs-input-padding-x);
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    width: var(--fs-number-btn-size);
    height: 50%;
    font-size: var(--fs-number-btn-icon-size);
    background: var(--el-fill-color-light);
    border-left: 1px solid var(--el-border-color);

    .el-icon,
    svg {
      font-size: var(--fs-number-btn-icon-size);
    }
  }
}

.fs-table-area {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.fs-table {
  flex: 1;
  width: 100%;
  font-size: var(--fs-table-font-size);
  line-height: var(--fs-table-line-height);

  :deep(.el-table__header),
  :deep(.el-table__body) {
    width: 100% !important;
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background: #f5f8fc !important;
    color: var(--app-section-title-color) !important;
    font-size: var(--fs-table-font-size);
    font-weight: var(--app-section-title-font-weight);
    line-height: var(--fs-table-line-height);
    padding: var(--fs-table-cell-padding-y) var(--fs-table-cell-padding-x);
    text-align: center;
  }

  :deep(.el-table__body .el-table__cell) {
    font-size: var(--fs-table-font-size);
    line-height: var(--fs-table-line-height);
    padding: var(--fs-table-cell-padding-y) var(--fs-table-cell-padding-x);
    text-align: center;
  }

  :deep(.el-table__header-wrapper .el-table__cell .cell),
  :deep(.el-table__body .el-table__cell .cell) {
    font-size: var(--fs-table-font-size);
    line-height: var(--fs-table-line-height);
    justify-content: center;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background: var(--app-list-table-row-stripe-bg, #fafcff) !important;
  }

  :deep(.el-table__body tr:hover > .el-table__cell) {
    background: #f0f7ff !important;
  }

  :deep(.el-table__body-wrapper) {
    overflow-y: auto;
  }
}

@media (max-width: 1100px) {
  .fs-layout {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr;
    overflow-y: auto;
  }

  .fs-form-panel {
    max-height: none;
  }

  .fs-table-section {
    min-height: calc(280 * 100vh / var(--design-h));
    padding-left: var(--fs-block-inset-x);
  }
}
</style>
