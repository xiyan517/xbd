<template>
  <Dialog
    v-model="dialogVisible"
    :title="props.dialogTitle"
    class="my-dialog"
    :width="dialogWidth"
  >
    <div class="my-dialog__body">
      <el-form
        ref="formRef"
        class="my-dialog-form"
        :model="form"
        :label-width="formLabelWidth"
        :rules="rules"
      >
        <el-form-item
          :label="isMonthEditable ? '月份选择' : '月份'"
          prop="month"
          :class="{ 'is-month-readonly': !isMonthEditable }"
        >
          <el-date-picker
            v-if="isMonthEditable"
            v-model="form.month"
            class="my-dialog-form__month"
            type="month"
            placeholder="选择一个月份"
            value-format="YYYY-MM"
            :popper-class="datePopperClass"
          />
          <span v-else class="my-dialog-form__text">{{ monthDisplayText }}</span>
        </el-form-item>
      </el-form>
      <p v-if="!form.month" class="my-dialog__hint">
        请先选择月份；下方为毛煤 / 原煤 / 产品煤三类排产计划。
      </p>
      <el-tabs v-model="activeName" class="my-dialog-tabs" :lazy="false">
        <el-tab-pane
          v-for="(item, index) in tabOptions"
          :key="item.label"
          :name="String(index)"
          :label="item.label"
        >
          <el-table
            :data="item.data"
            class="my-dialog-table"
            :class="{ 'my-dialog-table--detail': props.isDetail }"
            :height="tableHeight"
            show-summary
          >
            <el-table-column
              prop="typeName"
              :label="index === 2 ? '产品煤名称' : '煤层名称'"
              min-width="120"
            />
            <el-table-column prop="volume" label="产量" min-width="160">
              <template #default="scope">
                <el-input-number
                  v-model="scope.row.volume"
                  class="my-dialog-table__volume-input"
                  placeholder="请输入产量"
                  :min="0"
                  :disabled="props.isDetail"
                  controls-position="right"
                />
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>
    <template #footer v-if="!props.isDetail">
      <div class="my-dialog__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确认</el-button>
      </div>
    </template>
  </Dialog>
</template>
<script setup>
import { Dialog } from '@/components/Dialog'
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import moment from 'moment';
import { GetTypeLists } from '@/api/common'
import { MonthAdd, GetMonthPlanDetails, MonthUpdate } from '@/api/monthplan'
import { rowsFromTypeListApi, splitPlanDetailsPayload } from '../../planDialogHelpers'

const dialogWidth = 'calc(800 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(80 * 100vw / var(--design-w))'
const tableHeight = 'calc(500 * 100vh / var(--design-h))'
const datePopperClass = 'my-dialog-datepicker-popper'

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

const isMonthEditable = computed(() => props.dialogTitle === '新增排产计划')

//#region 表单
const formRef = ref(null)
const form = ref({
  month: ''
})

const monthDisplayText = computed(() => {
  const m = form.value.month
  if (m == null || m === '') return '—'
  const parsed = moment(m, ['YYYY-MM', 'YYYY/MM'], true)
  return parsed.isValid() ? parsed.format('YYYY年MM月') : String(m)
})

const rules = ref({
  month: [
    {
      required: true,
      message: '请选择一个月份',
      trigger: 'change',
    },
  ]
})
//#endregion

//#region 标签页tab
const activeName = ref('0')
const tabOptions = ref([
  { label: '毛煤排产计划', data: [], total: 0 },
  { label: '原煤排产计划', data: [], total: 0 },
  { label: '产品煤排产计划', data: [], total: 0 },
])
//#endregion

const dialogVisible = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emit('update:modelValue', value);
  },
});

watch(
  () => props.dialogTableVal,
  () => {
    form.value = { ...form.value, ...props.dialogTableVal };
  },
  { deep: true, immediate: true },
);

const SumFun = () => {
  for (let i = 0; i < 3; i++) {
    let sum = 0;
    tabOptions.value[i].data.forEach(item => {
      sum += item.volume;
    });
    tabOptions.value[i].total = sum;
  }
}

