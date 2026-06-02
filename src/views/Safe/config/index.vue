<template>
  <div class="sc-page">
    <el-card shadow="never" class="page-card">
      <div class="sc-config">
        <div class="sc-head">
          <div class="sc-head__text">
            <h2 class="sc-title">基础配置</h2>
            <p class="sc-desc">区域管理 · 报警与监测规则配置</p>
          </div>
          <el-button type="primary" class="sc-refresh-btn" :loading="loading" @click="load">
            刷新
          </el-button>
        </div>

        <div class="sc-body">
          <div class="sc-panel sc-panel--area">
            <div class="sc-panel-head">
              <div class="sc-section__title">区域管理</div>
              <el-button type="primary" class="sc-add-btn" :icon="Plus" @click="openAreaAdd" />
            </div>
            <div class="sc-tree-wrap">
              <el-tree
                v-if="areaTree.length"
                class="sc-area-tree"
                :data="areaTree"
                node-key="id"
                default-expand-all
                :indent="14"
                :props="{ label: 'name', children: 'children' }"
                :render-content="renderAreaNode"
              />
              <el-empty v-else description="暂无区域" :image-size="56" class="sc-tree-empty" />
            </div>
          </div>

          <div class="sc-panel sc-panel--rules">
            <div class="sc-panel-head sc-panel-head--rules">
              <div class="sc-section__title">规则配置</div>
              <p class="sc-rule-hint">
                报警等级：1 提示 / 2 警告 / 3 严重；外部设备报警直写 safe_alarm 表即可
              </p>
            </div>
            <TablePage
              class="sc-table"
              :table-params="tableParams"
              @button-handle="onToolbar"
            />
          </div>
        </div>
      </div>
    </el-card>

    <Dialog
      v-model="areaDlg"
      :title="areaForm.id ? '修改区域' : '新增区域'"
      :width="dialogWidthSm"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form class="sc-form" label-width="formLabelWidth">
        <el-form-item label="名称">
          <el-input v-model="areaForm.name" class="sc-form__control" />
        </el-form-item>
        <el-form-item v-if="!areaForm.id" label="父级">
          <el-select
            v-model="areaForm.parentId"
            clearable
            placeholder="顶级"
            class="sc-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option v-for="a in flatAreas" :key="a.id" :label="a.name" :value="a.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="areaForm.id" label="状态">
          <el-select
            v-model="areaForm.status"
            class="sc-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option label="正常" :value="0" />
            <el-option label="预警" :value="1" />
            <el-option label="报警" :value="2" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="areaDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="saveArea">保存</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="ruleDlg"
      :title="'编辑：' + (ruleForm.ruleName || '')"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form class="sc-form" label-width="formLabelWidthLg">
        <el-form-item v-if="showThreshold" :label="thresholdLabel">
          <el-input-number
            v-model="ruleForm.threshold"
            :precision="2"
            class="sc-form__number"
          />
        </el-form-item>
        <template v-if="showGrade">
          <el-form-item :label="grade1Label">
            <el-input-number
              v-model="ruleForm.level1Max"
              :min="0"
              :precision="ruleForm.ruleType === 'env_exceed_pct' ? 1 : 0"
              class="sc-form__number"
            />
          </el-form-item>
          <el-form-item :label="grade2Label">
            <el-input-number
              v-model="ruleForm.level2Max"
              :min="0"
              :precision="ruleForm.ruleType === 'env_exceed_pct' ? 1 : 0"
              class="sc-form__number"
            />
          </el-form-item>
          <p class="sc-grade-tip">{{ gradeTip }}</p>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="ruleDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="saveRule">保存</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, h } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElButton, ElMessage, ElMessageBox,ElTree } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import {
  safeConfigAreaList,
  safeConfigAreaAdd,
  safeConfigAreaUpdate,
  safeConfigAreaDelete,
  safeConfigRuleList,
  safeConfigRuleUpdate
} from '@/api/safeHealth'
import { AREA_STATUS, flattenAreas, RULE_TYPE_LABELS } from '../_shared'

