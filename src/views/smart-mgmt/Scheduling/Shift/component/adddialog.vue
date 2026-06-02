<template>

  <Dialog

    v-model="dialogVisible"

    :title="props.dialogTitle"

    class="shift-add-dialog"

    :width="dialogWidth"

  >

    <div class="shift-add-dialog__body">

      <el-form
        v-if="props.isDetail"
        class="shift-add-form shift-add-form--detail"
        :model="form"
        :label-width="formDetailLabelWidth"
        label-position="left"
      >
        <el-form-item label="班制名称：">
          <span class="shift-add-form__text">{{ form.shiftName || '—' }}</span>
        </el-form-item>
      </el-form>
      <el-form
        v-else
        ref="formRef"
        class="shift-add-form"
        :model="form"
        :label-width="formLabelWidth"
        :rules="rules"
      >
        <el-form-item label="班制名称" prop="shiftName">
          <el-input
          style="width: 65% !important;"
            v-model="form.shiftName"
            class="shift-add-form__input"
            placeholder="请输入班制名称"
          />
        </el-form-item>
      </el-form>



      <div class="shift-detail">
        <div class="shift-detail__head">
          <div class="shift-detail__title">班次明细</div>
          <el-button
            v-if="!props.isDetail"
            type="primary"
            class="shift-detail__add-btn"
            :icon="Plus"
            @click="AddShiftDetail"
          />
        </div>
        <el-table
          :data="tableData"
          class="shift-detail__table"
          :class="{ 'shift-detail__table--detail': props.isDetail }"
          size="small"
        >
          <el-table-column prop="shiftDetailName" label="班次名称" align="center" header-align="center" min-width="120">
            <template #default="scope">
              <span v-if="props.isDetail" class="shift-detail__cell-text">
                {{ scope.row.shiftDetailName || '—' }}
              </span>
              <el-input
                v-else
                v-model="scope.row.shiftDetailName"
                placeholder="请输入班次名称"
              />
            </template>
          </el-table-column>
          <el-table-column prop="shiftFunction" label="班次职能" align="center" header-align="center" min-width="120">
            <template #default="scope">
              <span v-if="props.isDetail" class="shift-detail__cell-text">
                {{ scope.row.shiftFunction || '—' }}
              </span>
              <el-select
                v-else
                v-model="scope.row.shiftFunction"
                placeholder="请选择"
                popper-class="shift-detail-select-popper"
              >
                <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column prop="startTime" label="起始时间" align="center" header-align="center" min-width="110">
            <template #default="scope">
              <span v-if="props.isDetail" class="shift-detail__cell-text">
                {{ formatTimeDisplay(scope.row.startTime) }}
              </span>
              <el-time-picker
                v-else
                v-model="scope.row.startTime"
                placeholder="选择起始时间"
                format="HH:mm"
                value-format="HH:mm:ss"
              />
            </template>
          </el-table-column>
          <el-table-column prop="endTime" label="结束时间" align="center" header-align="center" min-width="110">
            <template #default="scope">
              <span v-if="props.isDetail" class="shift-detail__cell-text">
                {{ formatTimeDisplay(scope.row.endTime) }}
              </span>
              <el-time-picker
                v-else
                v-model="scope.row.endTime"
                placeholder="选择结束时间"
                format="HH:mm"
                value-format="HH:mm:ss"
              />
            </template>
          </el-table-column>
          <el-table-column
            v-if="!props.isDetail"
            label="操作"
            align="center"
            header-align="center"
            :width="shiftTableOpWidth"
          >
            <template #default="scope">
              <el-link
                type="danger"
                class="shift-detail__del-link"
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

      <div class="shift-add-dialog__footer">

        <el-button @click="dialogVisible = false">取消</el-button>

        <el-button  type="primary" @click="handleSubmit">确认</el-button>

      </div>

    </template>

  </Dialog>

</template>

<script setup>

import { Dialog } from '@/components/Dialog'
import { Plus } from '@element-plus/icons-vue';

import { computed, defineEmits, ref, defineProps, onMounted, watch } from 'vue';

import { ElMessage, ElMessageBox, ElTimePicker} from 'element-plus';

import { Add, GetShiftDetails, Update } from '@/api/shift'

import { GetTypeLists } from '@/api/common'



const dialogWidth = 'calc(800 * 100vw / var(--design-w))'

const formLabelWidth = 'calc(80 * 100vw / var(--design-w))'

const formDetailLabelWidth = 'calc(96 * 100vw / var(--design-w))'

const shiftTableOpWidth = 'calc(72 * 100vw / var(--design-w))'

const formatTimeDisplay = (val) => {
  if (val == null || val === '') return '—'
  return String(val).slice(0, 5)
}



const formRef = ref(null)

const form = ref({

  shiftName: '',

})

const rules = ref({

  shiftName: [

    {

      required: true,

      message: '请输入班制名称',

      trigger: 'blur',

    },

  ],

})



let id = 0

const createEmptyRow = () => ({

  id: id++,

  shiftDetailName: '',

  shiftFunction: '',

  startTime: '',

  endTime: '',

})