const handleSubmit = async () => {
  SumFun()

  const param = {
    id: form.value.id,
    year: '',
    month: form.value.month,
    rawCoalPlanVolume: tabOptions.value[0].total,
    rawCoalWashingPlanVolume: tabOptions.value[1].total,
    productCoalPlanVolume: tabOptions.value[2].total,
    details: [...tabOptions.value[0].data, ...tabOptions.value[1].data, ...tabOptions.value[2].data]
  }
  formRef.value.validate(async (valid) => {
    if (valid) {
      if (props.dialogTitle === '新增排产计划') {
        await MonthAdd(param).then(res => {
          if (res.code === 200) {
            ElMessage.success('添加成功')
            emit('initList')
          } else {
            ElMessage.error('添加失败 ' + res.msg)
          }
        }).catch(err => {
          ElMessage.error('添加失败')
          console.error(err);
        })
      } else {
        await MonthUpdate(param).then(res => {
          if (res.code === 200) {
            ElMessage.success('修改成功')
            emit('initList')
          } else {
            ElMessage.error('修改失败 ' + res.msg)
          }
        }).catch(err => {
          ElMessage.error('修改失败')
          console.error(err);
        })
      }
      dialogVisible.value = false
    } else {
      return false;
    }
  })
}

const CoalListFun = async (index, coal) => {
  try {
    const res = await GetTypeLists(coal)
    if (res.code === 200 && res.data != null) {
      tabOptions.value[index].data = rowsFromTypeListApi(res.data)
      if (!tabOptions.value[index].data.length) {
        ElMessage.warning(`未获取到「${coal}」类型数据，请在系统类型字典中维护。`)
      }
    } else {
      console.error(res.msg);
    }
  } catch (err) {
    console.error(err)
  }
}

const MonthPlanDetailsFun = async (planID) => {
  if (planID == null || planID === '') return
  try {
    const res = await GetMonthPlanDetails(planID)
    if (res.code === 200 && res.data != null) {
      const p = splitPlanDetailsPayload(res.data)
      tabOptions.value[0].data = p.romCoals
      tabOptions.value[1].data = p.rawCoals
      tabOptions.value[2].data = p.productCoals
    } else {
      console.error(res.msg);
    }
  } catch (err) {
    console.error(err)
  }
}

watch(
  () => [props.modelValue, props.dialogTableVal?.id, props.dialogTitle],
  ([open, rowId, title]) => {
    if (!open) return
    void (async () => {
      activeName.value = '0'
      await Promise.all([
        CoalListFun(0, '毛煤'),
        CoalListFun(1, '原煤'),
        CoalListFun(2, '产品煤'),
      ])
      if (title !== '新增排产计划' && rowId != null && rowId !== '') {
        await MonthPlanDetailsFun(rowId)
      }
    })()
  },
  { immediate: true },
)
</script>

