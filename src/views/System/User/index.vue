<template>
  <el-card shadow="never" class="page-card">
    <div class="user-header">
      <SearchBox class="user-header__search" :search-list="SearchList" @search="search" />
      <div class="user-header__actions">
        <el-button
          type="primary"
          class="user-add-btn"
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
import { DelUser } from '@/api/user.js'

const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogTableVal = ref({})

const tablepage = ref()

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入账号',
      label: '账号',
      key: 'accountName'
    },
    {
      type: 'input',
      placeholder: '请输入实际名称',
      label: '实际名称',
      key: 'userName'
    },
    {
      type: 'input',
      placeholder: '请输入手机号',
      label: '手机号',
      key: 'phone'
    }
  ]
}

const tableParams = ref({
  url: '/api/User/GetUsers',
  listQuery: { accountName: '', userName: '', phone: '' },
  toolbar: [
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '账号', key: 'accountName', width: '' },
    { name: '角色', key: 'roleName', width: '' },
    { name: '实际名称', key: 'userName', width: '' },
    { name: '部门', key: 'departName', width: '' },
    { name: '手机号', key: 'phone', width: '' },
    { name: '照片', key: 'photo', width: '' },
    {
      name: '创建时间',
      key: 'createTime',
      width: '',
      formatter: (row) => moment(row.createTime).format('YYYY-MM-DD HH:mm:ss')
    },
    { name: 'mac地址', key: 'macAddress', width: '' },
    { name: '岗位', key: 'postName', width: '' },
    { name: '职务', key: 'officeName', width: '' }
  ]
})

function search(data) {
  tableParams.value.listQuery = {
    accountName: data.accountName,
    userName: data.userName,
    phone: data.phone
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
  dialogTitle.value = '添加用户'
  dialogTableVal.value = {}
  dialogVisible.value = true
}

const myMethods = {
  handleEdit(row) {
    dialogTitle.value = '编辑用户'
    dialogTableVal.value = JSON.parse(JSON.stringify(row))
    dialogVisible.value = true
  },
  handleDel(row) {
    DelUser(row.id).then((res) => {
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

  .user-header__search {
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

.user-header {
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

.user-add-btn {
  .btn-icon-square();
}
</style>