const tableData = ref([createEmptyRow()])

const options = ref([])



const AddShiftDetail = () => {

  tableData.value.push(createEmptyRow())

}



const DelShiftDetail = (row) => {
  const name = row.shiftDetailName?.trim() || '该班次'
  ElMessageBox.confirm(`确定要删除「${name}」吗？`, '是否继续？', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      const index = tableData.value.findIndex((item) => item.id === row.id)
      if (index !== -1) {
        tableData.value.splice(index, 1)
      }
    })
    .catch(() => {
      ElMessage({ type: 'info', message: '已取消删除' })
    })
}



const DetailsListFun = async () => {

  await GetShiftDetails(form.value.id)

    .then((res) => {

      if (res.code === 200) {

        tableData.value = res.data

      } else {

        console.error(res.msg)

      }

    })

    .catch((err) => console.error(err))

}



const emit = defineEmits(['update:modelValue', 'initList'])

const dialogVisible = computed({

  get() {

    return props.modelValue

  },

  set(value) {

    emit('update:modelValue', value)

  },

})



const props = defineProps({

  modelValue: {

    type: Boolean,

    default: false,

  },

  dialogTitle: {

    type: String,

    default: '',

  },

  isDetail: {

    type: Boolean,

    default: false,

  },

  dialogTableVal: {

    type: Object,

    default() {

      return {}

    },

  },

})



watch(

  () => props.dialogTableVal,

  () => {

    form.value = props.dialogTableVal

  },

  { deep: true, immediate: true },

)



const handleSubmit = () => {

  const params = {

    shiftName: form.value.shiftName,

    shiftCount: tableData.value.length,

    isActive: true,

    details: tableData.value,

  }



  formRef.value.validate(async (valid) => {

    if (!valid) return false



    if (props.dialogTitle === '新增班制') {

      await Add(params)

        .then((res) => {

          if (res.code === 200) {

            ElMessage.success('添加成功')

            emit('initList')

            dialogVisible.value = false

          } else {

            ElMessage.error('添加失败' + res.msg)

          }

        })

        .catch((err) => {

          ElMessage.error('添加失败')

          console.error(err)

        })

    } else {

      await Update({ ...params, id: form.value.id })

        .then((res) => {

          if (res.code === 200) {

            ElMessage.success('修改成功')

            emit('initList')

            dialogVisible.value = false

          } else {

            ElMessage.error('修改失败 ' + res.msg)

          }

        })

        .catch((err) => {

          ElMessage.error('修改失败')

          console.error(err)

        })

    }

  })

}



const OptionsListFun = async () => {

  await GetTypeLists('Shift_Fun')

    .then((res) => {

      if (res.code === 200) {

        options.value = res.data.map((item) => ({

          label: item.typeName,

          value: item.typeName,

        }))

      } else {

        console.error(res.msg)

      }

    })

    .catch((err) => console.error(err))

}



onMounted(() => {

  if (props.dialogTitle === '编辑班制' || props.dialogTitle === '班制详情') {

    DetailsListFun()

  }

  OptionsListFun()

})

</script>



<style lang="less">

/* 班制弹窗（teleport 到 body） */

.shift-add-dialog {

  border-radius: calc(8 * 100vw / var(--design-w));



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

  }



  .el-dialog__footer {

    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));

  }



  .shift-add-dialog__footer {

    display: flex;

    justify-content: flex-end;

    gap: calc(10 * 100vw / var(--design-w));



    .el-button {

      --shift-add-dialog-btn-h: calc(30 * 100vh / var(--design-h));

      --shift-add-dialog-btn-font: calc(13 * 100vw / var(--design-w));



      --el-button-size: max(26px, var(--shift-add-dialog-btn-h));

      min-height: max(26px, var(--shift-add-dialog-btn-h)) !important;

      height: max(26px, var(--shift-add-dialog-btn-h)) !important;

      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;

      font-size: var(--shift-add-dialog-btn-font);

      border-radius: var(--app-filter-bar-radius);

    }

  }

}

.shift-detail-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__item {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;
  }
}

</style>



<style scoped lang="less">

