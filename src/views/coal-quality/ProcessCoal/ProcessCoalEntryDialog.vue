<template>
  <Dialog
    v-model="visible"
    :title="dialogTitle"
    :width="dialogWidth"
    :max-height="dialogMaxHeight"
    :fullscreen="false"
    append-to-body
  >
    <div class="app-dialog__section-title">检测信息</div>
    <el-form
      class="pc-entry-form"
      :style="formStyle"
      :inline="true"
      :model="form"
      :label-width="formLabelWidth"
      label-position="right"
    >
      <el-row>
        <el-col v-for="f in fields" :key="f.prop" :span="f.span || 12">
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
              v-else-if="f.type === 'time'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-time-picker
                v-model="form[f.prop]"
                class="production-entry-form__control"
                format="HH:mm"
                value-format="HH:mm"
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
            <div
              v-else-if="f.type === 'textarea'"
              class="production-entry-form__field production-entry-form__field--wide"
              :style="wideControlBoxStyle"
            >
              <el-input
                v-model="form[f.prop]"
                class="production-entry-form__control"
                type="textarea"
                :rows="3"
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
import {
  SaveQualityProcessCoal,
  GeQualityProcessCoalById,
  parseQualityProcessCoalEntity,
} from '@/api/quality'
import { normalizeProcessCoalTime } from '@/utils/coalExcel'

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

const wideControlBoxStyle = {
  width: `calc(${controlWidthArtboard * 2 + 24} * 100vw / var(--design-w))`,
}

const fields = [
  { prop: 'date', label: '日期', required: true, type: 'date' },
  { prop: 'time', label: '时间', required: true, type: 'time' },
  { prop: 'coalName', label: '检测产品', required: true, type: 'text' },
  { prop: 'sf', label: '水分', type: 'number', precision: 2 },
  { prop: 'hf', label: '灰分', type: 'number', precision: 2 },
  { prop: 'cw', label: '沉物', type: 'number', precision: 2 },
  { prop: 'fw', label: '浮物', type: 'number', precision: 2 },
  { prop: 'zjw', label: '中间物', type: 'number', precision: 2 },
  { prop: 'remark', label: '备注', type: 'textarea', span: 24 },
]

const visible = ref(false)
const saving = ref(false)
const editingId = ref(null)

const form = reactive({
  date: moment().format('YYYY-MM-DD'),
  time: moment().format('HH:mm'),
  coalName: '',
  sf: undefined,
  hf: undefined,
  cw: undefined,
  fw: undefined,
  zjw: undefined,
  remark: '',
})

const dialogTitle = computed(() =>
  editingId.value == null ? '新增生产过程检测' : '编辑生产过程检测'
)

function fieldPlaceholder(f) {
  const name = String(f.label || '').trim() || '内容'
  if (f.type === 'date') return '请选择日期'
  if (f.type === 'time') return '请选择时间'
  if (f.type === 'number') return `请输入${name}`
  return `请输入${name}`
}

function formatDate(v) {
  if (!v) return ''
  return moment(v).format('YYYY-MM-DD')
}

function resetForm() {
  editingId.value = null
  Object.assign(form, {
    date: moment().format('YYYY-MM-DD'),
    time: moment().format('HH:mm'),
    coalName: '',
    sf: undefined,
    hf: undefined,
    cw: undefined,
    fw: undefined,
    zjw: undefined,
    remark: '',
  })
}

function pickRecord(data) {
  Object.assign(form, {
    date: formatDate(data.Date),
    time: data.Time || moment().format('HH:mm'),
    coalName: data.CoalName || '',
    sf: data.Sf ?? undefined,
    hf: data.Hf ?? undefined,
    cw: data.Cw ?? undefined,
    fw: data.Fw ?? undefined,
    zjw: data.Zjw ?? undefined,
    remark: data.Remark || '',
  })
}

function buildPayload() {
  return {
    Id: editingId.value ?? 0,
    Date: form.date,
    Time: normalizeProcessCoalTime(form.time),
    CoalName: String(form.coalName ?? '').trim(),
    Sf: form.sf ?? null,
    Hf: form.hf ?? null,
    Cw: form.cw ?? null,
    Fw: form.fw ?? null,
    Zjw: form.zjw ?? null,
    Remark: String(form.remark ?? '').trim() || null,
  }
}

function openCreate() {
  resetForm()
  visible.value = true
}

async function openEdit(row) {
  if (!row?.Id) return
  editingId.value = row.Id
  try {
    const r = await GeQualityProcessCoalById(row.Id)
    const data = parseQualityProcessCoalEntity(r)
    if (!data) {
      ElMessage.error('获取详情失败')
      return
    }
    pickRecord(data)
    visible.value = true
  } catch (e) {
    ElMessage.error(e?.message || '获取详情失败')
  }
}

async function submit() {
  if (!form.date || !form.time || !String(form.coalName ?? '').trim()) {
    ElMessage.warning('请填写日期、时间、检测产品')
    return
  }
  saving.value = true
  try {
    const r = await SaveQualityProcessCoal(buildPayload())
    if (r?.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return
    }
    ElMessage.success('保存成功')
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
.el-dialog.app-dialog .pc-entry-form.el-form--inline {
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

  .production-entry-form__field--wide {
    height: auto;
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

  .production-entry-form__field--wide .production-entry-form__control,
  .production-entry-form__field--wide .el-textarea {
    height: auto !important;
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

  .production-entry-form__field .el-input__inner,
  .production-entry-form__field .el-textarea__inner {
    font-size: var(--app-control-input-font-size);
    line-height: 1.4;
  }
}
</style>
