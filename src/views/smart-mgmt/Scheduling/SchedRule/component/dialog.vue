<template>
  <el-drawer
    v-model="dialogVisible"
    :title="drawerTitle"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="sched-rule-drawer"
  >
    <div class="sched-rule-drawer__body">
      <div class="BaseInfo" :class="{ 'BaseInfo--detail': isDetail }">
        <div class="sched-rule-form__section-title">基本信息</div>
        <el-form
          v-if="isDetail"
          class="sched-rule-form sched-rule-form--detail"
          :model="form"
          :label-width="formDetailLabelWidth"
          label-position="left"
        >
          <el-form-item label="班组部门：">
            <span class="sched-rule-form__text">{{ departDisplay }}</span>
          </el-form-item>
          <el-form-item label="岗位：">
            <span class="sched-rule-form__text">{{ postDisplay }}</span>
          </el-form-item>
          <el-form-item label="班制选择：">
            <span class="sched-rule-form__text">{{ shiftDisplay }}</span>
          </el-form-item>
        </el-form>
        <el-form
          v-else
          ref="formRef"
          class="sched-rule-form"
          :model="form"
          :label-width="formLabelWidth"
          :rules="rules"
        >
          <el-form-item label="班组部门" prop="departId">
            <el-select
              v-model="form.departId"
              placeholder="请选择部门"
              popper-class="sched-rule-select-popper"
              @change="handleSelectChange"
            >
              <el-option v-for="item in deptOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="岗位" prop="postIds">
            <el-select
              v-model="form.postIds"
              placeholder="请选择岗位"
              popper-class="sched-rule-select-popper"
              :no-data-text="noData"
              @change="handleSelectChange"
              @visible-change="handleVisChange"
            >
              <el-option v-for="item in postOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="班制选择" prop="shiftId">
            <el-select
              v-model="form.shiftId"
              placeholder="请选择班制"
              popper-class="sched-rule-select-popper"
              @change="handleSelectChange"
            >
              <el-option v-for="item in shiftOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <div v-if="isShowContent" class="CycleSection">
        <div class="CycleSection__head">
          <div class="sched-rule-form__section-title CycleSection__section-title">周期明细</div>
          <el-button
            v-if="!isDetail"
            type="primary"
            class="CycleSection__add-btn"
            :icon="Plus"
            @click="addCycle"
          />
        </div>
        <div
          v-for="(cycle, cycleIndex) in cycleRules"
          :key="cycleIndex"
          class="sched-rule-cycle"
          :class="{ 'sched-rule-cycle--detail': isDetail }"
        >
          <div class="sched-rule-cycle__head">
            <div class="sched-rule-cycle__title">周期 {{ cycleIndex + 1 }}</div>
            <el-icon
              v-if="cycleRules.length > 1 && !isDetail"
              class="sched-rule-cycle__del-icon"
              @click="removeCycle(cycleIndex)"
            >
              <Delete />
            </el-icon>
          </div>
          <div class="sched-rule-cycle__body">
            <div class="sched-rule-cycle__duration">
              <span class="sched-rule-cycle__duration-label">周期内持续时长：</span>
              <template v-if="isDetail">
                <span class="sched-rule-form__text">{{ cycle.cycleDuration || '—' }} 天</span>
              </template>
              <template v-else>
                <el-input
                  v-model="cycle.cycleDuration"
                  class="sched-rule-cycle__duration-input"
                  placeholder="请输入天数"
                />
                <span class="sched-rule-cycle__duration-unit">天</span>
              </template>
            </div>
            <el-table
              :data="cycle.details"
              class="sched-rule-drawer__table sched-rule-cycle__table"
              size="small"
              :key="cycle.id"
            >
              <el-table-column prop="shiftDetailName" label="班次" align="center" header-align="center" min-width="140">
                <template #default="scope">
                  <span class="sched-rule-drawer__cell-text">{{ formatShiftCell(scope.row) }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="shiftFunction" label="班次职能" align="center" header-align="center" min-width="100">
                <template #default="scope">
                  <span class="sched-rule-drawer__cell-text">{{ scope.row.shiftFunction || '—' }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="teamId" label="上班班组" align="center" header-align="center" min-width="140">
                <template #default="scope">
                  <span v-if="isDetail" class="sched-rule-drawer__cell-text">
                    {{ teamLabel(scope.row.teamId) }}
                  </span>
                  <el-select
                    v-else
                    v-model="scope.row.teamId"
                    placeholder="请选择班组"
                    popper-class="sched-rule-select-popper"
                  >
                    <el-option
                      v-for="item in teamOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </div>
    </div>

    <template #footer v-if="!isDetail">
      <div class="sched-rule-drawer__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确认</el-button>
      </div>
    </template>
  </el-drawer>
</template>
<script setup>
import { Delete, Plus } from '@element-plus/icons-vue'
import { computed, watch, ref, defineProps, defineEmits, onMounted } from 'vue'
import { ElMessage, ElMessageBox ,ElDrawer} from 'element-plus'
import { GetDeptLists, GetPostsByDept, GetShiftLists, GetTeamLists } from '@/api/common'
import { GetShiftDetails } from '@/api/shift'
import { AddSchedRule, GetCycleRules, UpdateSchedRule } from '@/api/shcedrule'
import { isEmpty } from '@/utils/is'
import { cloneDeep } from 'lodash-es'

const drawerSize = 'calc(800 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(96 * 100vw / var(--design-w))'
const formDetailLabelWidth = 'calc(108 * 100vw / var(--design-w))'

const deptOptions = ref([])
const postOptions = ref([])
const shiftOptions = ref([])
const teamOptions = ref([])
const noData = ref('暂无数据')
let initialDetails = []
const cycleRules = ref([])

const formRef = ref(null)
const form = ref({ departId: null, postIds: null, shiftId: null })
const rules = ref({
  departId: [{ required: true, message: '请选择部门', trigger: 'change' }],
  postIds: [{ required: true, message: '请选择岗位', trigger: 'change' }],
  shiftId: [{ required: true, message: '请选择班制', trigger: 'change' }],
})

const tableData = ref([])
const isShowContent = computed(() => !!(form.value.departId && form.value.postIds && form.value.shiftId))

const optionLabel = (list, val) => {
  if (val == null || val === '') return ''
  const hit = (list || []).find((o) => Number(o.value) === Number(val) || o.value === val)
  return hit?.label ?? ''
}

const formatShiftCell = (row) => {
  if (!row?.shiftDetailName) return '—'
  const start = row.startTime ? String(row.startTime).slice(0, 5) : '--:--'
  const end = row.endTime ? String(row.endTime).slice(0, 5) : '--:--'
  return `${row.shiftDetailName}（${start} - ${end}）`
}

const teamLabel = (teamId) => optionLabel(teamOptions.value, teamId) || '—'

const departDisplay = computed(
  () => form.value.departName || optionLabel(deptOptions.value, form.value.departId) || '—',
)
const postDisplay = computed(
  () => form.value.postName || optionLabel(postOptions.value, form.value.postIds) || '—',
)
const shiftDisplay = computed(
  () => form.value.shiftName || optionLabel(shiftOptions.value, form.value.shiftId) || '—',
)

const handleVisChange = () => {
  noData.value = '无数据'
  if (!form.value.departId) {
    noData.value = '请先选择部门'
  }
}

const handleSelectChange = async () => {
  cycleRules.value = []
  tableData.value = []

  if (form.value.departId) {
    PostListFun(form.value.departId)
  }

  if (form.value.departId && form.value.postIds && form.value.shiftId) {
    try {
      const res = await GetShiftDetails(form.value.shiftId)
      if (res.code === 200) {
        tableData.value = res.data
        initialDetails = cloneDeep(res.data).map((item) => ({
          ...item,
          teamId: null,
          sort: 0,
        }))
        addCycle()
        TeamListFun(form.value.departId)
      }
    } catch (err) {
      console.error(err)
    }
  }
}

let watchBool = false
watch(
  () => form.value.departId,
  (newVal, oldVal) => {
    if (props.dialogTitle === '新增排班规则' || watchBool) {
      if (newVal !== oldVal) {
        form.value.postIds = null
        cycleRules.value.forEach((cycle) => {
          cycle.details.forEach((d) => {
            d.teamId = null
          })
        })
      }
    }
  },
)

const emit = defineEmits(['update:modelValue', 'initList'])
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  dialogTitle: { type: String, default: '' },
  isDetail: { type: Boolean, default: false },
  dialogTableVal: {
    type: Object,
    default() {
      return {}
    },
  },
})

