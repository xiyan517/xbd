<template>
  <el-card shadow="never" class="page-card">
    <div class="camera-header">
      <SearchBox
        class="camera-header__search"
        :search-list="searchList"
        @search="onSearch"
        @reset="onReset"
      />
      <div class="camera-header__actions">
        <el-button type="primary" class="camera-add-btn" :icon="Plus" @click="openCreate" />
      </div>
    </div>

    <TablePage
      ref="tablepage"
      class="page-card__table"
      :row-number="false"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />
  </el-card>

  <CameraDialog
    v-model="dialogVisible"
    :dialogTitle="dialogTitle"
    :dialogTableVal="dialogTableVal"
    @init-camera-list="onDialogSaved"
  />
</template>

<script setup lang="ts">
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import CameraDialog from './component/dialog.vue'
import {
  cameraManageDelete,
  cameraManageGetDetail,
  cameraManageGetGroupList,
  type CameraManageListItem
} from '@/api/cameraManage'

const groupOptions = ref<string[]>([])
const tablepage = ref()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogTableVal = ref<Record<string, unknown>>({})

const tableParams = ref({
  url: '/api/CameraManage/GetCameraPage',
  initialPageSize: 20,
  pageList: [10, 20, 50],
  listQuery: {
    keyword: '',
    groupName: ''
  },
  toolbar: [
    { methods: 'handleEdit', name: '编辑', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' }
  ],
  columns: [
    { name: '名称', key: 'cameraName', width: '' },
    { name: '机型', key: 'cameraModel', width: '' },
    { name: '分组', key: 'cameraGroup', width: '' },
    { name: '地点', key: 'location', width: '' },
    { name: 'IP', key: 'ip', width: '' },
    { name: '端口', key: 'port', width: '' },
    { name: '流标识(StreamKey)', key: 'streamKey', width: '' },
    {
      name: '启用',
      key: 'isEnable',
      width: '',
      formatter: (row: CameraManageListItem) => (row.isEnable ? '是' : '否')
    }
  ]
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'input',
      placeholder: '名称/IP/地点/机型',
      label: '关键词',
      key: 'keyword',
      isclarable: true
    },
    {
      type: 'select',
      placeholder: '全部',
      label: '分组',
      key: 'groupName',
      isclarable: true,
      options: groupOptions.value.map((g) => ({ label: g, value: g }))
    }
  ]
}))

const reloadTable = () => {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}

function onSearch(data: Record<string, string>) {
  tableParams.value.listQuery = {
    keyword: data.keyword || '',
    groupName: data.groupName || ''
  }
  reloadTable()
}

function onReset() {
  tableParams.value.listQuery = {
    keyword: '',
    groupName: ''
  }
  reloadTable()
}

async function loadGroups() {
  try {
    const r: any = await cameraManageGetGroupList()
    const list = r?.data
    groupOptions.value = Array.isArray(list) ? list : []
  } catch {
    groupOptions.value = []
  }
}

function onDialogSaved() {
  loadGroups()
  reloadTable()
}

function openCreate() {
  dialogTitle.value = '新增摄像头'
  dialogTableVal.value = {}
  dialogVisible.value = true
}

const handleButtonEvent = (row: CameraManageListItem, methods: string) => {
  if (myMethods[methods as keyof typeof myMethods]) {
    myMethods[methods as keyof typeof myMethods](row)
  }
}

const myMethods = {
  handleEdit(row: CameraManageListItem) {
    openEdit(row)
  },
  async handleDel(row: CameraManageListItem) {
    try {
      await cameraManageDelete(row.id)
      ElMessage.success('已删除')
      await loadGroups()
      reloadTable()
    } catch (e: any) {
      ElMessage.error(e?.message || '删除失败')
    }
  }
}

async function openEdit(row: CameraManageListItem) {
  dialogTitle.value = '编辑摄像头'
  try {
    const r: any = await cameraManageGetDetail(row.id)
    const detail = r?.data ?? {}
    dialogTableVal.value = {
      ...detail,
      id: detail.id ?? row.id,
      streamKey: detail.streamKey ?? row.streamKey ?? ''
    }
    dialogVisible.value = true
  } catch (e: any) {
    ElMessage.error(e?.message || '加载详情失败')
  }
}

onMounted(() => {
  loadGroups()
})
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

  .camera-header__search {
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

.camera-header {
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

.camera-add-btn {
  --camera-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --camera-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--camera-add-btn-size) !important;
  height: var(--camera-add-btn-size) !important;
  min-width: var(--camera-add-btn-size) !important;
  padding: var(--camera-add-btn-inset) !important;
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
