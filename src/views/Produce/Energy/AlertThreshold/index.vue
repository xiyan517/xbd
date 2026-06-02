<template>
  <el-card shadow="never" class="page-card">
    <div class="ea-alert ea-alert--threshold">
      <div class="ea-head">
        <div class="ea-head__text">
          <h2 class="ea-title">能耗报警阈值</h2>
          <p class="ea-desc">配置各能耗指标在不同统计周期下的报警阈值，超过阈值时将通知指定人员。</p>
        </div>
        <div class="ea-head__actions">
          <el-button type="primary" class="ea-action-btn" :icon="Plus" @click="openDialog()">
            新增阈值
          </el-button>
          <el-button class="ea-action-btn" :icon="Refresh" :loading="evaluating" @click="runEvaluate">
            立即检测
          </el-button>
        </div>
      </div>

      <div class="ea-section">
        <div class="ea-section__head">
          <div class="ea-section__title">规则列表</div>
        </div>
        <TablePage
          ref="tablepage"
          class="page-card__table"
          :tableParams="tableParams"
          @button-handle="handleButtonEvent"
        />
      </div>
    </div>

    <Dialog
      v-model="visible"
      :title="dialogTitle"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        class="ea-threshold-form"
        :model="form"
        :rules="rules"
        :label-width="formLabelWidth"
      >
        <el-form-item label="统计周期" prop="periodType">
          <el-select
            v-model="form.periodType"
            placeholder="请选择"
            class="ea-threshold-form__select"
            popper-class="ea-threshold-form-select-popper"
          >
            <el-option label="班" :value="1" />
            <el-option label="日" :value="2" />
            <el-option label="月" :value="3" />
            <el-option label="年" :value="4" />
          </el-select>
        </el-form-item>
        <el-form-item label="指标" prop="metricCode">
          <el-select
            v-model="form.metricCode"
            placeholder="请选择"
            filterable
            class="ea-threshold-form__select"
            popper-class="ea-threshold-form-select-popper"
          >
            <el-option v-for="m in metricOptions" :key="m.value" :label="m.label" :value="m.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="阈值(超过报警)" prop="thresholdValue">
          <el-input-number
            v-model="form.thresholdValue"
            :min="0"
            :step="0.01"
            :precision="4"
            class="ea-threshold-form__number"
          />
        </el-form-item>
        <el-form-item label="通知人" prop="notifyUserIds">
          <el-select
            v-model="form.notifyUserIdList"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            placeholder="选择用户（可多选）"
            class="ea-threshold-form__select"
            popper-class="ea-threshold-form-select-popper"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用">
          <div class="ea-threshold-form__switch-wrap">
            <el-switch v-model="form.isEnabled" class="ea-threshold-form__switch" />
            <span
              class="ea-threshold-form__switch-status"
              :class="{ 'ea-threshold-form__switch-status--on': form.isEnabled }"
            >
              {{ form.isEnabled ? '已启用' : '已停用' }}
            </span>
          </div>
        </el-form-item>
        <el-form-item label="备注" class="ea-threshold-form__item--top">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </template>
    </Dialog>
  </el-card>
</template>

