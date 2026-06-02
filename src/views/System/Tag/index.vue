<template>
  <el-card shadow="never" class="page-card">
    <div class="tag-header">
      <SearchBox class="tag-header__search" :search-list="SearchList" @search="search" />
      <div class="tag-header__actions">
        <el-button
          type="primary"
          class="tag-add-btn"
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
    @init-plc-tag-list="reloadTable"
  />
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import Dialog from './component/dialog.vue'
import { DelPlcTags } from '@/api/plcTag.js'

const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogTableVal = ref({})
const tablepage = ref()

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入标签名称',
      label: '标签名称',
      key: 'tagName'
    },
    {
      type: 'input',
      placeholder: '请输入IP地址',
      label: 'IP地址',
      key: 'ipAddress'
    }
  ]
}

const tableParams = ref({
  url: '/api/PlcTag/GetPlcTags',
  listQuery: { tagName: '', ipAddress: '' },
  toolbar: [
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '标签名称', key: 'tagName', width: '' },
    { name: '存储地址', key: 'address', width: '' },
    { name: '标签类型', key: 'type', width: '' },
    { name: '说明', key: 'explain', width: '' },
    { name: '权限', key: 'purview', width: '' },
    { name: '数据类型', key: 'dataType', width: '' },
    { name: '标签值', key: 'value', width: '' },
    { name: 'plc设备ip地址', key: 'ipAddress', width: '' },
    { name: '备注', key: 'remark', width: '' }
  ]
})

function search(data) {
  tableParams.value.listQuery = {
    tagName: data.tagName,
    ipAddress: data.ipAddress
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
  dialogTitle.value = '添加标签'
  dialogTableVal.value = {}
  dialogVisible.value = true
}

const myMethods = {
  handleEdit(row) {
    dialogTitle.value = '编辑标签'
    dialogTableVal.value = JSON.parse(JSON.stringify(row))
    dialogVisible.value = true
  },
  handleDel(row) {
    DelPlcTags(row.id).then((res) => {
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

  .tag-header__search {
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

.tag-header {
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

.tag-add-btn {
  .btn-icon-square();
}
</style>
