<template>
  <div class="">
    <el-drawer
      v-model="dialogVisible"
      :title="drawerTitle"
      direction="rtl"
      :size="drawerSize"
      destroy-on-close
      class="team-edit-drawer"
    >
      <div class="team-edit-drawer__body">
        <div class="BaseInfo" :class="{ 'BaseInfo--detail': isDetail }">
          <div class="team-edit-form__section-title">班组基本信息</div>
          <el-form
            v-if="isDetail"
            class="team-edit-form team-edit-form--detail"
            :model="form"
            :label-width="formDetailLabelWidth"
            label-position="left"
          >
            <el-form-item label="所属部门：">
              <span class="team-edit-form__text">{{ form.departName || '—' }}</span>
            </el-form-item>
            <el-form-item label="班组名称：">
              <span class="team-edit-form__text">{{ form.teamName || '—' }}</span>
            </el-form-item>
            <el-form-item label="班组长：">
              <span class="team-edit-form__text">{{ teamLeaderDisplay }}</span>
            </el-form-item>
          </el-form>
          <el-form
            v-else
            ref="formRef"
            class="team-edit-form"
            :model="form"
            :label-width="formLabelWidth"
            :rules="rules"
          >
            <el-form-item label="所属部门">
              <el-input v-model="form.departName" disabled />
            </el-form-item>
            <el-form-item label="班组名称" prop="teamName">
              <el-input v-model="form.teamName" />
            </el-form-item>
            <el-form-item label="班组长" prop="teamLeader">
              <el-select
                v-model="form.teamLeader"
                class="team-edit-form__select"
                placeholder="请选择班组长"
                clearable
                filterable
                popper-class="team-edit-form-select-popper"
              >
                <el-option
                  v-for="item in options"
                  :key="Number(item.value)"
                  :label="item.label"
                  :value="Number(item.value)"
                  :disabled="userIdArray.includes(Number(item.value))"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </div>
        <div class="PeopleInfo">
          <div class="PeopleInfo__head">
            <div class="team-edit-form__section-title PeopleInfo__section-title">班组人员详情</div>
            <el-button
              v-if="!isDetail"
              type="primary"
              class="PeopleInfo__add-btn"
              :icon="Plus"
              @click="handleAPDialog"
            />
          </div>
          <el-table :data="paginatedData" class="team-edit-drawer__table" size="small">
            <el-table-column prop="userName" label="姓名" align="center" header-align="center" />
            <el-table-column prop="postName" label="岗位" align="center" header-align="center" />
            <el-table-column prop="phone" label="联系方式" align="center" header-align="center" />
            <el-table-column
              v-if="!isDetail"
              label="操作"
              align="center"
              header-align="center"
              :width="drawerTableOpWidth"
            >
              <template #default="scope">
                <el-link
                  type="danger"
                  class="team-edit-drawer__del-link"
                  @click="handleDelDetails(scope.row)"
                >
                  删除
                </el-link>
              </template>
            </el-table-column>
          </el-table>
          <div class="team-edit-drawer__pagination">
            <el-pagination
              @size-change="handleSizeChange"
              @current-change="handleCurrentChange"
              :current-page="pageIndex"
              :page-sizes="pageList"
              :page-size="pageSize"
              layout="total, sizes, prev, pager, next"
              :total="Totle"
            />
          </div>
        </div>
      </div>

      <template #footer v-if="!isDetail">
        <div class="team-edit-drawer__footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确认</el-button>
        </div>
      </template>
    </el-drawer>   
    <Dialog
      v-model="dialogVisibleAP"
      title="添加人员"
      class="team-ap-dialog"
      :width="apDialogWidth"
      destroy-on-close
      @opened="loadApUserOptions"
    >
      <div class="team-ap-dialog__tip">点击行即可选择要加入班组的人员</div>
      <el-table
        ref="apTableRef"
        border
        v-loading="apOptionsLoading"
        :data="apOptionsVisible"
        class="team-ap-dialog__table"
        size="small"
        :max-height="apTableMaxHeight"
        row-key="value"
        empty-text="暂无可添加人员"
        @row-click="onApRowClick"
        @selection-change="onApSelectionChange"
      >
        <el-table-column type="selection" width="48" align="center" />
        <el-table-column
          prop="label"
          label="姓名"
          align="center"
          header-align="center"
          show-overflow-tooltip
        />
      </el-table>
      <template #footer>
        <div class="team-ap-dialog__footer">
          <el-button @click="dialogVisibleAP = false">取消</el-button>
          <el-button type="primary" @click="handleApSubmit">确认</el-button>
        </div>
      </template>
    </Dialog>
  </div>