const dialogWidth = 'calc(480 * 100vw / var(--design-w))'
const dialogWidthSm = 'calc(420 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(480 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(80 * 100vw / var(--design-w))'
const formLabelWidthLg = 'calc(120 * 100vw / var(--design-w))'
const selectPopperClass = 'v-searchbox-select-popper'

const loading = ref(false)
const submitting = ref(false)
const areaTree = ref([])
const rules = ref([])
const areaDlg = ref(false)
const ruleDlg = ref(false)

const areaForm = reactive({ id: null, name: '', parentId: null, status: 0 })
const ruleForm = reactive({
  id: null,
  ruleName: '',
  ruleType: '',
  threshold: 0,
  level1Max: null,
  level2Max: null
})

const flatAreas = computed(() => flattenAreas(areaTree.value))

const showThreshold = computed(() => ['dust_limit', 'noise_limit'].includes(ruleForm.ruleType))
const showGrade = computed(() => ['danger_overdue', 'env_exceed_pct'].includes(ruleForm.ruleType))
const thresholdLabel = computed(() =>
  ruleForm.ruleType === 'noise_limit' ? '噪声限值(dB)' : '粉尘限值(mg/m³)'
)
const grade1Label = computed(() =>
  ruleForm.ruleType === 'env_exceed_pct' ? '提示上限(超标%)' : '提示上限(超期天)'
)
const grade2Label = computed(() =>
  ruleForm.ruleType === 'env_exceed_pct' ? '警告上限(超标%)' : '警告上限(超期天)'
)
const gradeTip = computed(() => {
  if (ruleForm.ruleType === 'env_exceed_pct') {
    return '超标幅度 ≤ 提示上限 → 提示；≤ 警告上限 → 警告；> 警告上限 → 严重。默认：10% / 50%。'
  }
  if (ruleForm.ruleType === 'danger_overdue') {
    return '超期天数 ≤ 提示上限 → 提示；≤ 警告上限 → 警告；> 警告上限 → 严重。默认：3天 / 7天。'
  }
  return ''
})

function areaStatusType(status) {
  const map = { 0: 'success', 1: 'warning', 2: 'danger' }
  return map[Number(status)] ?? 'info'
}

function formatCell(val) {
  if (val == null || val === '') return '<span class="sc-muted">—</span>'
  return String(val)
}

function ruleTypeCell(row) {
  return RULE_TYPE_LABELS[row.ruleType] || row.ruleType || '<span class="sc-muted">—</span>'
}

