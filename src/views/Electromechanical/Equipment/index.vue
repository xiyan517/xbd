<template>
  <el-card shadow="never" class="page-card">
    <div class="em-equipment-header">
      <SearchBox class="em-equipment-header__search" :search-list="SearchList" @search="search" />
      <div class="em-equipment-header__actions">
        <el-button
          type="primary"
          class="em-equipment-add-btn"
          :icon="Plus"
          @click="handleAdd()"
        />
      </div>
    </div>
    <TablePage
      ref="tablepage"
      class="page-card__table"
      :table-params="tableParams"
      @button-handle="handleButtonEvent"
    />
  </el-card>

  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    :close-on-click-modal="false"
    :destroy-on-close="true"
    :append-to-body="true"
    fullscreen
  >
    <edit ref="editRef" @close-dialog="closeDialog" />
  </el-dialog>
</template>

<script setup>
import { DelEquipment } from '@/api/equipment'
import edit from './edit.vue'
import { Plus } from '@element-plus/icons-vue'
import moment from 'moment'
import { nextTick } from 'vue'
import { ElMessage } from 'element-plus'

const dialogVisible = ref(false)
const dialogTitle = ref('')
const editRef = ref()

const tablepage = ref()

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入设备名称',
      label: '设备名称',
      key: 'name',
    },
    {
      type: 'input',
      placeholder: '请输入设备负责人',
      label: '设备负责人',
      key: 'principalUser',
    },
  ],
}

const tableParams = ref({
  url: '/api/Equipment/GetEquipmentList',
  listQuery: { name: '', principalUser: '' },
  toolbar: [
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
  ],
  columns: [
    { name: '设备编号', key: 'Code', width: '' },
    { name: '图片', key: 'FilePath', width: '' },
    { name: '设备名称', key: 'Name', width: '' },
    { name: '设备状态', key: 'State', width: '', tagtype: 'success' },
    { name: '设备位置', key: 'LocalAddress', width: '', tagtype: 'primary' },
    { name: '负责人', key: 'PrincipalUser', width: '' },
    { name: '详情信息', key: 'JsonStr', width: '' },
    {
      name: '创建时间',
      key: 'CreateDate',
      width: '',
      formatter: (row) => moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss'),
    },
    { name: '创建人', key: 'CreateUser', width: '' },
  ],
})

function search(data) {
  tableParams.value.listQuery = {
    name: data.name,
    principalUser: data.principalUser,
  }
  reloadTable()
}

const reloadTable = () => {
  nextTick(() => {
    tablepage.value.reloadTable()
  })
}

const handleButtonEvent = (row, methods) => {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row)
  } else {
    console.error(` ${methods} 方法未定义！`)
  }
}

const handleAdd = () => {
  dialogTitle.value = '添加设备信息'
  dialogVisible.value = true
  nextTick(() => {
    editRef.value?.initEdit({})
  })
}

const myMethods = {
  handleEdit(row) {
    dialogTitle.value = '修改设备信息'
    dialogVisible.value = true
    nextTick(() => {
      editRef.value.initEdit(row)
    })
  },
  handleDel(row) {
    DelEquipment(row.Id).then((res) => {
      if (res.code == 200) {
        ElMessage.success('删除成功')
      } else {
        ElMessage.error('删除失败')
      }
      reloadTable()
    })
  },
}

const closeDialog = () => {
  dialogVisible.value = false
  reloadTable()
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

  .em-equipment-header__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
  }
}

.em-equipment-header {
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

.em-equipment-add-btn {
  --em-equipment-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --em-equipment-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--em-equipment-add-btn-size) !important;
  height: var(--em-equipment-add-btn-size) !important;
  min-width: var(--em-equipment-add-btn-size) !important;
  padding: var(--em-equipment-add-btn-inset) !important;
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
