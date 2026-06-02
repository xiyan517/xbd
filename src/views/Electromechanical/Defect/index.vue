<template>
  <el-card shadow="never" class="page-card">
    <div class="defect-header">
      <SearchBox class="defect-header__search" @search="onSearch" :searchList="searchList" />
      <div class="defect-header__actions">
        <el-button
          v-if="canRegister"
          type="primary"
          class="defect-add-btn"
          :icon="Plus"
          @click="openRegisterDrawer"
        />
      </div>
    </div>
    <TablePage
      ref="tableRef"
      class="page-card__table"
      :table-params="tableParams"
      @button-handle="onToolbar"
      @db-selected="openDetail"
    />
  </el-card>

  <DefectInfo ref="infoRef" @updated="reload" />
  <RegisterForm v-model="registerDrawerVisible" @success="onRegistered" />
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import moment from 'moment'
import DefectInfo from './info.vue'
import RegisterForm from './RegisterForm.vue'
import { useUserStore } from '@/store/modules/user'
import { hasDefectMenuJur, JUR } from '@/utils/menuJur'

const userStore = useUserStore()
const canRegister = computed(() =>
  hasDefectMenuJur(
    userStore.getJurKeys,
    JUR.ADD,
    userStore.getRoleRouters,
    userStore.getUserInfo
  )
)

const tableRef = ref()
const infoRef = ref()
const registerDrawerVisible = ref(false)

const searchList = {
  quck: [
    {
      key: 'statusTab',
      type: 'radiobtn',
      changeSearch: true,
      options: [
        { label: '全部', value: '' },
        { label: '新登记', value: '新登记' },
        { label: '整改中', value: '整改中' },
        { label: '待验收', value: '待验收' },
        { label: '已消除', value: '已消除' }
      ],
      default: ''
    },
    { label: '设备名称', key: 'equipmentName', type: 'input', default: '' },
    {
      label: '登记时间',
      key: 'dateRange',
      type: 'timepick',
      default: [moment().subtract(29, 'days').format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]
    }
  ]
}

function defectSummary(row) {
  const t = row.DefectInfo ?? row.defectInfo ?? ''
  if (!t) return '—'
  return t.length > 48 ? t.slice(0, 48) + '…' : t
}

function fmt(v) {
  if (!v) return '—'
  return moment(v).isValid() ? moment(v).format('YYYY-MM-DD HH:mm:ss') : String(v)
}

const DEFECT_STATUS_MOD = {
  新登记: 'info',
  整改中: 'warning',
  待验收: 'primary',
  已消除: 'success'
}

function formatDefectStatus(row) {
  const status = row.Status ?? row.status ?? ''
  if (!status) return '—'
  const mod = DEFECT_STATUS_MOD[status] || 'default'
  return `<span class="defect-status defect-status--${mod}"><i class="defect-status__dot"></i>${status}</span>`
}

const tableParams = ref({
  url: '/api/Defect/GetDefectList',
  listQuery: {
    statusTab: '',
    equipmentName: '',
    dateRange: [moment().subtract(29, 'days').format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]
  },
  toolbar: [{ methods: 'handleDetail', name: '详情', key: 2, type: 'primary', iconame: 'svg-icon:jurs-detail' }],
  columns: [
    { name: '设备名称', key: 'EquipmentName', width: '140' },
    {
      name: '缺陷简述',
      key: 'DefectInfo',
      width: '',
      formatter: (row) => defectSummary(row)
    },
    {
      name: '登记时间',
      key: 'RegisterTime',
      width: '',
      formatter: (row) => fmt(row.RegisterTime)
    },
    {
      name: '状态',
      key: 'Status',
      width: '',
      align: 'center',
      formatter: (row) => formatDefectStatus(row)
    }
  ]
})

function onSearch(data) {
  tableParams.value.listQuery = {
    statusTab: data.statusTab ?? '',
    equipmentName: data.equipmentName ?? '',
    dateRange: data.dateRange
  }
  reload()
}

function reload() {
  nextTick(() => tableRef.value?.reloadTable())
}

function onToolbar(row, method) {
  if (method === 'handleDetail') openDetail(row)
}

function openDetail(row) {
  infoRef.value?.open(row)
}

function openRegisterDrawer() {
  if (!canRegister.value) return
  registerDrawerVisible.value = true
}

function onRegistered() {
  reload()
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

  .defect-header__search {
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

  :deep(.defect-status) {
    display: inline-flex;
    align-items: center;
    gap: calc(6 * 100vw / var(--design-w));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.4;
    white-space: nowrap;
  }

  :deep(.defect-status__dot) {
    flex-shrink: 0;
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
    font-style: normal;
  }

  :deep(.defect-status--info) {
    color: var(--el-color-info);
  }

  :deep(.defect-status--warning) {
    color: var(--el-color-warning);
  }

  :deep(.defect-status--primary) {
    color: var(--el-color-primary);
  }

  :deep(.defect-status--success) {
    color: var(--el-color-success);
  }

  :deep(.defect-status--default) {
    color: var(--el-text-color-regular);
  }
}

.defect-header {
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

.defect-add-btn {
  --defect-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --defect-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--defect-add-btn-size) !important;
  height: var(--defect-add-btn-size) !important;
  min-width: var(--defect-add-btn-size) !important;
  padding: var(--defect-add-btn-inset) !important;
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
