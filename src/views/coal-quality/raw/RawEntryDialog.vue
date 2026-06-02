<template>
  <Dialog
    v-model="visible"
    :title="dialogTitle"
    :width="dialogWidth"
    :max-height="dialogMaxHeight"
    :fullscreen="false"
    append-to-body
  >
    <div class="app-dialog__section-title">化验信息</div>
    <el-form
      class="raw-entry-form"
      :style="formStyle"
      :inline="true"
      :model="form"
      :label-width="formLabelWidth"
      label-position="right"
    >
      <el-row>
        <el-col v-for="f in fields" :key="f.prop" :span="12">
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
              v-else-if="f.type === 'datetime'"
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
                :precision="f.precision ?? 2"
                :controls="false"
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

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
    </template>
  </Dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import { Dialog } from '@/components/Dialog'
import { coalRawCreate, coalRawUpdate } from '@/api/coalQuality'

const emit = defineEmits(['saved'])

const dialogWidth = 'calc(880 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(620 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(148 * 100vw / var(--design-w))'
const controlWidthArtboard = 200
const controlWidth = `calc(${controlWidthArtboard} * 100vw / var(--design-w))`
const controlHeight = 'max(var(--app-control-input-min-height-px), var(--app-control-input-height))'

const formStyle = {
  '--production-entry-control-width': controlWidth,
  '--production-entry-control-height': controlHeight,
}

const controlBoxStyle = {
  width: controlWidth,
  height: controlHeight,
}

const fields = [
  { prop: 'testDate', label: '日期', required: true, type: 'date' },
  { prop: 'mineName', label: '矿别', required: true, type: 'text' },
  { prop: 'batchNo', label: '批次', required: true, type: 'text' },
  { prop: 'ash', label: '灰分(Ad)', required: true, type: 'number', precision: 2 },
  { prop: 'volatileVd', label: '挥发分(Vd)', type: 'number', precision: 2 },
  { prop: 'sulfur', label: '干燥基全硫(St,d)', required: true, type: 'number', precision: 2 },
  { prop: 'volatileVdaf', label: '挥发分(Vdaf)', type: 'number', precision: 2 },
  { prop: 'gValue', label: 'G', type: 'number', precision: 0 },
  { prop: 'yValue', label: '胶质层厚度(Y)', type: 'number', precision: 0 },
  { prop: 'testTime', label: '化验时间', type: 'datetime' },
]

const visible = ref(false)
const saving = ref(false)
const editingId = ref(null)

const form = reactive({
  testDate: moment().format('YYYY-MM-DD'),
  mineName: '',
  batchNo: '',
  ash: undefined,
  volatileVd: undefined,
  sulfur: undefined,
  volatileVdaf: undefined,
  gValue: undefined,
  yValue: undefined,
  testTime: undefined,
  dataSource: 'manual',
})

const dialogTitle = computed(() => (editingId.value == null ? '新增原煤化验' : '编辑原煤化验'))

function fieldPlaceholder(f) {
  const name = String(f.label || '').replace(/\(.*?\)/g, '').trim() || '内容'
  if (f.type === 'date' || f.type === 'datetime') return '请选择日期'
  if (f.type === 'number') return `请输入${name}`
  return `请输入${name}`
}

function normalizeIsoDateTime(v) {
  if (v == null || v === '') return undefined
  const s = String(v).trim()
  if (s.includes(' ') && !s.includes('T')) return s.replace(' ', 'T')
  return s
}

function resetForm() {
  editingId.value = null
  Object.assign(form, {
    testDate: moment().format('YYYY-MM-DD'),
    mineName: '',
    batchNo: '',
    ash: undefined,
    volatileVd: undefined,
    sulfur: undefined,
    volatileVdaf: undefined,
    gValue: undefined,
    yValue: undefined,
    testTime: undefined,
    dataSource: 'manual',
  })
}

function pickRecord(row) {
  Object.assign(form, {
    testDate: row.testDate,
    mineName: row.mineName,
    batchNo: row.batchNo,
    ash: row.ash,
    volatileVd: row.volatileVd,
    sulfur: row.sulfur,
    volatileVdaf: row.volatileVdaf,
    gValue: row.gValue,
    yValue: row.yValue,
    testTime: normalizeIsoDateTime(row.testTime),
    dataSource: row.dataSource || 'manual',
  })
}

function buildPayload() {
  const ash = form.ash
  const sulfur = form.sulfur
  if (ash === undefined || ash === null || sulfur === undefined || sulfur === null) return null
  return {
    testDate: form.testDate,
    mineName: form.mineName,
    batchNo: form.batchNo,
    ash,
    volatileVd: form.volatileVd ?? null,
    sulfur,
    volatileVdaf: form.volatileVdaf ?? null,
    gValue: form.gValue ?? null,
    yValue: form.yValue ?? null,
    testTime: normalizeIsoDateTime(form.testTime),
    dataSource: form.dataSource || 'manual',
  }
}

function openCreate() {
  resetForm()
  visible.value = true
}

function openEdit(row) {
  if (!row?.id) return
  editingId.value = row.id
  pickRecord(row)
  visible.value = true
}

async function submit() {
  if (!form.testDate || !form.mineName || !form.batchNo) {
    ElMessage.warning('请填写日期、矿别、批次')
    return
  }
  const payload = buildPayload()
  if (!payload) {
    ElMessage.warning('请填写灰分(Ad)、干燥基全硫(St,d)')
    return
  }
  saving.value = true
  try {
    if (editingId.value == null) {
      await coalRawCreate(payload)
      ElMessage.success('已新增')
    } else {
      await coalRawUpdate(editingId.value, payload)
      ElMessage.success('已保存')
    }
    visible.value = false
    emit('saved')
  } catch (e) {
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
.el-dialog.app-dialog .raw-entry-form.el-form--inline {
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

  .production-entry-form__field .production-entry-form__control,
  .production-entry-form__field .el-input,
  .production-entry-form__field .el-date-editor,
  .production-entry-form__field .el-input-number {
    display: block;
    width: 100% !important;
    height: 100% !important;
    max-width: 100%;
    box-sizing: border-box;
  }

  .production-entry-form__field .el-input-number .el-input__inner {
    text-align: left;
  }

  .production-entry-form__field .el-input__wrapper {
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
}
</style>
