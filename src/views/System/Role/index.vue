<template>
  <el-card shadow="never" class="page-card">
    <div class="role-header">
      <SearchBox class="role-header__search" :search-list="SearchList" @search="search" />
      <div class="role-header__actions">
        <el-button
          type="primary"
          class="role-add-btn"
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
    @init-role-list="reloadTable"
  />
  <jurisdiction v-if="dialogVisibleJur" v-model="dialogVisibleJur" :selectRoleId="selectRoleId" />
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import Dialog from './component/dialog.vue'
import jurisdiction from './component/jurisdiction.vue'
import { DelRole } from '@/api/role.js'

const dialogVisibleJur = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogTableVal = ref({})
const selectRoleId = ref(0)
const tablepage = ref()

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入角色名称',
      label: '角色名称',
      key: 'roleName'
    }
  ]
}

const tableParams = ref({
  url: '/api/Role/GetRoles',
  listQuery: { roleName: '' },
  toolbar: [
    { methods: 'handleJurisdiction', name: '权限', key: 9, type: 'primary', iconame: 'svg-icon:jurs-jurisdiction' },
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '角色名称', key: 'roleName', width: '', tagtype: 'primary' },
    {
      name: '创建时间',
      key: 'createTime',
      width: '',
      formatter: (row) => moment(row.createTime).format('YYYY-MM-DD HH:mm:ss')
    },
    { name: '创建人', key: 'createAccountId', width: '' },
    {
      name: '更新时间',
      key: 'updateTime',
      width: '',
      formatter: (row) => moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss')
    },
    { name: '备注', key: 'remark', width: '' }
  ]
})

function search(data) {
  tableParams.value.listQuery = {
    roleName: data.roleName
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
  dialogTitle.value = '添加角色'
  dialogTableVal.value = {}
  dialogVisible.value = true
}

const myMethods = {
  handleEdit(row) {
    dialogTitle.value = '编辑角色'
    dialogTableVal.value = JSON.parse(JSON.stringify(row))
    dialogVisible.value = true
  },
  handleDel(row) {
    DelRole(row.id).then((res) => {
      if (res.code === 200) {
        ElMessage.success('删除成功')
      } else {
        ElMessage.error('删除失败' + res.msg)
      }
      reloadTable()
    })
  },
  handleJurisdiction(row) {
    selectRoleId.value = row.id
    dialogVisibleJur.value = true
  }
}
</script>

<style scoped lang="less">
@import url('../../../styles/button.less');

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

  .role-header__search {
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

.role-header {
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

.role-add-btn {
  .btn-icon-square();
}
</style>
