<template>
  <el-drawer
    v-model="dialogVisible"
    :title="props.dialogTitle"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="production-drawer"
  >
    <div class="production-drawer__body">
      <div class="production-base-info" :class="{ 'production-base-info--detail': props.isDetail }">
        <div class="production-dialog-form__section-title">生产任务基本信息</div>
        <el-form
          v-if="props.isDetail"
          class="production-dialog-form production-dialog-form--detail"
          :model="form"
          :label-width="formDetailLabelWidth"
          label-position="left"
        >
          <el-form-item label="生产系统：">
            <span class="production-dialog-form__text">{{ form.systemName || '—' }}</span>
          </el-form-item>
          <el-form-item label="产品煤：">
            <span class="production-dialog-form__text">{{ form.productCoal || '—' }}</span>
          </el-form-item>
          <el-form-item label="起始时间：">
            <span class="production-dialog-form__text">{{ formatDateTime(form.startTime) }}</span>
          </el-form-item>
          <el-form-item label="结束时间：">
            <span class="production-dialog-form__text">{{ formatDateTime(form.endTime) }}</span>
          </el-form-item>
          <el-form-item label="原煤入洗量：">
            <span class="production-dialog-form__text">{{ displayNumber(form.rawCoalInWash) }}</span>
          </el-form-item>
          <el-form-item label="产品煤产量：">
            <span class="production-dialog-form__text">{{ displayNumber(form.productCoalOutput) }}</span>
          </el-form-item>
          <el-form-item label="产品仓：">
            <span class="production-dialog-form__text">{{ form.productStorage || '—' }}</span>
          </el-form-item>
        </el-form>
        <el-form
          v-else
          ref="formRef"
          class="production-dialog-form"
          :model="form"
          :label-width="formLabelWidth"
          :rules="rules"
        >
          <el-form-item label="生产系统" prop="systemName">
            <el-select
              v-model="form.systemName"
              placeholder="请选择生产系统"
              popper-class="production-dialog-select-popper"
            >
              <el-option v-for="item in sysOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="产品煤" prop="productCoal">
            <el-select
              v-model="form.productCoal"
              placeholder="请选择产品煤"
              popper-class="production-dialog-select-popper"
            >
              <el-option v-for="item in pdcoalOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="起始时间" prop="startTime">
            <el-date-picker
              v-model="form.startTime"
              type="datetime"
              placeholder="选择起始时间"
              value-format="YYYY-MM-DDTHH:mm:ss"
              :popper-class="datePopperClass"
            />
          </el-form-item>
          <el-form-item label="结束时间" prop="endTime">
            <el-date-picker
              v-model="form.endTime"
              type="datetime"
              placeholder="选择结束时间"
              value-format="YYYY-MM-DDTHH:mm:ss"
              :popper-class="datePopperClass"
            />
          </el-form-item>
          <el-form-item label="原煤入洗量" prop="rawCoalInWash">
            <el-input-number
              v-model="form.rawCoalInWash"
              class="production-dialog-form__number"
              placeholder="请输入原煤入洗量"
              :min="0"
              controls-position="right"
            />
          </el-form-item>
          <el-form-item label="产品煤产量" prop="productCoalOutput">
            <el-input-number
              v-model="form.productCoalOutput"
              class="production-dialog-form__number"
              placeholder="产品煤产量"
              :min="0"
              controls-position="right"
            />
          </el-form-item>
          <el-form-item label="产品仓" prop="productStorage">
            <el-select
              v-model="form.productStorage"
              placeholder="请选择产品仓"
              popper-class="production-dialog-select-popper"
            >
              <el-option v-for="item in storageOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <div class="production-wash-info">
        <div class="production-wash-info__head">
          <div class="production-dialog-form__section-title production-wash-info__section-title">入洗情况</div>
          <el-button
            v-if="!props.isDetail"
            type="primary"
            class="production-wash-info__add-btn"
            :icon="Plus"
            @click="handleAddColumn"
          />
        </div>
        <el-table
          :data="form.details"
          class="production-drawer__table"
          size="small"
        >
          <el-table-column label="原煤仓" align="center" header-align="center" min-width="120">
            <template #default="scope">
              <span v-if="props.isDetail" class="production-drawer__cell-text">
                {{ scope.row.rawCoalStorage || '—' }}
              </span>
              <el-select
                v-else
                v-model="scope.row.rawCoalStorage"
                placeholder="请选择"
                popper-class="production-dialog-select-popper"
              >
                <el-option v-for="item in rawstoOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="入洗原煤" align="center" header-align="center" min-width="120">
            <template #default="scope">
              <span v-if="props.isDetail" class="production-drawer__cell-text">
                {{ scope.row.rawCoalInWash || '—' }}
              </span>
              <el-select
                v-else
                v-model="scope.row.rawCoalInWash"
                placeholder="请选择"
                popper-class="production-dialog-select-popper"
              >
                <el-option v-for="item in rawcoalOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="入洗配比" align="center" header-align="center" min-width="120">
            <template #default="scope">
              <span v-if="props.isDetail" class="production-drawer__cell-text">
                {{ displayNumber(scope.row.washRatio) }}
              </span>
              <el-input-number
                v-else
                v-model="scope.row.washRatio"
                class="production-drawer__ratio-input"
                placeholder="请输入入洗配比"
                :min="0"
                :step="0.1"
                controls-position="right"
              />
            </template>
          </el-table-column>
          <el-table-column
            v-if="!props.isDetail"
            label="操作"
            align="center"
            header-align="center"
            width="80"
          >
            <template #default="scope">
              <el-link
                v-if="form.details.length > 1"
                type="danger"
                class="production-drawer__del-link"
                @click="DelShiftDetail(scope.row)"
              >
                删除
              </el-link>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
    <template #footer v-if="!props.isDetail">
      <div class="production-drawer__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确认</el-button>
      </div>
    </template>
  </el-drawer>