<script setup>
import { Plus, Refresh } from '@element-plus/icons-vue'
import { nextTick, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import http from '@/axios'
import {
  DeleteEnergyAlertThreshold,
  EvaluateEnergyAlertsNow,
  SaveEnergyAlertThreshold
} from '@/api/energyAlert'

const dialogWidth = 'calc(560 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(120 * 100vw / var(--design-w))'

const tablepage = ref()
const visible = ref(false)
const dialogTitle = ref('新增阈值')
const saving = ref(false)
const evaluating = ref(false)
const formRef = ref()
const userOptions = ref([])

const metricOptions = [
  { label: '吨煤电耗 kWh/t', value: 'PowerPer' },
  { label: '吨煤水耗 m³/t', value: 'WaterPer' },
  { label: '吨煤介耗 kg/t', value: 'MediumPer' },
  { label: '吨煤油耗 L/t', value: 'OilPer' },
  { label: '吨煤药耗-絮凝剂', value: 'FlocculantPer' },
  { label: '吨煤药耗-凝聚剂', value: 'CoagulantPer' }
]

const form = ref({
  id: null,
  periodType: 2,
  metricCode: 'PowerPer',
  thresholdValue: 0,
  notifyUserIdList: [],
  isEnabled: true,
  remark: ''
})

const rules = {
  periodType: [{ required: true, message: '请选择周期', trigger: 'change' }],
  metricCode: [{ required: true, message: '请选择指标', trigger: 'change' }],
  thresholdValue: [{ required: true, message: '请输入阈值', trigger: 'blur' }]
}

function periodBadge(periodType) {
  const map = {
    1: { label: '班', mod: 'shift' },
    2: { label: '日', mod: 'day' },
    3: { label: '月', mod: 'month' },
    4: { label: '年', mod: 'year' }
  }
  const item = map[periodType] || { label: periodType ?? '—', mod: 'default' }
  return `<span class="ea-period ea-period--${item.mod}">${item.label}</span>`
}

function enabledBadge(enabled) {
  const on = !!enabled
  return `<span class="ea-status ea-status--${on ? 'on' : 'off'}">${on ? '启用' : '停用'}</span>`
}

function thresholdCell(value) {
  if (value == null || value === '') return '—'
  return `<span class="ea-threshold">${Number(value)}</span>`
}

const tableParams = ref({
  url: '/api/EnergyAlert/GetThresholdPage',
  listQuery: {},
  toolbar: [
    { methods: 'handleEdit', name: '编辑', type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    {
      name: '统计周期',
      key: 'periodName',
      width: '88',
      align: 'center',
      formatter: (row) => periodBadge(row.periodType)
    },
    { name: '指标', key: 'metricName', width: '' },
    {
      name: '阈值',
      key: 'thresholdValue',
      width: '120',
      align: 'right',
      formatter: (row) => thresholdCell(row.thresholdValue)
    },
    { name: '通知人', key: 'notifyUserNames', width: '' },
    {
      name: '启用',
      key: 'isEnabled',
      width: '96',
      align: 'center',
      formatter: (row) => enabledBadge(row.isEnabled)
    },
    { name: '备注', key: 'remark', width: '' }
  ]
})

const reloadTable = () => {
  nextTick(() => tablepage.value?.reloadTable())
}

const loadUsers = async () => {
  try {
    const res = await http.get({ url: '/api/Common/GetUserLists?depID=0' })
    if (res.code === 200) {
      userOptions.value = res.data || []
    }
  } catch {
    userOptions.value = []
  }
}

const openDialog = (row) => {
  dialogTitle.value = row ? '编辑阈值' : '新增阈值'
  if (row) {
    form.value = {
      id: row.id,
      periodType: row.periodType,
      metricCode: row.metricCode,
      thresholdValue: row.thresholdValue,
      notifyUserIdList: row.notifyUserIds
        ? String(row.notifyUserIds)
            .split(/[,，;；]/)
            .map((s) => String(s.trim()))
            .filter(Boolean)
        : [],
      isEnabled: !!row.isEnabled,
      remark: row.remark || ''
    }
  } else {
    form.value = {
      id: null,
      periodType: 2,
      metricCode: 'PowerPer',
      thresholdValue: 0,
      notifyUserIdList: [],
      isEnabled: true,
      remark: ''
    }
  }
  visible.value = true
}

const resetForm = () => {
  formRef.value?.clearValidate()
}

const submit = async () => {
  await formRef.value?.validate().catch(() => Promise.reject())
  saving.value = true
  try {
    const payload = {
      id: form.value.id || undefined,
      periodType: form.value.periodType,
      metricCode: form.value.metricCode,
      thresholdValue: form.value.thresholdValue,
      notifyUserIds: (form.value.notifyUserIdList || []).join(','),
      isEnabled: form.value.isEnabled,
      remark: form.value.remark
    }
    const res = await SaveEnergyAlertThreshold(payload)
    if (res.code === 200) {
      ElMessage.success(res.msg || '保存成功')
      visible.value = false
      reloadTable()
    } else {
      ElMessage.error(res.msg || '保存失败')
    }
  } finally {
    saving.value = false
  }
}

const handleButtonEvent = (row, methods) => {
  if (methods === 'handleEdit') openDialog(row)
  if (methods === 'handleDel') handleDel(row)
}

const handleDel = (row) => {
  ElMessageBox.confirm('确定删除该条阈值规则？', '提示', { type: 'warning' })
    .then(async () => {
      const res = await DeleteEnergyAlertThreshold(row.id)
      if (res.code === 200) {
        ElMessage.success(res.msg || '已删除')
        reloadTable()
      } else {
        ElMessage.error(res.msg || '删除失败')
      }
    })
    .catch(() => {})
}

const runEvaluate = async () => {
  evaluating.value = true
  try {
    const res = await EvaluateEnergyAlertsNow()
    if (res.code === 200) {
      ElMessage.success(res.msg || '检测已执行')
    } else {
      ElMessage.error(res.msg || '执行失败')
    }
  } catch {
    ElMessage.error('请求失败')
  } finally {
    evaluating.value = false
  }
}

onMounted(() => {
  loadUsers()
})
</script>

<style lang="less">
.ea-threshold-form-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(34px, calc(38 * 100vh / var(--design-h)));
    margin: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    color: #333333;
    border-radius: calc(4 * 100vw / var(--design-w));

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
      background-color: #eef4ff;
    }

    &.is-disabled {
      color: #c0c4cc;
      cursor: not-allowed;
      background-color: transparent;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }

  .el-select-dropdown__empty {
    box-sizing: border-box;
    min-height: max(34px, calc(38 * 100vh / var(--design-h)));
    margin: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    color: #909399;
  }
}
</style>

