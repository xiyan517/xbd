<template>
  <el-card shadow="never" class="page-card">
    <div class="log-header">
      <SearchBox class="log-header__search" :search-list="SearchList" @search="search" />
    </div>
    <TablePage
      ref="tablepage"
      class="page-card__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />
  </el-card>
  <Dialog v-model:showDialog="dialogVisible" :dialogTableVal="dialogTableVal" />
</template>

<script setup>
import moment from 'moment'
import { ref, nextTick } from 'vue'
import Dialog from './component/dialog.vue'

const tablepage = ref()

const SearchList = {
  quck: [
    {
      type: 'date',
      placeholder: '请选择日期',
      label: '日期',
      key: 'slipDate',
      default: moment(Date.now()).format('YYYY-MM-DD')
    }
  ]
}

const tableParams = ref({
  url: '/api/Log/GetLogs',
  listQuery: { slipDate: moment(Date.now()).format('YYYY-MM-DD') },
  toolbar: [
    { methods: 'handleDialogValue', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' }
  ],
  columns: [
    { name: '日志类型', key: 'type', width: '' },
    { name: '使用主体', key: 'useBody', width: '' },
    {
      name: '记录时间',
      key: 'dt',
      width: '',
      formatter: (row) => moment(row.createTime).format('YYYY-MM-DD HH:mm:ss')
    },
    { name: '详情', key: 'detail', width: '' }
  ]
})

function search(data) {
  tableParams.value.listQuery = {
    slipDate: data.slipDate
  }
  reloadTable()
}

const reloadTable = () => {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}

const dialogVisible = ref(false)
const dialogTableVal = ref({})

const handleButtonEvent = (row, methods) => {
  if (methods === 'handleDialogValue') {
    handleDialogValue(row)
  }
}

const handleDialogValue = (row) => {
  dialogTableVal.value = JSON.parse(JSON.stringify(row))
  dialogVisible.value = true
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

  .log-header__search {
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

.log-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }
}
</style>
