<template>
  <div>
    <Dialog v-model="dialogVisible" title="新增班组" class="team-add-dialog" :width="dialogWidth">
      <el-form ref="formRef" class="team-add-form" :model="form" :label-width="formLabelWidth" :rules="rules">
        <el-form-item label="所属部门" prop="departId">
          <el-select
            v-model="form.departId"
            class="team-add-form__select"
            popper-class="team-add-form-select-popper"
            @change="handleDeptSelectChange"
          >
            <el-option v-for="item in deptOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="班组名称" prop="teamName">
          <el-input v-model="form.teamName" />
        </el-form-item>
        <el-form-item label="班组长" prop="teamLeader">
          <el-select
            v-model="form.teamLeader"
            class="team-add-form__select"
            popper-class="team-add-form-select-popper"
            :no-data-text="noData"
            @visible-change="handleUserSelectChange"
          >
            <el-option v-for="item in userOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="team-add-dialog__footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit()">确认</el-button>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { computed, defineEmits, ref, defineProps, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { GetDeptLists, GetUserLists } from '@/api/common'
import { Add } from '@/api/group'

const dialogWidth = 'calc(500 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(80 * 100vw / var(--design-w))'

//#region 表单
const formRef = ref(null)
const form = ref({
  departId: '',
  teamName: '',
  teamLeader: '',
  isActive: true,
  details: [{ userId: 0 }]
})
const rules = ref({
  departId: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  teamName: [{ required: true, message: '请输入班组名称', trigger: 'blur' }],
  teamLeader: [{ required: true, message: '请选择班组长名称', trigger: 'change' }]
})
//#endregion

const deptOptions = ref([])
const userOptions = ref([])

const emit = defineEmits(['update:modelValue', 'initGroupList'])
const dialogVisible = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  }
})

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (valid) {
      await Add(form.value)
        .then((res) => {
          if (res.code === 200) {
            ElMessage.success('添加成功')
          } else {
            ElMessage.error('添加失败' + res.msg)
          }
        })
        .catch(() => ElMessage.error('添加失败'))
      emit('initGroupList')
      dialogVisible.value = false
    } else {
      console.log('error submit!!')
      return false
    }
  })
}

const handleDeptSelectChange = (val) => {
  userOptions.value = []
  form.value.teamLeader = ''
  UserListFun(val)
}

const noData = ref('')

const handleUserSelectChange = () => {
  if (form.value.departId != '') {
    noData.value = '暂无数据'
  } else {
    noData.value = '请先选择部门'
  }
}

const DeptListFun = async () => {
  await GetDeptLists()
    .then((res) => {
      if (res.code === 200) {
        deptOptions.value = res.data.map((item) => ({
          label: item.departName,
          value: item.id
        }))
      } else {
        console.error(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

const UserListFun = async (deptId) => {
  await GetUserLists(deptId)
    .then((res) => {
      if (res.code === 200) {
        userOptions.value = res.data
      } else {
        console.log(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

onMounted(() => {
  DeptListFun()
})
</script>

<style lang="less">
/* 新增班组弹窗（teleport 到 body） */
.team-add-dialog {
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

  .team-add-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --team-add-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --team-add-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--team-add-dialog-btn-h));
      min-height: max(26px, var(--team-add-dialog-btn-h)) !important;
      height: max(26px, var(--team-add-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--team-add-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

.team-add-form-select-popper {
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
}
</style>

<style scoped lang="less">
.team-add-form {
  --team-add-form-control-width: calc(280 * 100vw / var(--design-w));
  --team-add-form-font-size: calc(13 * 100vw / var(--design-w));
  --team-add-form-control-height: calc(32 * 100vh / var(--design-h));
  --team-add-form-control-min-h: 28px;
  --team-add-form-input-px: calc(10 * 100vw / var(--design-w));
  --team-add-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--team-add-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--team-add-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--team-add-form-control-min-h), var(--team-add-form-control-height));
    padding: var(--team-add-form-input-py) var(--team-add-form-input-px);
    font-size: var(--team-add-form-font-size);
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
    font-size: var(--team-add-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }
}
</style>