.shift-add-form {
  --shift-add-form-control-width: calc(200 * 100vw / var(--design-w));
  --shift-add-form-font-size: calc(13 * 100vw / var(--design-w));
  --shift-add-form-control-height: calc(30 * 100vh / var(--design-h));
  --shift-add-form-input-px: calc(8 * 100vw / var(--design-w));
  --shift-add-form-input-py: calc(4 * 100vh / var(--design-h));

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
    line-height: 1.4;
    padding-right: calc(8 * 100vw / var(--design-w));
    font-size: var(--shift-add-form-font-size);
    font-weight: 400;
    color: #333333;
  }

  :deep(.el-form-item__content) {
    display: flex;
    align-items: center;
    width: var(--shift-add-form-control-width);
    max-width: 100%;
    line-height: 1.4;
  }

  &__input {
    width: 100%;
  }

  :deep(.el-input__wrapper) {
    min-height: max(26px, var(--shift-add-form-control-height));
    padding: var(--shift-add-form-input-py) var(--shift-add-form-input-px);
    font-size: var(--shift-add-form-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    font-size: var(--shift-add-form-font-size);
  }

  &--detail {
    :deep(.el-form-item) {
      align-items: flex-start;
      margin-bottom: calc(10 * 100vh / var(--design-h));
    }

    :deep(.el-form-item__label) {
      height: auto;
      line-height: 1.5;
      font-weight: 500;
      color: #666666;
      padding-right: calc(8 * 100vw / var(--design-w));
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
    font-size: calc(14 * 100vw / var(--design-w));
    line-height: 1.5;
    color: #000000;
    word-break: break-all;
  }
}



.shift-detail {
  --shift-detail-table-font-size: calc(13 * 100vw / var(--design-w));

  margin-top: calc(16 * 100vh / var(--design-h));



  &__head {

    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: var(--app-control-btn-gap);

    margin-bottom: calc(10 * 100vh / var(--design-h));

  }



  &__title {

    position: relative;

    display: inline-block;

    padding-left: calc(12 * 100vw / var(--design-w));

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



  &__add-btn {

    --shift-detail-add-btn-size: max(

      var(--app-control-btn-min-height-px),

      var(--app-control-btn-height)

    );

    --shift-detail-add-btn-inset: calc(4 * 100vw / var(--design-w));



    flex-shrink: 0;

    box-sizing: border-box;

    width: var(--shift-detail-add-btn-size) !important;

    height: var(--shift-detail-add-btn-size) !important;

    min-width: var(--shift-detail-add-btn-size) !important;

    padding: var(--shift-detail-add-btn-inset) !important;

    border-radius: var(--app-filter-bar-radius);



    :deep(.el-icon) {

      margin: 0;

      font-size: var(--app-control-btn-icon-size);

    }

  }



  &__cell-text {
    display: inline-block;
    font-size: var(--shift-detail-table-font-size);
    line-height: 1.4;
    color: #333333;
    word-break: break-all;
  }

  &__table {
    --shift-detail-table-cell-py: calc(6 * 100vh / var(--design-h));
    --shift-detail-table-cell-px: calc(8 * 100vw / var(--design-w));
    --shift-detail-control-height: calc(28 * 100vh / var(--design-h));
    --shift-detail-control-px: calc(8 * 100vw / var(--design-w));
    --shift-detail-control-py: calc(4 * 100vh / var(--design-h));

    width: 100%;
    border-radius: calc(6 * 100vw / var(--design-w));
    overflow: hidden;

    :deep(.el-table) {
      background-color: transparent;
      --el-table-border-color: transparent;
      --el-table-header-bg-color: var(--app-list-table-header-bg);
      --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
      --el-table-tr-bg-color: var(--app-list-table-row-bg);
      --el-font-size-base: var(--shift-detail-table-font-size);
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
      font-size: var(--shift-detail-table-font-size);
      padding: var(--shift-detail-table-cell-py) var(--shift-detail-table-cell-px);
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

    :deep(.el-table .cell) {
      padding: var(--shift-detail-table-cell-py) var(--shift-detail-table-cell-px);
      line-height: 1.4;
    }

    :deep(.el-input),
    :deep(.el-select),
    :deep(.el-date-editor) {
      width: 100%;
      vertical-align: middle;
    }

    :deep(.el-input__wrapper),
    :deep(.el-select__wrapper) {
      min-height: max(24px, var(--shift-detail-control-height));
      padding: var(--shift-detail-control-py) var(--shift-detail-control-px);
      font-size: var(--shift-detail-table-font-size);
      border-radius: var(--app-filter-bar-radius);
      box-shadow: 0 0 0 1px var(--el-border-color) inset;
    }

    :deep(.el-input__inner),
    :deep(.el-select__placeholder),
    :deep(.el-select__selected-item) {
      font-size: var(--shift-detail-table-font-size);
      line-height: 1.4;
    }

    :deep(.el-date-editor) {
      height: max(24px, var(--shift-detail-control-height));
      font-size: var(--shift-detail-table-font-size);

      .el-input__wrapper {
        padding: var(--shift-detail-control-py) var(--shift-detail-control-px);
      }
    }

    &--detail :deep(.el-table__body .el-table__cell) {
      padding: calc(8 * 100vh / var(--design-h)) var(--shift-detail-table-cell-px);
    }
  }

  &__del-link {
    font-size: var(--shift-detail-table-font-size);
    line-height: 1.4;
    vertical-align: middle;
    --el-link-text-color: var(--el-color-danger);
    color: var(--el-color-danger) !important;

    &:hover,
    &:focus {
      color: color-mix(in srgb, var(--el-color-danger) 85%, #000) !important;
    }

    :deep(.el-link__inner) {
      color: inherit;
    }
  }

  &__table :deep(.el-table__body .el-table__cell .shift-detail__del-link) {
    color: var(--el-color-danger) !important;
  }
}

</style>

