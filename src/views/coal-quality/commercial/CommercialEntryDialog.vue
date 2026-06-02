<template>
  <Dialog
    v-model="visible"
    :title="dialogTitle"
    :width="dialogWidth"
    :max-height="dialogMaxHeight"
    :fullscreen="false"
    append-to-body
  >
    <div class="app-dialog__section-title">运销信息</div>
    <el-form
      class="commercial-entry-form"
      :style="formStyle"
      :inline="true"
      :model="form"
      :label-width="formLabelWidth"
      label-position="right"
    >
      <el-row>
        <el-col v-for="f in shippingFields" :key="f.prop" :span="f.span ?? 12">
          <el-form-item :label="f.label" :required="f.required">
            <div
              v-if="f.type === 'date'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-date-picker
                v-model="form[f.prop]"
                class="production-entry-form__control"
                type="date"
                value-format="YYYY-MM-DD"
                :placeholder="fieldPlaceholder(f)"
                clearable
              />
            </div>
            <div
              v-else-if="f.type === 'number'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-input-number
                v-model="form[f.prop]"
                class="production-entry-form__control"
                :min="f.min ?? undefined"
                :precision="f.precision ?? 2"
                :controls="false"
                :placeholder="fieldPlaceholder(f)"
              />
            </div>
            <div
              v-else-if="f.type === 'textarea'"
              class="production-entry-form__field production-entry-form__field--textarea"
              :style="textareaBoxStyle"
            >
              <el-input
                v-model="form[f.prop]"
                class="production-entry-form__control production-entry-form__control--textarea"
                type="textarea"
                :rows="2"
                :placeholder="fieldPlaceholder(f)"
              />
            </div>
            <div v-else class="production-entry-form__field" :style="controlBoxStyle">
              <el-input
                v-model="form[f.prop]"
                class="production-entry-form__control"
                :placeholder="fieldPlaceholder(f)"
                clearable
              />
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <div class="app-dialog__section-title">煤质指标</div>
    <el-form
      class="commercial-entry-form"
      :style="formStyle"
      :inline="true"
      :model="form"
      :label-width="formLabelWidth"
      label-position="right"
    >
      <el-row>
        <el-col v-for="f in qualityFields" :key="f.prop" :span="f.span ?? 12">
          <el-form-item :label="f.label" :required="f.required">
            <div
              v-if="f.type === 'datetime'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-date-picker
                v-model="form[f.prop]"
                class="production-entry-form__control"
                type="datetime"
                value-format="YYYY-MM-DDTHH:mm:ss"
                :placeholder="fieldPlaceholder(f)"
                clearable
              />
            </div>
            <div
              v-else-if="f.type === 'number'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-input-number
                v-model="form[f.prop]"
                class="production-entry-form__control"
                :min="f.min ?? undefined"
                :precision="f.precision ?? 2"
                :controls="false"
                :placeholder="fieldPlaceholder(f)"
              />
            </div>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import { Dialog } from '@/components/Dialog'
import { coalCommercialCreate, coalCommercialUpdate } from '@/api/coalQuality'

type FieldType = 'text' | 'number' | 'date' | 'datetime' | 'textarea'

type FieldDef = {
  prop: string
  label: string
  required?: boolean
  type: FieldType
  precision?: number
  min?: number
  span?: number
  placeholder?: string
}

const emit = defineEmits<{ saved: [] }>()

const dialogWidth = 'calc(880 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(148 * 100vw / var(--design-w))'
const controlWidthArtboard = 200
const controlWidth = `calc(${controlWidthArtboard} * 100vw / var(--design-w))`
const controlHeight = 'max(var(--app-control-input-min-height-px), var(--app-control-input-height))'
const controlFullWidth = `calc(${controlWidthArtboard * 2 + 24} * 100vw / var(--design-w))`

const formStyle = {
  '--production-entry-control-width': controlWidth,
  '--production-entry-control-height': controlHeight,
}

const controlBoxStyle = {
  width: controlWidth,
  height: controlHeight,
}

const textareaBoxStyle = {
  width: controlFullWidth,
  minHeight: `calc(64 * 100vh / var(--design-h))`,
}

