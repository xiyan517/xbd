<template>
  <el-card shadow="never" class="page-card">
    <div class="si-header">
      <SearchBox
        class="si-header__search"
        :search-list="searchList"
        @search="onSearch"
        @reset="onReset"
      />
      <div class="si-header__actions">
        <el-button type="primary" class="si-add-btn" :icon="Plus" @click="openAdd" />
      </div>
    </div>

    <TablePage
      ref="tablepage"
      class="page-card__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />

    <EnvAddDrawer
      v-model="dlg"
      :area-options="areaOptions"
      :threshold="threshold"
      @success="reloadTable"
    />

    <EnvDetailDrawer v-model="detailDlg" :row="detailRow" />
  </el-card>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { safeEnvThreshold, safeConfigAreaList } from '@/api/safeHealth'
import { flattenAreas } from '../_shared'
import { mergeSearchIntoQuery } from '../_searchSchemas'
import EnvAddDrawer from './EnvAddDrawer.vue'
import EnvDetailDrawer from './EnvDetailDrawer.vue'

const tablepage = ref()
const areaOptions = ref([])
const dlg = ref(false)
const detailDlg = ref(false)
const detailRow = ref(null)

const threshold = reactive({ dustLimit: 4, noiseLimit: 85, exceedHintPct: 10, exceedWarnPct: 50 })

const SEARCH_FIELDS = ['areaId', 'compliant']
const SEARCH_DEFAULTS = { areaId: null, compliant: null }

function metricCell(row, key) {
  const val = row[key]
  const text = val == null || val === '' ? '—' : String(val)
  if (row.isCompliant === 0 && (key === 'dust' || key === 'noise')) {
    return `<span class="si-over">${text}</span>`
  }
  return text === '—' ? '<span class="si-muted">—</span>' : text
}

function dustCell(row) {
  return metricCell(row, 'dust')
}

function noiseCell(row) {
  return metricCell(row, 'noise')
}

function compliantCell(row) {
  if (row.isCompliant === 1) {
    return '<span class="si-tag si-tag--success">达标</span>'
  }
  if (row.isCompliant === 0) {
    return '<span class="si-tag si-tag--danger">超标</span>'
  }
  return '<span class="si-muted">—</span>'
}

const tableParams = ref({
  url: '/api/safety/env/list',
  requestMethod: 'get',
  pageParam: 'page',
  pageSizeParam: 'size',
  initialPageSize: 20,
  pageList: [10, 20, 50, 100],
  rowNumber: false,
  listQuery: { ...SEARCH_DEFAULTS },
  toolbar: [{ methods: 'openDetail', name: '详情', type: 'primary', iconame: 'svg-icon:jurs-detail' }],
  columns: [
    { name: '区域', key: 'areaName', width: '' },
    { name: '设备', key: 'deviceCode', width: '' },
    { name: '粉尘 mg/m³', key: 'dust', width: '', formatter: dustCell },
    { name: '噪声 dB', key: 'noise', width: '', formatter: noiseCell },
    {
      name: '温度 ℃',
      key: 'temperature',
      width: '',
      formatter: (row) => metricCell(row, 'temperature')
    },
    {
      name: '湿度 %',
      key: 'humidity',
      width: '',
      formatter: (row) => metricCell(row, 'humidity')
    },
    { name: '达标', key: 'isCompliant', width: '', formatter: compliantCell },
    { name: '采集时间', key: 'collectTime', width: '' }
  ]
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'select',
      label: '区域',
      key: 'areaId',
      placeholder: '全部',
      isclarable: true,
      options: areaOptions.value.map((a) => ({ label: a.name, value: a.id })),
      default: null
    },
    {
      type: 'select',
      label: '达标',
      key: 'compliant',
      placeholder: '全部',
      isclarable: true,
      options: [
        { label: '达标', value: 1 },
        { label: '超标', value: 0 }
      ],
      default: null
    }
  ]
}))

const reloadTable = () => {
  nextTick(() => tablepage.value?.reloadTable())
}

const handleButtonEvent = (row, method) => {
  if (method === 'openDetail') openDetail(row)
}

const onSearch = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data, SEARCH_FIELDS, SEARCH_DEFAULTS)
  reloadTable()
}

const onReset = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data ?? {}, SEARCH_FIELDS, SEARCH_DEFAULTS)
  reloadTable()
}

const loadAreas = async () => {
  const res = await safeConfigAreaList()
  areaOptions.value = flattenAreas(res.data || [])
}

const loadThreshold = async () => {
  const res = await safeEnvThreshold()
  Object.assign(threshold, res.data || {})
}

const openAdd = () => {
  dlg.value = true
}

const openDetail = (row) => {
  detailRow.value = row
  detailDlg.value = true
}

onMounted(async () => {
  await loadAreas()
  await loadThreshold()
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

  :deep(.si-tag) {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(18px, calc(20 * 100vh / var(--design-h)));
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    line-height: 1.2;
    border-radius: calc(4 * 100vw / var(--design-w));
    border: 1px solid transparent;
    white-space: nowrap;
  }

  :deep(.si-tag--success) {
    color: var(--el-color-success);
    background-color: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-8);
  }

  :deep(.si-tag--danger) {
    color: var(--el-color-danger);
    background-color: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-8);
  }

  :deep(.si-muted) {
    color: var(--el-text-color-placeholder);
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.si-over) {
    color: var(--el-color-danger);
    font-weight: 600;
  }
}

.si-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

.si-add-btn {
  --si-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --si-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--si-add-btn-size) !important;
  height: var(--si-add-btn-size) !important;
  min-width: var(--si-add-btn-size) !important;
  padding: var(--si-add-btn-inset) !important;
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
