<template>
  <el-card shadow="never" class="page-card">
    <div class="zx-record-page">
      <div class="zx-record-page__head">
        <div class="zx-record-page__head-main">
          <h2 class="zx-record-page__title">重选设备工艺性能评定记录</h2>
          <p class="zx-record-page__desc">管理煤用重选设备检测评价记录，支持分步填报、查看报告与修改。</p>
        </div>
        <div class="zx-record-page__head-actions">
          <el-tooltip content="参考文档" placement="top">
            <el-button plain type="success" class="zx-record-page__add-btn" :icon="Document" @click="downloadReferenceDoc" />
          </el-tooltip>
          <el-tooltip content="新增记录" placement="top">
            <el-button plain type="primary" class="zx-record-page__add-btn" :icon="Plus" @click="openWizard()" />
          </el-tooltip>
        </div>
      </div>

      <div class="zx-record-page__search">
        <SearchBox :search-list="searchList" @search="onSearch" @reset="onReset" />
      </div>

      <TablePage
        ref="tablepage"
        class="page-card__table"
        :tableParams="tableParams"
        @button-handle="handleButtonEvent"
      />
    </div>

    <el-dialog
      v-model="wizardVisible"
      v-loading="wizardLoading"
      :show-close="true"
      fullscreen
      destroy-on-close
      append-to-body
      :close-on-click-modal="false"
      class="zx-wizard-dialog"
      @closed="onWizardClosed"
    >
      <ZxRecordWizard
        v-if="wizardVisible"
        :initial-data="wizardData"
        @close="wizardVisible = false"
        @success="onWizardSuccess"
        @report="onWizardReport"
      />
    </el-dialog>

    <ZxRecordInfo ref="infoRef" />
  </el-card>
</template>

<script setup>
import { Document, Plus } from '@element-plus/icons-vue'
import { nextTick, ref } from 'vue'
import moment from 'moment'
import { ElMessage, ElTooltip} from 'element-plus'
import { GetZxRecordDetail } from '@/api/productPjfx'
import ZxRecordWizard from './ZxRecordWizard.vue'
import ZxRecordInfo from './info.vue'

const baseUrl = (import.meta.env.VITE_API_BASE_PATH || '').replace(/\/$/, '')
  || (import.meta.env.DEV ? 'http://127.0.0.1:7290' : '')
const REF_DOC_PATH = `${baseUrl}${encodeURI('/model/mpa/GB_T 15715-2014 煤用重选设备工艺性能评定方法.pdf')}`
const REF_DOC_NAME = 'GB_T 15715-2014 煤用重选设备工艺性能评定方法.pdf'

async function downloadReferenceDoc() {
  try {
    const res = await fetch(REF_DOC_PATH)
    if (!res.ok) {
      ElMessage.error('参考文档不存在，请确认文件已上传至服务器')
      return
    }
    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = REF_DOC_NAME
    link.click()
    URL.revokeObjectURL(blobUrl)
  } catch {
    ElMessage.error('参考文档下载失败')
  }
}

const tablepage = ref()
const infoRef = ref()
const wizardVisible = ref(false)
const wizardData = ref(null)
const wizardLoading = ref(false)

const defaultDateRange = [moment().format('YYYY-MM-01'), moment().format('YYYY-MM-DD')]

const searchList = ref({
  quck: [
    { label: '检测编号', key: 'RecordNo', type: 'input', placeholder: '请输入检测编号', isclarable: true, width: '180px' },
    { label: '设备名称', key: 'DeviceName', type: 'input', placeholder: '请输入设备名称', isclarable: true, width: '180px' },
    {
      label: '产品模式',
      key: 'ProductMode',
      type: 'select',
      placeholder: '全部',
      isclarable: true,
      width: '140px',
      options: [{ label: '二产品', value: '二产品' }, { label: '三产品', value: '三产品' }],
    },
    { label: '检测日期', key: 'DateRange', type: 'timepick', isclarable: true, width: '260px' },
  ],
})

function formatDate(val) {
  if (!val) return '—'
  return moment(val).format('YYYY-MM-DD')
}

function formatDateTime(val) {
  if (!val) return '—'
  return moment(val).format('YYYY-MM-DD HH:mm')
}

function formatProductMode(row) {
  const val = row.productMode
  if (!val) return '—'
  const type = val === '三产品' ? 'warning' : 'success'
  return `<span class="zx-tag zx-tag--${type}">${val}</span>`
}