<style lang="less">
/* 弹窗 teleport 到 body，需非 scoped */
.my-dialog {
  border-radius: calc(8 * 100vw / var(--design-w));
  font-size: calc(13 * 100vw / var(--design-w));
  line-height: 1.4;
  --el-font-size-base: calc(13 * 100vw / var(--design-w));
  --el-form-label-font-size: calc(13 * 100vw / var(--design-w));

  .el-dialog__header {
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }

  .el-dialog__title {
    font-size: calc(16 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1.4;
    color: #000000;
  }

  .el-dialog__body {
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    font-size: calc(13 * 100vw / var(--design-w));
  }

  .el-dialog__footer {
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .my-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --my-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --my-dialog-btn-font: calc(13 * 100vw / var(--design-w));

      --el-button-size: max(26px, var(--my-dialog-btn-h));
      min-height: max(26px, var(--my-dialog-btn-h)) !important;
      height: max(26px, var(--my-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--my-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

.my-dialog-datepicker-popper {
  font-size: calc(13 * 100vw / var(--design-w));

  .el-date-picker__header-label,
  .el-year-table td .cell,
  .el-month-table td .cell {
    font-size: calc(13 * 100vw / var(--design-w));
  }
}
</style>

<style scoped lang="less">
.my-dialog-form {
  --apd-form-font-size: calc(13 * 100vw / var(--design-w));
  --apd-form-control-width: calc(200 * 100vw / var(--design-w));
  --apd-form-control-height: calc(32 * 100vh / var(--design-h));
  --apd-form-control-min-h: 28px;
  --apd-form-input-px: calc(10 * 100vw / var(--design-w));
  --apd-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
  }

  :deep(.el-form-item__label) {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    height: auto;
    font-size: var(--apd-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    display: flex;
    align-items: center;
    width: var(--apd-form-control-width);
    max-width: 100%;
    min-height: max(var(--apd-form-control-min-h), var(--apd-form-control-height));
    line-height: 1.4;
  }

  :deep(.el-form-item.is-month-readonly) {
    align-items: center;

    .el-form-item__label {
      line-height: max(var(--apd-form-control-min-h), var(--apd-form-control-height));
    }

    .el-form-item__content {
      width: auto;
      flex: 1;
      min-width: 0;
    }
  }

  &__month {
    width: 100%;
  }

  &__text {
    display: inline-flex;
    align-items: center;
    min-height: max(var(--apd-form-control-min-h), var(--apd-form-control-height));
    font-size: var(--apd-form-font-size);
    line-height: 1.4;
    color: #000000;
    word-break: break-all;
  }

  :deep(.el-date-editor) {
    width: 100%;
    height: max(var(--apd-form-control-min-h), var(--apd-form-control-height));
    font-size: var(--apd-form-font-size);

    .el-input__wrapper {
      min-height: max(var(--apd-form-control-min-h), var(--apd-form-control-height));
      padding: var(--apd-form-input-py) var(--apd-form-input-px);
      font-size: var(--apd-form-font-size);
      border-radius: var(--app-filter-bar-radius);
      box-sizing: border-box;
    }

    .el-input__inner {
      font-size: var(--apd-form-font-size);
      line-height: 1.5;
    }
  }
}

.my-dialog__hint {
  margin: 0 0 calc(12 * 100vh / var(--design-h));
  font-size: calc(13 * 100vw / var(--design-w));
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.my-dialog-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  :deep(.el-tabs__item) {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: 0 calc(16 * 100vw / var(--design-w));
    height: calc(36 * 100vh / var(--design-h));
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
  }
}

.my-dialog-table {
  --apd-table-font-size: calc(13 * 100vw / var(--design-w));
  --apd-table-cell-py: calc(6 * 100vh / var(--design-h));
  --apd-table-cell-px: calc(8 * 100vw / var(--design-w));
  --apd-table-control-height: calc(32 * 100vh / var(--design-h));
  --apd-table-control-min-h: 26px;
  --apd-table-control-px: calc(8 * 100vw / var(--design-w));
  --apd-table-control-py: calc(4 * 100vh / var(--design-h));
  --apd-table-number-btn-size: calc(28 * 100vw / var(--design-w));
  --apd-table-number-width: calc(200 * 100vw / var(--design-w));

  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table) {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: var(--app-list-table-header-bg);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
    --el-table-tr-bg-color: var(--app-list-table-row-bg);
    --el-font-size-base: var(--apd-table-font-size);
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell),
  :deep(.el-table__footer-wrapper .el-table__cell) {
    border: none !important;
    font-size: var(--apd-table-font-size);
    padding: var(--apd-table-cell-py) var(--apd-table-cell-px);
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg) !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    background-color: var(--app-list-table-row-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }

  :deep(.el-table__footer-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg) !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
  }

  :deep(.el-table .cell) {
    padding: var(--apd-table-cell-py) var(--apd-table-cell-px);
    line-height: 1.4;
    font-size: var(--apd-table-font-size);
  }

  &__volume-input {
    width: var(--apd-table-number-width);
    max-width: 80%;
    font-size: var(--apd-table-font-size);
    line-height: 1.4;

    :deep(.el-input__wrapper) {
      min-height: max(var(--apd-table-control-min-h), var(--apd-table-control-height));
      padding: var(--apd-table-control-py) var(--apd-table-control-px);
      padding-right: calc(var(--apd-table-number-btn-size) + 4 * 100vw / var(--design-w));
      font-size: var(--apd-table-font-size);
      border-radius: var(--app-filter-bar-radius);
      box-shadow: 0 0 0 1px var(--el-border-color) inset;
      box-sizing: border-box;
    }

    :deep(.el-input__inner) {
      font-size: var(--apd-table-font-size) !important;
      line-height: 1.4;
      text-align: left;
    }

    :deep(.el-input-number__decrease),
    :deep(.el-input-number__increase) {
      width: var(--apd-table-number-btn-size);
      font-size: calc(12 * 100vw / var(--design-w));

      .el-icon {
        font-size: calc(12 * 100vw / var(--design-w));
      }
    }
  }

  &--detail :deep(.el-table__body .el-table__cell) {
    padding: calc(8 * 100vh / var(--design-h)) var(--apd-table-cell-px);
  }

  &--detail &__volume-input {
    :deep(.el-input__wrapper) {
      box-shadow: none;
      background: transparent;
      padding-left: 0;
      padding-right: 0;
    }

    :deep(.el-input-number__decrease),
    :deep(.el-input-number__increase) {
      display: none;
    }
  }
}
</style>