</template>
<script setup>
import { Dialog } from '@/components/Dialog'
import { GetTeamDetails, Update } from '@/api/group'
import { GetUserByID, GetUserLists } from '@/api/common'
import { onMounted, computed, watch, ref, nextTick } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage, ElPagination, ElLink, ElDrawer } from 'element-plus';

//#region 表单
const formRef = ref(null);
const form = ref({
  departName: '',
  teamName: '',
  userName: ''
});

const rules = ref({
  teamName: [
    {
      required: true,
      message: '请输入班组名称',
      trigger: 'blur',
    },
  ],
  teamLeader: [
    {
      required: true,
      message: '请选择班组长',
      trigger: 'change',
    },
  ]
});

const options = ref([])
const LeaderListFun = async () => {
  await GetUserLists(form.value.departId).then(res => {
    if (res.code === 200) {
      options.value = res.data
      // console.log('options', options.value);
    } else {
      console.err(res.msg)
    }
  }).catch(err => console.error(err))
}

//提交更改
const handleSubmit = async () => {
  const params = {
    ...form.value,
    details: [...tableData.value]
  }
  // console.log('结构', [...tableData.value]);
  await Update(params).then(res => {
    if (res.code === 200) {
      ElMessage.success('修改成功')
    } else {
      ElMessage.error('修改失败')
      console.error(res.msg);
    }
  }).catch(err => {
    ElMessage.error('修改失败')
    console.error(err);
  })
  dialogVisible.value = false
}
//#endregion

//#region 分页
const Totle = ref(0)
const pageIndex = ref(1)
const pageSize = ref(10);
const pageList = ref([10, 20, 50, 100])

const handleSizeChange = (val) => {
  pageSize.value = val;
  pageIndex.value = 1;
}

const handleCurrentChange = (val) => {
  pageIndex.value = val;
}
//#endregion