const tableParams = ref({
  url: '/api/ProductPJFX/GetZxRecordPage',
  listQuery: {
    RecordNo: '',
    DeviceName: '',
    ProductMode: '',
    DateRange: [...defaultDateRange],
  },
  toolbar: [
    { methods: 'handleView', name: '查看报告', type: 'primary' },
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
  ],
  columns: [
    { name: '检测编号', key: 'recordNo', width: '160' },
    { name: '检测日期', key: 'recordDate', width: '120', formatter: (row) => formatDate(row.recordDate) },
    { name: '设备名称', key: 'deviceName', width: '' },
    { name: '产品模式', key: 'productMode', width: '100', formatter: (row) => formatProductMode(row) },
    { name: '检测地点', key: 'location', width: '' },
    { name: '入料煤种', key: 'feedCoalType', width: '', formatter: (row) => row.feedCoalType || row.reportName || '—' },
    { name: '更新时间', key: 'updateTime', width: '160', formatter: (row) => formatDateTime(row.updateTime) },
  ],
})

function reloadTable() {
  nextTick(() => tablepage.value?.reloadTable())
}

function onSearch(data = {}) {
  tableParams.value.listQuery = {
    RecordNo: (data.RecordNo || '').trim(),
    DeviceName: (data.DeviceName || '').trim(),
    ProductMode: data.ProductMode || '',
    DateRange: data.DateRange?.length ? [...data.DateRange] : [],
  }
  reloadTable()
}

function onReset() {
  onSearch({ RecordNo: '', DeviceName: '', ProductMode: '', DateRange: [...defaultDateRange] })
}

function openWizard(data = null) {
  wizardData.value = data
  wizardVisible.value = true
}

function onWizardClosed() {
  wizardData.value = null
}

function onWizardSuccess() {
  reloadTable()
}

function onWizardReport(detail) {
  infoRef.value?.openWithDetail(detail)
}

function resolveRecordId(row) {
  const id = row?.id ?? row?.Id
  return id != null && id !== '' ? Number(id) : 0
}

async function loadRecordForEdit(row) {
  const id = resolveRecordId(row)
  if (!id) {
    ElMessage.error('记录 ID 无效')
    return
  }
  wizardLoading.value = true
  try {
    const res = await GetZxRecordDetail(id)
    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载记录失败')
      return
    }
    openWizard(res.data)
  } catch {
    ElMessage.error('加载记录失败')
  } finally {
    wizardLoading.value = false
  }
}

async function handleButtonEvent(row, methods) {
  if (methods === 'handleView') {
    infoRef.value?.open(row)
    return
  }
  if (methods === 'handleEdit') {
    await loadRecordForEdit(row)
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
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  }
}

.zx-record-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.zx-record-page__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  flex-wrap: wrap;
}

.zx-record-page__title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.zx-record-page__desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
}

.zx-record-page__head-actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.zx-record-page__add-btn {
  --zx-head-btn-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
  --zx-head-btn-inset: calc(4 * 100vw / var(--design-w));
  box-sizing: border-box;
  width: var(--zx-head-btn-size) !important;
  height: var(--zx-head-btn-size) !important;
  min-width: var(--zx-head-btn-size) !important;
  padding: var(--zx-head-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.page-card__table,
:deep(.v-tablepage) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

:deep(.v-tablepage__table) {
  flex: 1;
  min-height: 0;
}

:deep(.zx-tag) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(52 * 100vw / var(--design-w));
  padding: 0 calc(8 * 100vw / var(--design-w));
  height: calc(22 * 100vh / var(--design-h));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
}

:deep(.zx-tag--success) {
  color: #389e0d;
  background: rgba(82, 196, 26, 0.12);
}

:deep(.zx-tag--warning) {
  color: #d48806;
  background: rgba(250, 173, 20, 0.14);
}
</style>

<style lang="less">
.zx-wizard-dialog.el-dialog {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin: 0 !important;
  width: 100vw !important;
  max-width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  max-height: 100vh !important;
  max-height: 100dvh !important;
  padding: 0;
  border-radius: 0;
  overflow: hidden;
}

.zx-wizard-dialog .el-dialog__header {
  display: none;
  margin: 0;
  padding: 0;
}

.zx-wizard-dialog .el-dialog__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  padding: 0;
  overflow: hidden;
}

.zx-wizard-dialog .el-dialog__body > * {
  flex: 1;
  min-height: 0;
  height: 100%;
}
</style>
