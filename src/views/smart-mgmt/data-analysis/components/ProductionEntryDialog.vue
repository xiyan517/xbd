<template>
  <Dialog
    v-model="visible"
    :title="dialogTitle"
    :width="dialogWidth"
    :max-height="dialogMaxHeight"
    :fullscreen="false"
    append-to-body
  >
    <div class="app-dialog__section-title">填报信息</div>
    <el-form
      class="production-entry-form"
      :style="formStyle"
      :inline="true"
      v-loading="loading"
      :model="form"
      :label-width="formLabelWidth"
      label-position="right"
    >
      <el-row>
        <el-col
          v-for="f in mod.fields"
          :key="f.prop"
          :span="12"
        >
          <el-form-item
            :label="f.label"
            :required="f.required"
          >
            <div
              v-if="isLocked(f)"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <span class="production-entry-form__readonly">{{ displayValue(f) }}</span>
            </div>
            <div
              v-else-if="f.type === 'date'"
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
              v-else-if="f.type === 'select'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-select
                v-model="form[f.prop]"
                class="production-entry-form__control"
                :placeholder="fieldPlaceholder(f)"
                clearable
              >
                <el-option v-for="o in f.options || []" :key="o" :label="o" :value="o" />
              </el-select>
            </div>
            <div
              v-else-if="f.type === 'number'"
              class="production-entry-form__field"
              :style="controlBoxStyle"
            >
              <el-input-number
                v-model="form[f.prop]"
                class="production-entry-form__control"
                :min="0"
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
import { ElMessage ,ElTimePicker} from 'element-plus'
import moment from 'moment'
import { Dialog } from '@/components/Dialog'
import { PRODUCTION_ENTRY_MODULES } from '@/config/productionEntryModules'
import { createProductionEntryApi } from '@/utils/productionEntryApi'
import { formatTimeHm, normalizeTimeHm } from '@/utils/productionTimeFormat'

const props = defineProps({
  moduleKey: { type: String, required: true },
})

const emit = defineEmits(['saved'])

const mod = computed(() => PRODUCTION_ENTRY_MODULES[props.moduleKey])
const api = computed(() => createProductionEntryApi(mod.value.apiBase))

const dialogWidth = 'calc(880 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(670 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(148 * 100vw / var(--design-w))'

/** 设计稿控件宽度（@1920 屏下即 150px，随视口等比缩放） */
const controlWidthArtboard = 200
const controlWidth = `calc(${controlWidthArtboard} * 100vw / var(--design-w))`
const controlHeight = 'max(var(--app-control-input-min-height-px), var(--app-control-input-height))'
const formStyle = {
  '--production-entry-control-width': controlWidth,
  '--production-entry-control-height': controlHeight
}
const controlBoxStyle = {
  width: controlWidth,
  height: controlHeight
}

const visible = ref(false)
const loading = ref(false)
const saving = ref(false)
const editingId = ref(null)
const form = reactive({})

const dialogTitle = computed(() => {
  const t = mod.value?.title || '填报'
  return editingId.value ? `编辑${t}` : `新增${t}`
})

function isLocked(f) {
  return editingId.value != null && f.lockOnEdit
}

function displayValue(f) {
  const v = form[f.prop]
  if (v === undefined || v === null || v === '') return '--'
  if (f.type === 'time') return formatTimeHm(v)
  return String(v)
}

function fieldPlaceholder(f) {
  const name = String(f.label || '').replace(/\(.*?\)/g, '').trim() || '内容'
  if (f.type === 'date') return '请选择日期'
  if (f.type === 'time') return '请选择时间'
  if (f.type === 'select') return `请选择${name}`
  if (f.type === 'number') return `请输入${name}`
  return `请输入${name}`
}

function resetForm() {
  editingId.value = null
  mod.value.fields.forEach((f) => {
    form[f.prop] = f.type === 'number' ? undefined : ''
  })
}