const shippingFields: FieldDef[] = [
  { prop: 'batchNo', label: '批次', required: true, type: 'text' },
  { prop: 'productType', label: '品种', required: true, type: 'text' },
  { prop: 'specification', label: '规格', type: 'text' },
  { prop: 'shipDate', label: '发运日期', required: true, type: 'date' },
  { prop: 'receiver', label: '收货人', type: 'text' },
  { prop: 'mineName', label: '产区/矿别(可选)', type: 'text', placeholder: '用于与原煤对比' },
  { prop: 'grossWeight', label: '折前量(t)', type: 'number', precision: 2 },
  { prop: 'netWeight', label: '折后量(t)', type: 'number', precision: 2 },
  { prop: 'truckCount', label: '车数', type: 'number', min: 0, precision: 0 },
  { prop: 'profitLoss', label: '煤款盈亏', type: 'number', precision: 2 },
  { prop: 'remark', label: '备注', type: 'textarea', span: 24 },
]

const qualityFields: FieldDef[] = [
  { prop: 'ash', label: '灰分(Ad)', required: true, type: 'number', precision: 2 },
  { prop: 'moisture', label: '全水分(Mt)', type: 'number', precision: 2 },
  { prop: 'volatileVd', label: '挥发分(Vd)', type: 'number', precision: 2 },
  { prop: 'volatileVdaf', label: '挥发分(Vdaf)', type: 'number', precision: 2 },
  { prop: 'calorificValue', label: '发热量(Qnet,ar)', type: 'number', precision: 2 },
  { prop: 'sulfur', label: '干燥基全硫(St,d)', required: true, type: 'number', precision: 2 },
  { prop: 'yValue', label: '胶质层厚度(Y)', type: 'number', precision: 1 },
  { prop: 'gValue', label: '粘结指数(GR.I)', type: 'number', precision: 0 },
  { prop: 'testTime', label: '化验时间', type: 'datetime' },
]

const visible = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)

const form = reactive<Record<string, unknown>>({
  batchNo: '',
  productType: '',
  specification: '',
  shipDate: moment().format('YYYY-MM-DD'),
  receiver: '',
  mineName: '',
  grossWeight: undefined,
  netWeight: undefined,
  truckCount: 0,
  profitLoss: undefined,
  remark: '',
  ash: undefined,
  moisture: undefined,
  volatileVdaf: undefined,
  volatileVd: undefined,
  calorificValue: undefined,
  sulfur: undefined,
  yValue: undefined,
  gValue: undefined,
  testTime: undefined,
  dataSource: 'manual',
})

const dialogTitle = computed(() =>
  editingId.value == null ? '新增商品煤管理' : '编辑商品煤化验'
)

function fieldPlaceholder(f: FieldDef) {
  if (f.placeholder) return f.placeholder
  const name = String(f.label || '').replace(/\(.*?\)/g, '').trim() || '内容'
  if (f.type === 'date' || f.type === 'datetime') return '请选择日期'
  if (f.type === 'number') return `请输入${name}`
  return `请输入${name}`
}

function normalizeIsoDateTime(v: string | undefined | null) {
  if (v == null || v === '') return undefined
  const s = String(v).trim()
  if (s.includes(' ') && !s.includes('T')) return s.replace(' ', 'T')
  return s
}

function resetForm() {
  editingId.value = null
  Object.assign(form, {
    batchNo: '',
    productType: '',
    specification: '',
    shipDate: moment().format('YYYY-MM-DD'),
    receiver: '',
    mineName: '',
    grossWeight: undefined,
    netWeight: undefined,
    truckCount: 0,
    profitLoss: undefined,
    remark: '',
    ash: undefined,
    moisture: undefined,
    volatileVdaf: undefined,
    volatileVd: undefined,
    calorificValue: undefined,
    sulfur: undefined,
    yValue: undefined,
    gValue: undefined,
    testTime: undefined,
    dataSource: 'manual',
  })
}

function pickRecord(row: Record<string, unknown>) {
  Object.assign(form, {
    batchNo: row.batchNo,
    productType: row.productType,
    specification: row.specification || '',
    shipDate: row.shipDate,
    receiver: row.receiver || '',
    mineName: row.mineName || '',
    grossWeight: row.grossWeight,
    netWeight: row.netWeight,
    truckCount: row.truckCount ?? 0,
    profitLoss: row.profitLoss,
    remark: row.remark || '',
    ash: row.ash,
    moisture: row.moisture,
    volatileVdaf: row.volatileVdaf,
    volatileVd: row.volatileVd,
    calorificValue: row.calorificValue,
    sulfur: row.sulfur,
    yValue: row.yValue,
    gValue: row.gValue,
    testTime: normalizeIsoDateTime(row.testTime as string | undefined),
    dataSource: row.dataSource || 'manual',
  })
}

