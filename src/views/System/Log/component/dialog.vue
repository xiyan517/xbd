<template>
  <Dialog
    v-model="dialogVisible"
    title="日志详情"
    class="log-dialog"
    :width="dialogWidth"
    align-center
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <el-form class="log-dialog-form" :model="form" :label-width="formLabelWidth">
      <el-form-item label="日志类型">
        <span class="log-dialog-form__text">{{ displayValue(form.type) }}</span>
      </el-form-item>
      <el-form-item label="使用主体">
        <span class="log-dialog-form__text">{{ displayValue(form.useBody) }}</span>
      </el-form-item>
      <el-form-item label="记录时间">
        <span class="log-dialog-form__text">{{ formatTime(form) }}</span>
      </el-form-item>
      <el-form-item label="详情" class="log-dialog-form__item--top">
        <div class="log-dialog-form__detail">{{ displayValue(form.detail) }}</div>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="log-dialog__footer">
        <el-button type="primary" @click="dialogVisible = false">关闭</el-button>
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { computed, ref, watch } from 'vue'
import moment from 'moment'

const dialogWidth = 'calc(560 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(520 * 100vh / var(--design-h))'
const dialogBodyMaxHeight = 'calc(400 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(88 * 100vw / var(--design-w))'

const props = defineProps({
  showDialog: {
    type: Boolean,
    default: false
  },
  dialogTableVal: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['update:showDialog'])

const dialogVisible = computed({
  get: () => props.showDialog,
  set: (value) => emit('update:showDialog', value)
})

const defaultForm = () => ({
  type: '',
  useBody: '',
  dt: '',
  createTime: '',
  detail: ''
})

const form = ref(defaultForm())

watch(
  () => props.dialogTableVal,
  () => {
    form.value = {
      ...defaultForm(),
      ...props.dialogTableVal
    }
  },
  { deep: true, immediate: true }
)

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

function formatTime(row) {
  const time = row.createTime || row.dt
  if (!time) return '-'
  const parsed = moment(time)
  return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm:ss') : displayValue(time)
}

function onClosed() {
  form.value = defaultForm()
}
</script>

<style lang="less">
.log-dialog.el-dialog {
  --log-dialog-max-height: v-bind(dialogMaxHeight);
  --log-dialog-body-max-height: v-bind(dialogBodyMaxHeight);

  display: flex;
  flex-direction: column;
  max-height: min(var(--log-dialog-max-height), 90vh);
  margin: auto !important;
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;

  .el-dialog__header {
    flex-shrink: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }

  .el-dialog__title {
    font-size: calc(16 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1.4;
    color: #000;
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow-x: hidden;
    overflow-y: auto;
    max-height: min(var(--log-dialog-body-max-height), calc(90vh - 120px));
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .log-dialog__footer {
    display: flex;
    justify-content: flex-end;

    .el-button {
      --log-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --log-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--log-dialog-btn-h));
      min-height: max(26px, var(--log-dialog-btn-h)) !important;
      height: max(26px, var(--log-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--log-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}
</style>

<style scoped lang="less">
.log-dialog-form {
  --log-form-font-size: calc(13 * 100vw / var(--design-w));
  --log-form-control-height: calc(32 * 100vh / var(--design-h));
  --log-form-control-min-h: 28px;
  --log-form-input-px: calc(10 * 100vw / var(--design-w));
  --log-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--log-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
  }

  &__text {
    display: block;
    min-height: max(var(--log-form-control-min-h), var(--log-form-control-height));
    padding: var(--log-form-input-py) var(--log-form-input-px);
    font-size: var(--log-form-font-size);
    line-height: 1.4;
    color: #333;
    background: #f8fafc;
    border: 1px solid rgba(24, 144, 255, 0.1);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    word-break: break-all;
  }

  &__item--top {
    align-items: flex-start;

    :deep(.el-form-item__label) {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  &__detail {
    width: 100%;
    min-height: calc(120 * 100vh / var(--design-h));
    max-height: calc(240 * 100vh / var(--design-h));
    overflow: auto;
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    font-size: var(--log-form-font-size);
    line-height: 1.6;
    color: #333;
    white-space: pre-wrap;
    word-break: break-word;
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
    border: 1px solid rgba(24, 144, 255, 0.12);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}
</style>
