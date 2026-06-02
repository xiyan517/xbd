<template>
  <el-card shadow="never" class="page-card">
    <div class="dept-header">
      <SearchBox class="dept-header__search" :search-list="SearchList" @search="search" />
      <div class="dept-header__actions">
        <el-button
          type="primary"
          class="dept-add-btn"
          :icon="Plus"
          @click="handleDialogValue()"
        />
      </div>
    </div>
    <TablePage
      ref="tablepage"
      class="page-card__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />
  </el-card>
  <Dialog
    v-model="dialogVisible"
    :dialogTitle="dialogTitle"
    :dialogTableVal="dialogTableVal"
    @init-user-list="reloadTable"
  />
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import Dialog from './component/dialog.vue'
import { deleteDepartment } from '@/api/department.js'

const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogTableVal = ref({})

const tablepage = ref()

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入部门名称',
      label: '部门名称',
      key: 'departName'
    }
  ]
}

const tableParams = ref({
  url: '/api/Department/GetDepartments',
  listQuery: { departName: '' },
  toolbar: [
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '类型名称', key: 'departName', width: '' },
    { name: '地址', key: 'address', width: '' },
    { name: '电话', key: 'telphone', width: '' },
    {
      name: '创建时间',
      key: 'createTime',
      width: '',
      formatter: (row) => moment(row.createTime).format('YYYY-MM-DD HH:mm:ss')
    }
  ]
})

function search(data) {
  tableParams.value.listQuery = {
    departName: data.departName
  }
  reloadTable()
}

const reloadTable = () => {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}

const handleButtonEvent = (row, methods) => {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row)
  }
}

const handleDialogValue = () => {
  dialogTitle.value = '添加部门'
  dialogTableVal.value = {}
  dialogVisible.value = true
}

const myMethods = {
  handleEdit(row) {
    dialogTitle.value = '编辑部门'
    dialogTableVal.value = JSON.parse(JSON.stringify(row))
    dialogVisible.value = true
  },
  handleDel(row) {
    deleteDepartment(row.id).then((res) => {
      if (res.code === 200) {
        ElMessage.success('删除成功')
      } else {
        ElMessage.error('删除失败' + res.msg)
      }
      reloadTable()
    })
  }
}
</script>

<style scoped lang="less">
.page-card {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    border-radius: inherit;
  }

  .dept-header__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
  }
}

.dept-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

.dept-add-btn {
  --dept-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --dept-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--dept-add-btn-size) !important;
  height: var(--dept-add-btn-size) !important;
  min-width: var(--dept-add-btn-size) !important;
  padding: var(--dept-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}
</style>