function buildPayload() {
  const ash = form.ash
  const sulfur = form.sulfur
  if (ash === undefined || ash === null || sulfur === undefined || sulfur === null) {
    return null
  }
  return {
    batchNo: form.batchNo,
    productType: form.productType,
    specification: form.specification ?? '',
    shipDate: form.shipDate,
    receiver: form.receiver ?? '',
    mineName: form.mineName || undefined,
    grossWeight: form.grossWeight ?? null,
    netWeight: form.netWeight ?? null,
    truckCount: form.truckCount ?? 0,
    profitLoss: form.profitLoss ?? null,
    remark: form.remark || undefined,
    ash,
    moisture: form.moisture ?? null,
    volatileVdaf: form.volatileVdaf ?? null,
    volatileVd: form.volatileVd ?? null,
    calorificValue: form.calorificValue ?? null,
    sulfur,
    yValue: form.yValue ?? null,
    gValue: form.gValue ?? null,
    testTime: normalizeIsoDateTime(form.testTime as string | undefined),
    dataSource: form.dataSource || 'manual',
  }
}

function openCreate() {
  resetForm()
  visible.value = true
}

function openEdit(row: Record<string, unknown>) {
  if (!row?.id) return
  editingId.value = row.id as number
  pickRecord(row)
  visible.value = true
}

async function submit() {
  if (!form.batchNo || !form.productType || !form.shipDate) {
    ElMessage.warning('请填写批次、品种、发运日期')
    return
  }
  const payload = buildPayload()
  if (!payload) {
    ElMessage.warning('请填写煤质信息中的灰分、硫分')
    return
  }
  saving.value = true
  try {
    if (editingId.value == null) {
      await coalCommercialCreate(payload)
      ElMessage.success('已新增')
    } else {
      await coalCommercialUpdate(editingId.value, payload)
      ElMessage.success('已保存')
    }
    visible.value = false
    emit('saved')
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

watch(visible, (val) => {
  if (!val) resetForm()
})

defineExpose({ openCreate, openEdit })
</script>

<style lang="less">
.el-dialog.app-dialog .commercial-entry-form.el-form--inline {
  --production-entry-control-width: calc(200 * 100vw / var(--design-w));
  --production-entry-control-height: max(
    var(--app-control-input-min-height-px),
    var(--app-control-input-height)
  );

  .production-entry-form__field {
    display: inline-block;
    box-sizing: border-box;
    vertical-align: middle;
    overflow: hidden;
  }

  .production-entry-form__field--textarea {
    height: auto;
    min-height: calc(64 * 100vh / var(--design-h));
  }

  .production-entry-form__field .production-entry-form__control,
  .production-entry-form__field .el-input,
  .production-entry-form__field .el-select,
  .production-entry-form__field .el-date-editor,
  .production-entry-form__field .el-input-number {
    display: block;
    width: 100% !important;
    height: 100% !important;
    max-width: 100%;
    box-sizing: border-box;
  }

  .production-entry-form__field .production-entry-form__control--textarea,
  .production-entry-form__field .production-entry-form__control--textarea .el-textarea__inner {
    height: calc(64 * 100vh / var(--design-h)) !important;
    min-height: calc(64 * 100vh / var(--design-h)) !important;
  }

  .production-entry-form__field .el-input-number .el-input__inner {
    text-align: left;
  }

  .production-entry-form__field .el-input__wrapper,
  .production-entry-form__field .el-select__wrapper {
    width: 100% !important;
    height: 100% !important;
    min-height: 100% !important;
    max-height: 100% !important;
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x) !important;
    font-size: var(--app-control-input-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    line-height: 1.4;
    align-items: center;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  .production-entry-form__field .el-input__inner {
    font-size: var(--app-control-input-font-size);
    line-height: 1.4;
  }

  .production-entry-form__field .el-input__wrapper .el-input__inner {
    padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
    box-sizing: border-box;
  }
}
</style>