const tableParams = computed(() => ({
  rowNumber: false,
  rows: rules.value,
  toolbar: [{ methods: 'editRule', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' }],
  columns: [
    { name: '规则', key: 'ruleName', width: '' },
    { name: '类型', key: 'ruleType', width: '', formatter: ruleTypeCell },
    { name: '限值/基准', key: 'threshold', width: '', formatter: (row) => formatCell(row.threshold) },
    { name: '提示≤', key: 'level1Max', width: '', formatter: (row) => formatCell(row.level1Max) },
    { name: '警告≤', key: 'level2Max', width: '', formatter: (row) => formatCell(row.level2Max) }
  ]
}))

const renderAreaNode = (_, { data }) => {
  if (!data) return null
  const stop = (fn) => (e) => {
    e.stopPropagation()
    fn(data)
  }
  const statusType = areaStatusType(data.status)
  const isLeaf = !data.children?.length
  return h('div', { class: ['sc-tree-node', { 'sc-tree-node--leaf': isLeaf }] }, [
    h('span', { class: 'sc-tree-node__main' }, [
      h('span', { class: 'sc-tree-node__name', title: data.name }, data.name),
      h('span', { class: [`sc-tree-node__status sc-tag sc-tag--${statusType}`] }, AREA_STATUS[data.status] ?? '—')
    ]),
    h('span', { class: 'sc-tree-node__actions' }, [
      h(
        ElButton,
        { link: true, type: 'primary', size: 'small', class: 'sc-tree-node__btn', onClick: stop(editArea) },
        () => '改'
      ),
      h(
        ElButton,
        { link: true, type: 'danger', size: 'small', class: 'sc-tree-node__btn', onClick: stop(delArea) },
        () => '删'
      )
    ])
  ])
}

const load = async () => {
  loading.value = true
  try {
    const [a, r] = await Promise.all([safeConfigAreaList(), safeConfigRuleList()])
    areaTree.value = a.data || []
    rules.value = (r.data || []).filter((x) => x.enabled !== 0 && x.ruleType !== 'overdue_days')
  } finally {
    loading.value = false
  }
}

const openAreaAdd = () => {
  Object.assign(areaForm, { id: null, name: '', parentId: null, status: 0 })
  areaDlg.value = true
}

const editArea = (data) => {
  Object.assign(areaForm, {
    id: data.id,
    name: data.name,
    parentId: data.parentId,
    status: data.status
  })
  areaDlg.value = true
}

const saveArea = async () => {
  submitting.value = true
  try {
    if (areaForm.id) {
      await safeConfigAreaUpdate(areaForm.id, { name: areaForm.name, status: areaForm.status })
    } else {
      await safeConfigAreaAdd({
        name: areaForm.name,
        parentId: areaForm.parentId || 0
      })
    }
    areaDlg.value = false
    ElMessage.success('已保存')
    await load()
  } finally {
    submitting.value = false
  }
}

const delArea = async (data) => {
  await ElMessageBox.confirm(`删除区域「${data.name}」？`, '确认删除', { type: 'warning' })
  await safeConfigAreaDelete(data.id)
  ElMessage.success('已删除')
  load()
}

const editRule = (row) => {
  Object.assign(ruleForm, {
    id: row.id,
    ruleName: row.ruleName,
    ruleType: row.ruleType,
    threshold: row.threshold,
    level1Max: row.level1Max ?? (row.ruleType === 'danger_overdue' ? 3 : 10),
    level2Max: row.level2Max ?? (row.ruleType === 'danger_overdue' ? 7 : 50)
  })
  ruleDlg.value = true
}

const saveRule = async () => {
  submitting.value = true
  try {
    const payload = { threshold: ruleForm.threshold }
    if (showGrade.value) {
      payload.level1Max = ruleForm.level1Max
      payload.level2Max = ruleForm.level2Max
    }
    await safeConfigRuleUpdate(ruleForm.id, payload)
    ruleDlg.value = false
    ElMessage.success('已更新')
    await load()
  } finally {
    submitting.value = false
  }
}

const onToolbar = (row, method) => {
  if (method === 'editRule') editRule(row)
}

onMounted(load)
</script>

<style scoped lang="less">
.sc-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card {
  height: 100%;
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

.sc-config {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.sc-head {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  flex-wrap: wrap;
}

.sc-head__text {
  min-width: 0;
  flex: 1;
}

.sc-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
  line-height: 1.35;
}

.sc-desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.sc-refresh-btn {
  --el-button-size: max(28px, calc(32 * 100vh / var(--design-h)));
  min-height: max(28px, calc(32 * 100vh / var(--design-h)));
  padding: calc(6 * 100vh / var(--design-h)) calc(18 * 100vw / var(--design-w));
  border-radius: var(--app-filter-bar-radius);
  font-size: max(13px, calc(13 * 100vw / var(--design-w)));
  font-weight: 500;
}

.sc-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(calc(200 * 100vw / var(--design-w)), 0.24fr) minmax(0, 1fr);
  gap: calc(12 * 100vw / var(--design-w));
}

.sc-panel--area {
  max-width: calc(260 * 100vw / var(--design-w));
}

.sc-panel {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.sc-panel-head {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));

  &--rules {
    flex-wrap: wrap;
    align-items: flex-end;
  }
}

.sc-section__title {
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

.sc-rule-hint {
  flex: 1;
  min-width: calc(200 * 100vw / var(--design-w));
  margin: 0;
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.sc-add-btn {
  --sc-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --sc-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--sc-add-btn-size) !important;
  height: var(--sc-add-btn-size) !important;
  min-width: var(--sc-add-btn-size) !important;
  padding: var(--sc-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.sc-tree-wrap {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: calc(6 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.1);
  background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);

  :deep(.sc-area-tree.el-tree) {
    background: transparent;
    --el-tree-node-hover-bg-color: rgba(24, 144, 255, 0.06);
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.sc-area-tree .el-tree-node__content) {
    min-height: calc(30 * 100vh / var(--design-h));
    height: auto;
    padding-top: calc(2 * 100vh / var(--design-h));
    padding-bottom: calc(2 * 100vh / var(--design-h));
    padding-right: calc(4 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  :deep(.sc-area-tree .el-tree-node__expand-icon) {
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: #909399;
    padding: calc(2 * 100vh / var(--design-h));
  }

  :deep(.sc-area-tree .el-tree-node.is-expanded > .el-tree-node__children) {
    position: relative;
    margin-left: calc(6 * 100vw / var(--design-w));

    &::before {
      content: '';
      position: absolute;
      left: calc(6 * 100vw / var(--design-w));
      top: 0;
      bottom: calc(8 * 100vh / var(--design-h));
      width: 1px;
      background: rgba(24, 144, 255, 0.14);
    }
  }
}

.sc-tree-empty {
  padding: calc(24 * 100vh / var(--design-h)) 0;

  :deep(.el-empty__description) {
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }
}

.sc-table,
:deep(.sc-table.v-tablepage) {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.sc-table .v-tablepage__table) {
  flex: 1;
  min-height: 0;
}

:deep(.sc-muted) {
  color: var(--el-text-color-placeholder);
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
}

:deep(.sc-tag) {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(16px, calc(18 * 100vh / var(--design-h)));
  padding: 0 calc(6 * 100vw / var(--design-w));
  font-size: max(10px, calc(11 * 100vw / var(--design-w)));
  line-height: 1.2;
  border-radius: calc(3 * 100vw / var(--design-w));
  border: 1px solid transparent;
  white-space: nowrap;
  flex-shrink: 0;
}

:deep(.sc-tag--success) {
  color: var(--el-color-success);
  background-color: var(--el-color-success-light-9);
  border-color: var(--el-color-success-light-8);
}

:deep(.sc-tag--warning) {
  color: var(--el-color-warning);
  background-color: var(--el-color-warning-light-9);
  border-color: var(--el-color-warning-light-8);
}

:deep(.sc-tag--danger) {
  color: var(--el-color-danger);
  background-color: var(--el-color-danger-light-9);
  border-color: var(--el-color-danger-light-8);
}

:deep(.sc-tag--info) {
  color: var(--el-color-info);
  background-color: var(--el-color-info-light-9);
  border-color: var(--el-color-info-light-8);
}

:deep(.sc-tree-node) {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: calc(2 * 100vh / var(--design-h));
  min-width: 0;
  padding: calc(2 * 100vh / var(--design-h)) 0;
}

:deep(.sc-tree-node__main) {
  display: flex;
  align-items: center;
  gap: calc(4 * 100vw / var(--design-w));
  min-width: 0;
}

:deep(.sc-tree-node__name) {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  font-weight: 500;
  color: #333;
  line-height: 1.4;
}

:deep(.sc-tree-node--leaf .sc-tree-node__name) {
  font-weight: 400;
  color: #555;
}

:deep(.sc-tree-node__status) {
  flex-shrink: 0;
}

:deep(.sc-tree-node__actions) {
  display: inline-flex;
  align-items: center;
  gap: calc(2 * 100vw / var(--design-w));
  padding-left: calc(18 * 100vw / var(--design-w));
  opacity: 0;
  transition: opacity 0.15s ease;
}

:deep(.el-tree-node__content:hover .sc-tree-node__actions) {
  opacity: 1;
}

:deep(.sc-tree-node__btn.el-button) {
  padding: 0 calc(2 * 100vw / var(--design-w));
  height: auto;
  min-height: 0;
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
}

.sc-grade-tip {
  margin: 0 0 calc(8 * 100vh / var(--design-h));
  padding-left: var(--app-section-title-padding-left);
  font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.sc-form {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--app-filter-control-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
  }

  :deep(.sc-form__control),
  :deep(.sc-form__number) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}

@media (max-width: 1200px) {
  .sc-body {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(calc(200 * 100vh / var(--design-h)), 0.34fr) minmax(0, 0.66fr);
  }

  .sc-panel--area {
    max-width: none;
  }
}
</style>
