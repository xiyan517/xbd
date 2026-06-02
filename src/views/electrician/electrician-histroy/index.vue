<template>
  <div class="history-page">
    <header class="history-page__head">
      <div class="history-page__head-main">
        <h1 class="history-page__title">停送电历史记录</h1>
        <p class="history-page__sub">按申请日期查询停送电单据，支持查看完整流程与消息记录</p>
      </div>
    </header>

    <el-card shadow="never" class="history-card">
      <div class="history-header">
        <SearchBox class="history-header__search" :search-list="SearchList" @search="search" />
      </div>
      <TablePage
        ref="tablepage"
        class="history-card__table"
        :tableParams="tableParams"
        @button-handle="handleButtonEvent"
      />
    </el-card>

    <ElectricityApplyDetailDialog ref="applyDetailRef" />
  </div>
</template>

<script setup>
import { nextTick, ref } from 'vue'
import moment from 'moment'
import ElectricityApplyDetailDialog from '../components/ElectricityApplyDetailDialog.vue'
import {
  APPLY_SIGN_UNIFIED,
  formatApplySignHtml,
  formatElectricityApplyStatusHtml,
  formatListApplyTimeCell,
  formatListReasonCell,
  formatYesNoFlag,
  isEnergizeWorkflowState,
} from '../utils/electricityApply'

const applyDetailRef = ref()
const tablepage = ref()

const defaultDateRange = [moment().format('YYYY-MM-01'), moment().format('YYYY-MM-DD')]

const STATE_OPTIONS = [
  { label: '全部', value: '' },
  { label: '停电审批中', value: '停电审批中' },
  { label: '送电审批中', value: '送电审批中' },
  { label: '电工停电-审批中', value: '电工停电-审批中' },
  { label: '电工送电-审批中', value: '电工送电-审批中' },
  { label: '停电挂牌中', value: '停电挂牌中' },
  { label: '电工停电-甩线中', value: '电工停电-甩线中' },
  { label: '电工停电-确认甩线中', value: '电工停电-确认甩线中' },
  { label: '电工送电-接线中', value: '电工送电-接线中' },
  { label: '电工送电-确认接线中', value: '电工送电-确认接线中' },
  { label: '送电摘牌中', value: '送电摘牌中' },
  { label: '电工送电-确认送电中', value: '电工送电-确认送电中' },
  { label: '现场确认中', value: '现场确认中' },
  { label: '待送电', value: '待送电' },
  { label: '已送电', value: '已送电' },
  { label: '驳回', value: '驳回' },
  { label: '作废', value: '作废' },
]

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入申请编号',
      label: '编号',
      key: 'ApplyCode',
    },
    {
      type: 'input',
      placeholder: '请输入设备名称',
      label: '设备',
      key: 'Equipment',
    },
    {
      type: 'select',
      placeholder: '请选择申请类型',
      label: '类型',
      key: 'ApplySign',
      isclarable: true,
      options: [
        { label: '全部', value: '' },
        { label: '停送电申请', value: APPLY_SIGN_UNIFIED },
        { label: '停电申请（历史）', value: '停电申请' },
        { label: '送电申请（历史）', value: '送电申请' },
      ],
    },
    {
      type: 'select',
      placeholder: '请选择状态',
      label: '状态',
      key: 'State',
      isclarable: true,
      options: STATE_OPTIONS,
    },
    {
      type: 'timepick',
      label: '申请日期',
      key: 'DateRange',
      isclarable: false,
      default: defaultDateRange,
    },
  ],
}

const formatApplySign = formatApplySignHtml

function formatIsDisconnect(row) {
  if (isEnergizeWorkflowState(row.State)) return '—'
  return formatYesNoFlag(row.IsDisconnect)
}

const tableParams = ref({
  url: '/api/Electrician/GetElectricityApplyHistory',
  listQuery: {
    ApplyCode: '',
    Equipment: '',
    ApplySign: '',
    State: '',
    DateRange: [...defaultDateRange],
  },
  rowNumber: true,
  toolbarFold: false,
  toolbarFoldThreshold: 99,
  toolbar: [
    { methods: 'handleInfo', name: '查看详情', key: 4, type: 'primary' },
  ],
  columns: [
    {
      name: '阶段',
      key: 'ApplySign',
      width: '96',
      formatter: formatApplySign,
    },
    { name: '申请编号', key: 'ApplyCode', width: '' },
    { name: '设备编号', key: 'EquCode', width: '' },
    { name: '设备名称', key: 'Equipment', width: '' },
    { name: '配电室', key: 'ElectricityRoom', width: '' },
    {
      name: '是否甩线',
      key: 'IsDisconnect',
      width: '',
      formatter: formatIsDisconnect,
    },
    {
      name: '事由',
      key: 'ApplyContent',
      width: '',
      formatter: (row) => formatListReasonCell(row),
    },
    {
      name: '申请时间',
      key: 'CreateDate',
      width: '150',
      formatter: formatListApplyTimeCell,
    },
    {
      name: '状态',
      key: 'State',
      width: '148',
      formatter: formatElectricityApplyStatusHtml,
    },
    { name: '申请人', key: 'CreateName', width: '90' },
  ],
})

function search(data = {}) {
  tableParams.value.listQuery = {
    ApplyCode: (data.ApplyCode || '').trim(),
    Equipment: (data.Equipment || '').trim(),
    ApplySign: data.ApplySign || '',
    State: data.State || '',
    DateRange: data.DateRange?.length ? [...data.DateRange] : [...defaultDateRange],
  }
  reloadTable()
}

function reloadTable() {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}

function handleButtonEvent(row, methods) {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row)
  }
}

const myMethods = {
  handleInfo(row) {
    applyDetailRef.value?.open(row)
  },
}
</script>

<style scoped lang="less">
.history-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  min-height: 0;
}

.history-page__head {
  flex-shrink: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) 0;
}

.history-page__head-main {
  display: flex;
  flex-direction: column;
  gap: calc(6 * 100vh / var(--design-h));
}

.history-page__title {
  margin: 0;
  font-size: max(18px, calc(20 * 100vw / var(--design-w)));
  font-weight: 600;
  line-height: 1.35;
  color: #1f2937;
}

.history-page__sub {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #6b7280;
}

.history-card {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, #fff 100%);

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    border-radius: inherit;
  }

  &__table,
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

.history-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }
}

:deep(.ea-sign) {
  display: inline-block;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  font-weight: 500;
  line-height: 1.4;
}

:deep(.ea-sign--outage) {
  color: #1890ff;
  background: rgba(24, 144, 255, 0.12);
  border: 1px solid rgba(24, 144, 255, 0.25);
}

:deep(.ea-sign--energize) {
  color: #52c41a;
  background: rgba(82, 196, 26, 0.12);
  border: 1px solid rgba(82, 196, 26, 0.25);
}

:deep(.ea-status) {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #303133;
  white-space: nowrap;
}

:deep(.ea-status__dot) {
  flex-shrink: 0;
  width: calc(7 * 100vw / var(--design-w));
  height: calc(7 * 100vw / var(--design-w));
  min-width: 6px;
  min-height: 6px;
  border-radius: 50%;
}
</style>