//#region 表格
const tableData = ref([])
// 计算属性，根据当前页码和每页数量返回对应的数据
const paginatedData = computed(() => {
  const start = (pageIndex.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return tableData.value.slice(start, end);
});

const DetailListFun = async () => {
  await GetTeamDetails(form.value.id).then(res => {
    // console.log('res', res);
    if (res.code === 200) {
      tableData.value = res.data.map(item => ({
        userId: item.userId,
        userName: item.userName,
        postName: item.postName,
        phone: item.phone
      }))
      Totle.value = tableData.value.length
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const UserListFun = async (data) => {
  await GetUserByID(data).then(res => {
    // console.log(res);
    if (res.code === 200) {
      // 使用 map 提取需要的字段，并使用展开运算符追加到 tableData

      tableData.value = [
        ...tableData.value,
        ...res.data.map((item) => ({
          userId: item.id,
          userName: item.userName,
          postName: item.postName,
          phone: item.phone
        })),
      ];
      // console.log('tableData.value', tableData.value)
      Totle.value = tableData.value.length
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

const handleDelDetails = (row) => {
  // console.log('row', row)
  const index = tableData.value.findIndex(item => item.userId === row.userId);
  if (index !== -1) {
    tableData.value.splice(index, 1);
  }
}

//#endregion

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  isDetail: {
    type: Boolean,
    default: false,
  },
  dialogTableVal: {
    type: Object,
    // default: {} 此处会报错 因为vue规定，对象或数组默认值必须从一个工厂函数获取
    default: function () {
      return {};
    },
  }
});

watch(
  () => props.dialogTableVal,
  () => {
    form.value = props.dialogTableVal;
    // console.log('form', form.value);

    // console.log('table', tableData.value)
  },
  { deep: true, immediate: true },
);

const emit = defineEmits(['update:modelValue']);
const dialogVisible = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emit('update:modelValue', value);
  },
});

const drawerTitle = computed(() => (props.isDetail ? '班组详情' : '编辑班组'))
const drawerSize = 'calc(720 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(80 * 100vw / var(--design-w))'
const formDetailLabelWidth = 'calc(96 * 100vw / var(--design-w))'
const drawerTableOpWidth = 'calc(72 * 100vw / var(--design-w))'
const apDialogWidth = 'calc(480 * 100vw / var(--design-w))'
const apTableMaxHeight = 'calc(360 * 100vh / var(--design-h))'

const teamLeaderDisplay = computed(() => {
  if (form.value.userName) return form.value.userName
  const hit = options.value.find((o) => Number(o.value) === Number(form.value.teamLeader))
  return hit?.label || '—'
})

//#region 添加人员 dialog（原 apdialog.vue）

const userIdArray = computed(() => tableData.value.map((item) => item.userId))

const userIdArray2 = computed(() => [
  ...userIdArray.value,
  Number(form.value.teamLeader),
])

const departId = ref(0)
const dialogVisibleAP = ref(false)
const apTableRef = ref()
const apSelVal = ref([])
const apOptions = ref([])
const apOptionsLoading = ref(false)

/** 已在班组或已是班组长的人员不展示 */
const apExcludeIdSet = computed(
  () => new Set(userIdArray2.value.map((id) => Number(id)).filter((id) => !Number.isNaN(id)))
)

const apOptionsVisible = computed(() =>
  (apOptions.value || []).filter((item) => !apExcludeIdSet.value.has(Number(item.value)))
)

const onApRowClick = (row, _column, event) => {
  if (event?.target?.closest?.('.el-checkbox')) return
  apTableRef.value?.toggleRowSelection(row)
}

const onApSelectionChange = (rows) => {
  apSelVal.value = (rows || []).map((r) => Number(r.value))
}

const loadApUserOptions = async () => {
  if (!departId.value) return
  apOptionsLoading.value = true
  try {
    const res = await GetUserLists(departId.value)
    if (res.code === 200) {
      apOptions.value = res.data || []
    } else {
      apOptions.value = []
      console.error(res.msg)
    }
  } catch (err) {
    apOptions.value = []
    console.error(err)
  } finally {
    apOptionsLoading.value = false
    await nextTick()
    apTableRef.value?.clearSelection()
  }
}

const handleAPDialog = () => {
  departId.value = form.value.departId
  apSelVal.value = []
  dialogVisibleAP.value = true
}

const handleApSubmit = () => {
  if (!apSelVal.value?.length) {
    ElMessage.warning('请至少选择一名人员')
    return
  }
  UserListFun(apSelVal.value)
  dialogVisibleAP.value = false
}

//#endregion
onMounted(() => {
  DetailListFun()
  LeaderListFun()
})
</script>
<style lang="less">
/* 抽屉 teleport 到 body，class 在面板根节点，需非 scoped */
.team-edit-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.team-edit-drawer.el-drawer {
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

  .team-edit-drawer__footer .el-button {
    --team-edit-drawer-footer-btn-h: calc(38 * 100vh / var(--design-h));
    --team-edit-drawer-footer-btn-font: calc(14 * 100vw / var(--design-w));

    --el-button-size: max(32px, var(--team-edit-drawer-footer-btn-h));
    min-height: max(32px, var(--team-edit-drawer-footer-btn-h)) !important;
    height: auto !important;
    padding: calc(8 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w)) !important;
    font-size: var(--team-edit-drawer-footer-btn-font);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

/* 添加人员弹窗（teleport 到 body） */
.team-ap-dialog {
  border-radius: calc(8 * 100vw / var(--design-w));

  .el-dialog__header {
    padding-bottom: calc(8 * 100vh / var(--design-h));
  }

  .el-dialog__body {
    padding-top: calc(8 * 100vh / var(--design-h));
  }

  .el-dialog__footer {
    padding-top: calc(8 * 100vh / var(--design-h));
  }

  .team-ap-dialog__table {
    --team-ap-dialog-table-font-size: calc(13 * 100vw / var(--design-w));
    --team-ap-dialog-table-cell-py: calc(8 * 100vh / var(--design-h));
    --team-ap-dialog-table-cell-px: calc(8 * 100vw / var(--design-w));
    --team-ap-dialog-table-text-color: var(--app-list-table-text-color, #333333);
    --el-font-size-base: var(--team-ap-dialog-table-font-size);
    --el-table-text-color: var(--team-ap-dialog-table-text-color);
    --el-table-header-text-color: var(--team-ap-dialog-table-text-color);

    color: var(--team-ap-dialog-table-text-color);
    font-size: var(--team-ap-dialog-table-font-size);

    .el-table__header-wrapper .el-table__cell,
    .el-table__body .el-table__cell {
      color: var(--team-ap-dialog-table-text-color) !important;
      font-size: var(--team-ap-dialog-table-font-size);
    }

    .el-table__header-wrapper .el-table__cell .cell,
    .el-table__body .el-table__cell .cell {
      color: var(--team-ap-dialog-table-text-color);
      font-size: var(--team-ap-dialog-table-font-size);
      line-height: 1.4;
      padding: var(--team-ap-dialog-table-cell-py) var(--team-ap-dialog-table-cell-px);
    }

    .el-table__empty-text {
      color: var(--team-ap-dialog-table-text-color);
      font-size: var(--team-ap-dialog-table-font-size);
    }
  }

  .team-ap-dialog__table .el-table__body tr.el-table__row {
    cursor: pointer;
  }

  .team-ap-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --team-ap-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --team-ap-dialog-btn-font: calc(13 * 100vw / var(--design-w));

      --el-button-size: max(26px, var(--team-ap-dialog-btn-h));
      min-height: max(26px, var(--team-ap-dialog-btn-h)) !important;
      height: max(26px, var(--team-ap-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--team-ap-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

/* 班组长下拉挂载到 body，需非 scoped */
.team-edit-form-select-popper {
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
.team-edit-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.team-edit-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));

  :deep(.el-button) {
    --team-edit-drawer-footer-btn-h: calc(38 * 100vh / var(--design-h));
    --team-edit-drawer-footer-btn-font: calc(14 * 100vw / var(--design-w));

    --el-button-size: max(32px, var(--team-edit-drawer-footer-btn-h));
    min-height: max(32px, var(--team-edit-drawer-footer-btn-h)) !important;
    height: auto !important;
    padding: calc(8 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w)) !important;
    font-size: var(--team-edit-drawer-footer-btn-font);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.team-edit-drawer-table() {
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
    font-size: var(--team-edit-drawer-table-font-size);
    padding: var(--team-edit-drawer-table-cell-py) var(--team-edit-drawer-table-cell-px);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--team-edit-drawer-table-font-size);
    padding: var(--team-edit-drawer-table-cell-py) var(--team-edit-drawer-table-cell-px);
    background-color: var(--app-list-table-row-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg) !important;
  }
}

.team-edit-drawer__table {
  --team-edit-drawer-table-font-size: calc(13 * 100vw / var(--design-w));
  --team-edit-drawer-table-cell-py: calc(8 * 100vh / var(--design-h));
  --team-edit-drawer-table-cell-px: calc(8 * 100vw / var(--design-w));

  width: 100%;
  margin-top: calc(8 * 100vh / var(--design-h));
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  .team-edit-drawer-table();
}

.team-edit-drawer__del-link {
  font-size: var(--team-edit-drawer-table-font-size);
  line-height: 1.4;
  vertical-align: middle;
}

.team-edit-drawer__pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: calc(10 * 100vh / var(--design-h));

  :deep(.el-pagination) {
    font-size: var(--team-edit-drawer-table-font-size);
  }

  :deep(.el-pagination__total),
  :deep(.el-pagination__jump),
  :deep(.el-select__wrapper),
  :deep(.el-select__selected-item),
  :deep(.el-pager li) {
    font-size: var(--team-edit-drawer-table-font-size);
  }

  :deep(.el-pagination button) {
    min-width: calc(28 * 100vw / var(--design-w));
    height: calc(28 * 100vh / var(--design-h));
  }
}

.team-edit-form {
  --team-edit-form-control-width: calc(280 * 100vw / var(--design-w));
  --team-edit-form-font-size: calc(13 * 100vw / var(--design-w));
  --team-edit-form-control-height: calc(32 * 100vh / var(--design-h));
  --team-edit-form-control-min-h: 28px;
  --team-edit-form-input-px: calc(10 * 100vw / var(--design-w));
  --team-edit-form-input-py: calc(6 * 100vh / var(--design-h));

  max-width: calc(400 * 100vw / var(--design-w));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--team-edit-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--team-edit-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--team-edit-form-control-min-h), var(--team-edit-form-control-height));
    padding: var(--team-edit-form-input-py) var(--team-edit-form-input-px);
    font-size: var(--team-edit-form-font-size);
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
    font-size: var(--team-edit-form-font-size);
    line-height: 1.4;
    color: #333333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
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
      font-size: var(--team-edit-form-font-size);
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

.team-edit-form__section-title {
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

.BaseInfo--detail {
  margin-bottom: calc(4 * 100vh / var(--design-h));
}

.PeopleInfo {
  margin-top: calc(20 * 100vh / var(--design-h));
}

.PeopleInfo__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-control-btn-gap);
  margin-bottom: calc(10 * 100vh / var(--design-h));
}

.PeopleInfo__section-title {
  margin-bottom: 0;
}

.team-ap-dialog__tip {
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: calc(12 * 100vw / var(--design-w));
  line-height: 1.4;
  color: #666666;
}

.team-ap-dialog__table {
  --team-ap-dialog-table-font-size: calc(13 * 100vw / var(--design-w));
  --team-ap-dialog-table-cell-py: calc(8 * 100vh / var(--design-h));
  --team-ap-dialog-table-cell-px: calc(8 * 100vw / var(--design-w));
  --team-ap-dialog-table-text-color: var(--app-list-table-text-color, #333333);

  width: 100%;
  max-width: 100%;
  overflow: hidden;
  color: var(--team-ap-dialog-table-text-color);
  font-size: var(--team-ap-dialog-table-font-size);

  :deep(.el-table) {
    --el-font-size-base: var(--team-ap-dialog-table-font-size);
    --el-table-text-color: var(--team-ap-dialog-table-text-color);
    --el-table-header-text-color: var(--team-ap-dialog-table-text-color);
    color: var(--team-ap-dialog-table-text-color);
    font-size: var(--team-ap-dialog-table-font-size);
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell) {
    color: var(--team-ap-dialog-table-text-color) !important;
    font-size: var(--team-ap-dialog-table-font-size);
  }

  :deep(.el-table__header-wrapper .el-table__cell .cell),
  :deep(.el-table__body .el-table__cell .cell) {
    color: var(--team-ap-dialog-table-text-color);
    font-size: var(--team-ap-dialog-table-font-size);
    line-height: 1.4;
    padding: var(--team-ap-dialog-table-cell-py) var(--team-ap-dialog-table-cell-px);
  }

  :deep(.el-table__empty-text) {
    color: var(--team-ap-dialog-table-text-color);
    font-size: var(--team-ap-dialog-table-font-size);
  }

  :deep(.el-table__inner-wrapper) {
    overflow-x: hidden;
  }

  :deep(.el-table__body-wrapper),
  :deep(.el-table__header-wrapper) {
    overflow-x: hidden !important;
  }

  :deep(.el-table__body tr.el-table__row) {
    cursor: pointer;
  }

  :deep(.el-table .cell) {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.PeopleInfo__add-btn {
  --people-info-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --people-info-add-btn-inset: calc(4 * 100vw / var(--design-w));

  flex-shrink: 0;
  box-sizing: border-box;
  width: var(--people-info-add-btn-size) !important;
  height: var(--people-info-add-btn-size) !important;
  min-width: var(--people-info-add-btn-size) !important;
  padding: var(--people-info-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}
</style>