</template>
<script setup>
import { Plus } from '@element-plus/icons-vue';
import { computed, ref, watch, onMounted } from 'vue';
import moment from 'moment';
import { ElMessage, ElLink,ElDrawer } from 'element-plus';
import { GetTypeLists } from '@/api/common'
import { ProductionAdd, ProductionUpdate, GetWashDetails } from '@/api/production'

const drawerSize = 'calc(800 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'
const formDetailLabelWidth = 'calc(110 * 100vw / var(--design-w))'
const datePopperClass = 'production-dialog-datepicker-popper'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  dialogTitle: {
    type: String,
    default: ''
  },
  isDetail: {
    type: Boolean,
    default: false
  },
  dialogTableVal: {
    type: Object,
    default: function () {
      return {};
    },
  },
});

const emit = defineEmits(['update:modelValue', 'initList']);

const dialogVisible = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emit('update:modelValue', value);
  },
});

const formatDateTime = (val) => {
  if (val == null || val === '') return '—'
  const m = moment(val)
  return m.isValid() ? m.format('YYYY-MM-DD HH:mm:ss') : String(val)
}

const displayNumber = (val) => {
  if (val == null || val === '') return '—'
  return String(val)
}

const sysOptions = ref([])
const pdcoalOptions = ref([])
const rawcoalOptions = ref([])
const storageOptions = ref([])
const rawstoOptions = ref([])
let id = 0

const formRef = ref(null)
const form = ref({
  systemName: '',
  productCoal: '',
  startTime: null,
  endTime: null,
  rawCoalInWash: 0,
  productCoalOutput: 0,
  productStorage: '',
  details: [
    { id: id++, rawCoalStorage: '', rawCoalInWash: '', washRatio: 0 }
  ]
})