const dialogVisible = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const drawerTitle = computed(() => props.dialogTitle || (props.isDetail ? '排班详情' : '排班规则'))

watch(
  () => props.dialogTableVal,
  () => {
    form.value = props.dialogTableVal
  },
  { deep: true, immediate: true },
)

const createCycleItem = () => ({
  cycleDuration: '',
  details: cloneDeep(initialDetails),
})

const addCycle = () => {
  cycleRules.value.push(createCycleItem())
}

/** 至少保留一条周期 */
const ensureOneCycle = () => {
  if (!cycleRules.value.length) {
    cycleRules.value = [createCycleItem()]
  }
}

const removeCycle = (index) => {
  if (cycleRules.value.length <= 1) {
    ElMessage.warning('至少保留一个周期')
    return
  }
  ElMessageBox.confirm(`确定要删除「周期 ${index + 1}」吗？`, '是否继续？', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      cycleRules.value.splice(index, 1)
      ensureOneCycle()
    })
    .catch(() => {
      ElMessage({ type: 'info', message: '已取消删除' })
    })
}

const handleSubmit = async () => {
  for (let i = 0; i < cycleRules.value.length; i++) {
    const item = cycleRules.value[i]
    if (isEmpty(item.cycleDuration?.toString())) {
      ElMessage.warning('请填写周期内持续时长')
      return false
    }
    for (let j = 0; j < item.details.length; j++) {
      if (item.details[j].teamId === null) {
        ElMessage.warning('请选择班组')
        return false
      }
    }
  }

  for (let n = 0; n < cycleRules.value.length; n++) {
    let m = 1
    cycleRules.value[n].details.forEach((detail) => {
      detail.sort = m++
    })
  }

  const param = {
    id: form.value.id,
    departId: form.value.departId,
    shiftId: form.value.shiftId,
    postIds: form.value.postIds,
    cycleRules: cycleRules.value,
  }

  if (props.dialogTitle === '新增排班规则') {
    await AddSchedRule(param)
      .then((res) => {
        if (res.code === 200) {
          ElMessage.success('添加成功')
          emit('initList')
          dialogVisible.value = false
        } else {
          ElMessage.error('添加失败 ' + res.msg)
        }
      })
      .catch((err) => {
        ElMessage.error('添加失败')
        console.error(err)
      })
  } else {
    await UpdateSchedRule(param)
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
}

const PostListFun = async (deptId) => {
  await GetPostsByDept(deptId)
    .then((res) => {
      if (res.code === 200) {
        postOptions.value = res.data.map((item) => ({
          label: item.label,
          value: Number(item.value),
        }))
      } else {
        console.error(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

const DeptListFun = async () => {
  await GetDeptLists()
    .then((res) => {
      if (res.code === 200) {
        deptOptions.value = res.data.map((item) => ({
          label: item.departName,
          value: item.id,
        }))
      } else {
        console.error(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

const ShiftListFun = async () => {
  await GetShiftLists()
    .then((res) => {
      if (res.code === 200) {
        shiftOptions.value = res.data.map((item) => ({
          label: item.label,
          value: Number(item.value),
        }))
      } else {
        console.error(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

const TeamListFun = async (deptId) => {
  await GetTeamLists(deptId)
    .then((res) => {
      if (res.code === 200) {
        teamOptions.value = res.data.map((item) => ({
          label: item.label,
          value: Number(item.value),
        }))
      } else {
        console.error(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

const CycleRulesList = async (id) => {
  await GetCycleRules(id)
    .then((res) => {
      if (res.code === 200) {
        cycleRules.value = res.data
      } else {
        console.error(res.msg)
      }
    })
    .catch((err) => console.error(err))
}

onMounted(async () => {
  DeptListFun()
  ShiftListFun()
  if (props.dialogTitle === '编辑排班规则' || props.dialogTitle === '排班详情') {
    PostListFun(form.value.departId)
    TeamListFun(form.value.departId)
    await GetShiftDetails(form.value.shiftId)
      .then((res) => {
        if (res.code === 200) {
          initialDetails = cloneDeep(res.data).map((item) => ({
            ...item,
            teamId: null,
            sort: 0,
          }))
        } else {
          console.error(res.msg)
        }
      })
      .catch((err) => console.error(err))
    watchBool = true
    CycleRulesList(form.value.id)
  }
})
</script>

<style lang="less">
.sched-rule-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.sched-rule-drawer.el-drawer {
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
  }

  .el-drawer__footer {
    padding: calc(14 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    border-top: 1px solid rgba(219, 237, 247, 0.9);
  }

  .sched-rule-drawer__footer .el-button {
    --sched-rule-drawer-footer-btn-h: calc(38 * 100vh / var(--design-h));
    --sched-rule-drawer-footer-btn-font: calc(14 * 100vw / var(--design-w));
    --el-button-size: max(32px, var(--sched-rule-drawer-footer-btn-h));
    min-height: max(32px, var(--sched-rule-drawer-footer-btn-h)) !important;
    height: auto !important;
    padding: calc(8 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w)) !important;
    font-size: var(--sched-rule-drawer-footer-btn-font);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.sched-rule-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(6 * 100vh / var(--design-h)) 0 calc(8 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(32px, calc(36 * 100vh / var(--design-h)));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
      background-color: #eef4ff;
    }

    &.is-disabled {
      color: #c0c4cc;
      cursor: not-allowed;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }

  .el-select-dropdown__empty {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(32px, calc(36 * 100vh / var(--design-h)));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #909399;
  }
}
</style>

<style scoped lang="less">
.sched-rule-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.sched-rule-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));
}

.sched-rule-drawer-table() {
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
    font-size: var(--sched-rule-drawer-table-font-size);
    padding: var(--sched-rule-drawer-table-cell-py) var(--sched-rule-drawer-table-cell-px);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--sched-rule-drawer-table-font-size);
    padding: var(--sched-rule-drawer-table-cell-py) var(--sched-rule-drawer-table-cell-px);
    background-color: var(--app-list-table-row-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }
}

.sched-rule-drawer__table {
  --sched-rule-drawer-table-font-size: calc(13 * 100vw / var(--design-w));
  --sched-rule-drawer-table-cell-py: calc(6 * 100vh / var(--design-h));
  --sched-rule-drawer-table-cell-px: calc(8 * 100vw / var(--design-w));
  --sched-rule-table-control-height: calc(28 * 100vh / var(--design-h));
  --sched-rule-table-control-px: calc(8 * 100vw / var(--design-w));
  --sched-rule-table-control-py: calc(4 * 100vh / var(--design-h));

  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  .sched-rule-drawer-table();

  :deep(.el-table .cell) {
    line-height: 1.5;
    padding: var(--sched-rule-drawer-table-cell-py) var(--sched-rule-drawer-table-cell-px);
  }

  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-select__wrapper) {
    min-height: max(24px, var(--sched-rule-table-control-height));
    padding: var(--sched-rule-table-control-py) var(--sched-rule-table-control-px);
    font-size: var(--sched-rule-drawer-table-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--sched-rule-drawer-table-font-size);
    line-height: 1.5;
  }
}

.sched-rule-drawer__cell-text {
  display: inline-block;
  width: 100%;
  font-size: var(--sched-rule-drawer-table-font-size);
  line-height: 1.5;
  color: #333333;
  word-break: break-all;
  text-align: center;
}

.sched-rule-form {
  --sched-rule-form-control-width: calc(280 * 100vw / var(--design-w));
  --sched-rule-form-font-size: calc(13 * 100vw / var(--design-w));
  --sched-rule-form-control-height: calc(32 * 100vh / var(--design-h));
  --sched-rule-form-control-min-h: 28px;
  --sched-rule-form-input-px: calc(10 * 100vw / var(--design-w));
  --sched-rule-form-input-py: calc(6 * 100vh / var(--design-h));

  max-width: calc(480 * 100vw / var(--design-w));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--sched-rule-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--sched-rule-form-control-width);
    max-width: 100%;
  }

  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-select__wrapper) {
    min-height: max(var(--sched-rule-form-control-min-h), var(--sched-rule-form-control-height));
    padding: var(--sched-rule-form-input-py) var(--sched-rule-form-input-px);
    font-size: var(--sched-rule-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--sched-rule-form-font-size);
    line-height: 1.4;
  }

  &--detail {
    max-width: 100%;

    :deep(.el-form-item) {
      align-items: flex-start;
      margin-bottom: calc(10 * 100vh / var(--design-h));
    }

    :deep(.el-form-item__label) {
      height: auto;
      line-height: 1.5;
      font-weight: 500;
      color: #666666;
    }

    :deep(.el-form-item__content) {
      width: auto;
      flex: 1;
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

.sched-rule-form__section-title {
  position: relative;
  display: inline-block;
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

.CycleSection {
  margin-top: calc(20 * 100vh / var(--design-h));

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--app-control-btn-gap);
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__section-title {
    margin-bottom: 0;
  }

  &__add-btn {
    --sched-rule-cycle-add-size: max(
      var(--app-control-btn-min-height-px),
      var(--app-control-btn-height)
    );
    --sched-rule-cycle-add-inset: calc(4 * 100vw / var(--design-w));

    flex-shrink: 0;
    width: var(--sched-rule-cycle-add-size) !important;
    height: var(--sched-rule-cycle-add-size) !important;
    min-width: var(--sched-rule-cycle-add-size) !important;
    padding: var(--sched-rule-cycle-add-inset) !important;
    border-radius: var(--app-filter-bar-radius);

    :deep(.el-icon) {
      margin: 0;
      font-size: var(--app-control-btn-icon-size);
    }
  }
}

.sched-rule-cycle {
  margin-bottom: calc(16 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.72);
  border-radius: calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__title {
    font-size: calc(14 * 100vw / var(--design-w));
    font-weight: 600;
    line-height: 1.4;
    color: #333333;
  }

  &__del-icon {
    font-size: calc(18 * 100vw / var(--design-w));
    color: var(--el-color-danger);
    cursor: pointer;

    &:hover {
      color: color-mix(in srgb, var(--el-color-danger) 85%, #000);
    }
  }

  &__body {
    padding-top: calc(4 * 100vh / var(--design-h));
  }

  &__duration {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: calc(8 * 100vw / var(--design-w));
    margin-bottom: calc(12 * 100vh / var(--design-h));
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    color: #333333;
    background: rgba(255, 255, 255, 0.5);
    border-radius: calc(6 * 100vw / var(--design-w));
    box-sizing: border-box;
  }

  &__duration-label {
    flex-shrink: 0;
    font-weight: 400;
    color: #666666;
    white-space: nowrap;
  }

  &__duration-input {
    width: calc(100 * 100vw / var(--design-w));
    max-width: 100%;

    :deep(.el-input__wrapper) {
      min-height: max(26px, calc(28 * 100vh / var(--design-h)));
      padding: calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
      font-size: calc(13 * 100vw / var(--design-w));
      border-radius: var(--app-filter-bar-radius);
      box-shadow: 0 0 0 1px var(--el-border-color) inset;
    }

    :deep(.el-input__inner) {
      font-size: calc(13 * 100vw / var(--design-w));
      line-height: 1.5;
      text-align: center;
    }
  }

  &__duration-unit {
    flex-shrink: 0;
    color: #666666;
    white-space: nowrap;
  }

  &__table {
    margin-top: 0;
  }

  &--detail {
    .sched-rule-cycle__duration {
      background: transparent;
      padding: calc(8 * 100vh / var(--design-h)) 0;
      margin-bottom: calc(8 * 100vh / var(--design-h));
    }

    .sched-rule-drawer__table :deep(.el-table__body .el-table__cell) {
      padding: calc(8 * 100vh / var(--design-h)) var(--sched-rule-drawer-table-cell-px);
    }
  }
}
</style>