function pickRecord(data) {
  const d = data?.data ?? data
  mod.value.fields.forEach((f) => {
    let v = d?.[f.prop] ?? d?.[f.prop.charAt(0).toUpperCase() + f.prop.slice(1)]
    if (f.type === 'date' && v) {
      v = moment(v).format('YYYY-MM-DD')
    }
    if (f.type === 'time' && v) {
      v = normalizeTimeHm(v)
    }
    form[f.prop] = v ?? (f.type === 'number' ? undefined : '')
  })
}

function buildPayload() {
  const o = {}
  for (const f of mod.value.fields) {
    const v = form[f.prop]
    if (v === undefined || v === '') {
      if (f.required) o[f.prop] = v
      continue
    }
    o[f.prop] = f.type === 'time' ? normalizeTimeHm(v) : v
  }
  return o
}

function validate() {
  for (const f of mod.value.fields) {
    if (!f.required) continue
    const v = form[f.prop]
    if (v === undefined || v === null || v === '') {
      ElMessage.warning(`请填写${f.label}`)
      return false
    }
  }
  return true
}

async function openCreate() {
  resetForm()
  visible.value = true
}

async function openEdit(id) {
  if (!id) return
  resetForm()
  editingId.value = id
  visible.value = true
  loading.value = true
  try {
    const r = await api.value.get(id)
    if (r?.code != null && r.code !== 200) {
      ElMessage.error(r?.msg || '加载失败')
      visible.value = false
      return
    }
    pickRecord(r)
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
    visible.value = false
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (!validate()) return
  saving.value = true
  try {
    const payload = buildPayload()
    const r =
      editingId.value == null
        ? await api.value.create(payload)
        : await api.value.update(editingId.value, payload)
    if (r?.code != null && r.code !== 200) {
      ElMessage.error(r?.msg || '保存失败')
      return
    }
    ElMessage.success('已保存')
    visible.value = false
    emit('saved')
  } catch (e) {
    ElMessage.error(String(e?.message ?? e))
  } finally {
    saving.value = false
  }
}

function onClosed() {
  resetForm()
}

watch(visible, (val) => {
  if (!val) onClosed()
})

defineExpose({ openCreate, openEdit })
</script>

<style lang="less">
/* append-to-body：统一外框宽高，内部控件（含 el-select）100% 填满 */
.el-dialog.app-dialog .production-entry-form.el-form--inline {
  --production-entry-control-width: calc(150 * 100vw / var(--design-w));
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
  .production-entry-form__field .el-select,
  .production-entry-form__field .el-date-editor,
  .production-entry-form__field .el-time-picker,
  .production-entry-form__field .el-input-number {
    display: block;
    width: 100% !important;
    height: 100% !important;
    max-width: 100%;
    box-sizing: border-box;
  }

  .production-entry-form__field .el-input-number .el-input__inner{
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

  .production-entry-form__field .el-select__selection {
    flex: 1;
    min-width: 0;
    align-items: center;
    padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    box-sizing: border-box;
  }

  .production-entry-form__field .el-select__suffix {
    align-items: center;
    padding-top: calc(4 * 100vh / var(--design-h));
    padding-bottom: calc(4 * 100vh / var(--design-h));
    padding-right: calc(4 * 100vw / var(--design-w));
  }

  .production-entry-form__field .el-select__placeholder,
  .production-entry-form__field .el-select__selected-item {
    font-size: var(--app-control-input-font-size);
    line-height: 1.4;
    padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
    box-sizing: border-box;
  }

  .production-entry-form__field .el-input__inner {
    font-size: var(--app-control-input-font-size);
    line-height: 1.4;
  }

  .production-entry-form__field .el-input__wrapper .el-input__inner {
    padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
    box-sizing: border-box;
  }

  .production-entry-form__readonly {
    display: flex;
    align-items: center;
    width: 100%;
    height: 100%;
    line-height: 1.4;
    color: var(--el-text-color-regular);
  }
}
</style>