const rules = ref({
  systemName: [
    { required: true, message: '请选择一个生产系统', trigger: 'change' },
  ],
  productCoal: [
    { required: true, message: '请选择一个产品煤', trigger: 'change' },
  ],
  startTime: [
    { required: true, message: '请选择开始时间', trigger: 'change' },
  ],
  productStorage: [
    { required: true, message: '请选择产品仓', trigger: 'change' },
  ],
  rawCoalInWash: [
    { required: true, message: '请输入原煤入洗量', trigger: 'blur' },
  ],
  productCoalOutput: [
    { required: true, message: '请输入产品煤产量', trigger: 'blur' },
  ],
})

const handleAddColumn = () => {
  form.value.details.push({ id: id++, rawCoalStorage: '', rawCoalInWash: '', washRatio: 0 })
}

const DelShiftDetail = (row) => {
  const index = form.value.details.findIndex(item => item.id === row.id);
  if (index !== -1) {
    form.value.details.splice(index, 1);
  }
}

watch(
  () => props.dialogTableVal,
  () => {
    if (props.dialogTitle !== '新增生产任务') {
      form.value = { ...form.value, ...props.dialogTableVal };
    }
  },
  { deep: true, immediate: true },
);

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      if (props.dialogTitle === '新增生产任务') {
        await ProductionAdd(form.value).then(res => {
          if (res.code === 200) {
            ElMessage.success('添加成功')
            emit('initList')
            dialogVisible.value = false
          } else {
            ElMessage.error('添加失败 ' + res.msg)
          }
        }).catch(err => {
          ElMessage.error('添加失败')
          console.error(err);
        })
      } else {
        await ProductionUpdate(form.value).then(res => {
          if (res.code === 200) {
            ElMessage.success('修改成功')
            emit('initList')
            dialogVisible.value = false
          } else {
            ElMessage.error('修改失败 ' + res.msg)
          }
        }).catch(err => {
          ElMessage.error('修改失败')
          console.error(err);
        })
      }
    } else {
      return false;
    }
  })
}