<style scoped lang="less">
.page-card {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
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

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
  }
}

.ea-alert {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(6 * 100vh / var(--design-h));

  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.ea-head {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  flex-wrap: wrap;
}

.ea-head__text {
  min-width: 0;
  flex: 1;
}

.ea-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.35;
  color: #000;
}

.ea-desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.ea-head__actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.ea-action-btn {
  --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
  font-size: max(13px, var(--app-control-btn-font-size)) !important;
  line-height: 1.4;
  border-radius: var(--app-filter-bar-radius);
}

.ea-section {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.ea-section__head {
  flex-shrink: 0;
}

.ea-section__title {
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

:deep(.ea-period) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(28 * 100vw / var(--design-w));
  padding: 0 calc(8 * 100vw / var(--design-w));
  height: calc(22 * 100vh / var(--design-h));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  font-weight: 500;
}

:deep(.ea-period--shift) {
  color: #1890ff;
  background: rgba(24, 144, 255, 0.1);
}

:deep(.ea-period--day) {
  color: #36cfc9;
  background: rgba(54, 207, 201, 0.12);
}

:deep(.ea-period--month) {
  color: #597ef7;
  background: rgba(89, 126, 247, 0.12);
}

:deep(.ea-period--year) {
  color: #9254de;
  background: rgba(146, 84, 222, 0.12);
}

:deep(.ea-period--default) {
  color: #606266;
  background: #f4f4f5;
}

:deep(.ea-status) {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.4;
  white-space: nowrap;

  &::before {
    content: '';
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
  }
}

:deep(.ea-status--on) {
  color: var(--el-color-success);
}

:deep(.ea-status--off) {
  color: var(--el-text-color-secondary);
}

:deep(.ea-threshold) {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #fa8c16;
}

.ea-threshold-form {
  --ea-threshold-form-control-width: calc(320 * 100vw / var(--design-w));
  --ea-threshold-form-font-size: calc(13 * 100vw / var(--design-w));
  --ea-threshold-form-control-height: calc(32 * 100vh / var(--design-h));
  --ea-threshold-form-control-min-h: 28px;
  --ea-threshold-form-input-px: calc(10 * 100vw / var(--design-w));
  --ea-threshold-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.ea-threshold-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  :deep(.el-form-item__label) {
    font-size: var(--ea-threshold-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--ea-threshold-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--ea-threshold-form-control-min-h), var(--ea-threshold-form-control-height));
    padding: var(--ea-threshold-form-input-py) var(--ea-threshold-form-input-px);
    font-size: var(--ea-threshold-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input-number .el-input__wrapper) {
    padding-left: calc(36 * 100vw / var(--design-w));
    padding-right: calc(36 * 100vw / var(--design-w));
  }

  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-select__caret),
  :deep(.el-select__clear) {
    font-size: calc(14 * 100vw / var(--design-w));
    color: #909399;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item),
  :deep(.el-textarea__inner) {
    font-size: var(--ea-threshold-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.el-textarea__inner) {
    padding: var(--ea-threshold-form-input-py) var(--ea-threshold-form-input-px);
    min-height: max(56px, calc(64 * 100vh / var(--design-h)));
  }

  .ea-threshold-form__switch-wrap {
    display: flex;
    align-items: center;
    gap: calc(12 * 100vw / var(--design-w));
  }

  .ea-threshold-form__switch-status {
    display: inline-flex;
    align-items: center;
    min-width: calc(56 * 100vw / var(--design-w));
    padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    font-weight: 500;
    line-height: 1.4;
    color: #cf1322;
    background: rgba(255, 77, 79, 0.1);
    transition: color 0.2s, background-color 0.2s;

    &--on {
      color: #096dd9;
      background: rgba(24, 144, 255, 0.1);
    }
  }

  :deep(.ea-threshold-form__switch.el-switch) {
    --el-switch-on-color: #1890ff;
    --el-switch-off-color: #ffd6d6;

    height: calc(22 * 100vh / var(--design-h));

    .el-switch__core {
      min-width: calc(44 * 100vw / var(--design-w));
      height: calc(22 * 100vh / var(--design-h));
      border-radius: calc(11 * 100vh / var(--design-h));
      border: 1px solid rgba(255, 77, 79, 0.25);
      box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.04);
    }

    &.is-checked .el-switch__core {
      border-color: rgba(24, 144, 255, 0.35);
      box-shadow: inset 0 1px 2px rgba(24, 144, 255, 0.12);
    }

    .el-switch__action {
      width: calc(18 * 100vh / var(--design-h));
      height: calc(18 * 100vh / var(--design-h));
      background-color: #fff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
    }

    &:not(.is-checked) .el-switch__core {
      background-color: #fff1f0;
    }

    &:not(.is-checked) .el-switch__action {
      background-color: #ff7875;
      box-shadow: 0 1px 4px rgba(255, 77, 79, 0.35);
    }
  }
}
</style>