const WashDetailsFun = async (planID) => {
  if (planID == null || planID === '') return
  await GetWashDetails(planID).then(res => {
    if (res.code === 200) {
      form.value.details = res.data.map(item => ({
        id: item.id,
        rawCoalStorage: item.rawCoalStorage,
        rawCoalInWash: item.rawCoalInWash,
        washRatio: item.washRatio
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const SysListFun = async () => {
  await GetTypeLists('System').then(res => {
    if (res.code === 200) {
      sysOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const PdCoalListFun = async () => {
  await GetTypeLists('产品煤').then(res => {
    if (res.code === 200) {
      pdcoalOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const RawCoalListFun = async () => {
  await GetTypeLists('原煤').then(res => {
    if (res.code === 200) {
      rawcoalOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const RawStoListFun = async () => {
  await GetTypeLists('Raw_Storage').then(res => {
    if (res.code === 200) {
      rawstoOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const StorageListFun = async () => {
  await GetTypeLists('Product_Storage').then(res => {
    if (res.code === 200) {
      storageOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

watch(
  () => [props.modelValue, props.dialogTableVal?.id, props.dialogTitle],
  ([open, planId, title]) => {
    if (!open) return
    if (title !== '新增生产任务' && planId != null && planId !== '') {
      WashDetailsFun(planId)
    }
  },
)

onMounted(() => {
  SysListFun()
  RawCoalListFun()
  PdCoalListFun()
  StorageListFun()
  RawStoListFun()
})
</script>

<style lang="less">
/* 抽屉 teleport 到 body，class 在面板根节点，需非 scoped */
.production-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.production-drawer.el-drawer {
  .el-drawer__header,
  .el-drawer__body,
  .el-drawer__footer {
    background: transparent;
  }

  .el-drawer__header {
    margin-bottom: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(12 * 100vh / var(--design-h));
  }

  .el-drawer__title {
    font-size: calc(18 * 100vw / var(--design-w));
    font-weight: 600;
    line-height: 1.4;
    color: #000000;
  }

  .el-drawer__body {
    display: flex;
    flex-direction: column;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow: hidden;
    font-size: calc(13 * 100vw / var(--design-w));
  }

  .el-drawer__footer {
    padding: calc(14 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    border-top: 1px solid rgba(219, 237, 247, 0.9);
  }

  .production-drawer__footer .el-button {
    --production-drawer-footer-btn-h: calc(38 * 100vh / var(--design-h));
    --production-drawer-footer-btn-font: calc(14 * 100vw / var(--design-w));

    --el-button-size: max(32px, var(--production-drawer-footer-btn-h));
    min-height: max(32px, var(--production-drawer-footer-btn-h)) !important;
    height: auto !important;
    padding: calc(8 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w)) !important;
    font-size: var(--production-drawer-footer-btn-font);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.production-dialog-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(4 * 100vh / var(--design-h)) 0;
  }

  .el-select-dropdown__item {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
      background-color: #eef4ff;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }
}

.production-dialog-datepicker-popper {
  font-size: calc(13 * 100vw / var(--design-w));

  .el-picker-panel__shortcut,
  .el-date-table td .el-date-table-cell {
    font-size: calc(13 * 100vw / var(--design-w));
  }
}
</style>

<style scoped lang="less">
.production-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.production-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));
}

.production-drawer-table() {
  :deep(.el-table) {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: var(--app-list-table-header-bg);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
    --el-table-tr-bg-color: var(--app-list-table-row-bg);
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell) {
    border: none !important;
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg) !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
    font-size: var(--production-drawer-table-font-size);
    padding: var(--production-drawer-table-cell-py) var(--production-drawer-table-cell-px);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--production-drawer-table-font-size);
    padding: var(--production-drawer-table-cell-py) var(--production-drawer-table-cell-px);
    background-color: var(--app-list-table-row-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }

  :deep(.el-table .cell) {
    line-height: 1.4;
    padding: var(--production-drawer-table-cell-py) var(--production-drawer-table-cell-px);
  }
}

.production-drawer__table {
  --production-drawer-table-font-size: calc(13 * 100vw / var(--design-w));
  --production-drawer-table-cell-py: calc(8 * 100vh / var(--design-h));
  --production-drawer-table-cell-px: calc(8 * 100vw / var(--design-w));
  --production-drawer-table-control-height: calc(28 * 100vh / var(--design-h));
  --production-drawer-table-control-min-h: 24px;
  --production-drawer-table-control-px: calc(8 * 100vw / var(--design-w));
  --production-drawer-table-control-py: calc(4 * 100vh / var(--design-h));
  --production-drawer-table-number-btn-size: calc(28 * 100vw / var(--design-w));

  width: 100%;
  margin-top: calc(8 * 100vh / var(--design-h));
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  .production-drawer-table();

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-input-number) {
    width: 100%;
    vertical-align: middle;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--production-drawer-table-control-min-h), var(--production-drawer-table-control-height));
    padding: var(--production-drawer-table-control-py) var(--production-drawer-table-control-px);
    font-size: var(--production-drawer-table-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
    box-sizing: border-box;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--production-drawer-table-font-size);
    line-height: 1.4;
  }
}

.production-drawer__ratio-input {
  width: 100%;

  :deep(.el-input__wrapper) {
    padding-right: calc(var(--production-drawer-table-number-btn-size) + 4 * 100vw / var(--design-w));
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    width: var(--production-drawer-table-number-btn-size);
    font-size: calc(12 * 100vw / var(--design-w));
  }
}

.production-drawer__cell-text {
  display: inline-block;
  width: 100%;
  font-size: var(--production-drawer-table-font-size);
  line-height: 1.4;
  color: #333333;
  word-break: break-all;
}

.production-drawer__del-link {
  font-size: var(--production-drawer-table-font-size);
  line-height: 1.4;
  vertical-align: middle;
  --el-link-text-color: var(--el-color-danger);
  color: var(--el-color-danger) !important;

  &:hover,
  &:focus {
    color: color-mix(in srgb, var(--el-color-danger) 85%, #000) !important;
  }
}

.production-dialog-form {
  --production-form-control-width: calc(280 * 100vw / var(--design-w));
  --production-form-font-size: calc(13 * 100vw / var(--design-w));
  --production-form-control-height: calc(32 * 100vh / var(--design-h));
  --production-form-control-min-h: 28px;
  --production-form-input-px: calc(10 * 100vw / var(--design-w));
  --production-form-input-py: calc(6 * 100vh / var(--design-h));
  --production-form-number-btn-size: calc(28 * 100vw / var(--design-w));

  max-width: 100%;

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--production-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--production-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor),
  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--production-form-control-min-h), var(--production-form-control-height));
    padding: var(--production-form-input-py) var(--production-form-input-px);
    font-size: var(--production-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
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
  :deep(.el-select__selected-item) {
    font-size: var(--production-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-date-editor) {
    height: max(var(--production-form-control-min-h), var(--production-form-control-height));
    font-size: var(--production-form-font-size);

    .el-input__wrapper {
      padding: var(--production-form-input-py) var(--production-form-input-px);
    }
  }

  &__number {
    :deep(.el-input__wrapper) {
      padding-right: calc(var(--production-form-number-btn-size) + 4 * 100vw / var(--design-w));
    }

    :deep(.el-input__inner) {
      text-align: left;
    }

    :deep(.el-input-number__decrease),
    :deep(.el-input-number__increase) {
      width: var(--production-form-number-btn-size);
      font-size: calc(12 * 100vw / var(--design-w));
    }
  }

  &--detail {
    max-width: 100%;
    padding: calc(14 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    background: rgba(255, 255, 255, 0.72);
    border-radius: calc(8 * 100vw / var(--design-w));
    box-sizing: border-box;

    :deep(.el-form-item) {
      align-items: flex-start;
      margin-bottom: 0;
      padding: calc(10 * 100vh / var(--design-h)) 0;
      border-bottom: 1px solid rgba(219, 237, 247, 0.95);

      &:last-child {
        border-bottom: none;
        padding-bottom: 0;
      }
    }

    :deep(.el-form-item__label) {
      height: auto;
      line-height: 1.5;
      font-size: var(--production-form-font-size);
      font-weight: 500;
      color: #666666;
      justify-content: flex-start;
      text-align: left;
      padding-right: calc(12 * 100vw / var(--design-w));
    }

    :deep(.el-form-item__content) {
      width: auto;
      flex: 1;
      min-width: 0;
      line-height: 1.5;
    }
  }

  &__text {
    display: inline-block;
    width: 100%;
    font-size: calc(14 * 100vw / var(--design-w));
    line-height: 1.5;
    color: #000000;
    font-weight: 400;
    word-break: break-all;
  }
}

.production-dialog-form__section-title {
  position: relative;
  display: inline-block;
  width: fit-content;
  max-width: 100%;
  padding-left: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: calc(12 * 100vw / var(--design-w));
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

.production-base-info--detail {
  margin-bottom: calc(4 * 100vh / var(--design-h));
}

.production-wash-info {
  margin-top: calc(20 * 100vh / var(--design-h));
}

.production-wash-info__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-control-btn-gap);
  margin-bottom: calc(10 * 100vh / var(--design-h));
}

.production-wash-info__section-title {
  margin-bottom: 0;
}

.production-wash-info__add-btn {
  --production-wash-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --production-wash-add-btn-inset: calc(4 * 100vw / var(--design-w));

  flex-shrink: 0;
  box-sizing: border-box;
  width: var(--production-wash-add-btn-size) !important;
  height: var(--production-wash-add-btn-size) !important;
  min-width: var(--production-wash-add-btn-size) !important;
  padding: var(--production-wash-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}
</style>
