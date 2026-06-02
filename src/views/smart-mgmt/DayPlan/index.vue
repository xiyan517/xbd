<template>
  <el-card shadow="never" class="page-card">
    <div class="header">
      <SearchBox class="header__search" @search="search" :searchList="SearchList" />
    </div>
    <TablePage
      ref="tablepage"
      class="page-card__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />
  </el-card>
  <MyDialog
    v-if="dialogVisible"
    v-model="dialogVisible"
    :dialogTitle="dialogTitle"
    :dialogTableVal="dialogTableVal"
    :isDetail="isDetail"
    @init-list="reloadTable"
  />
</template>
<script setup>
import moment from 'moment';
import { nextTick, ref } from 'vue';
import MyDialog from './component/dialog.vue'

const dialogVisible = ref(false);
const dialogTableVal = ref({});
const dialogTitle = ref('');
const isDetail = ref(false)

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

const startDate = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`;
const endDate = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-${new Date(currentYear, currentMonth, 0).getDate()}`;

//#region 表格数据
const tablepage = ref();
const SearchList = {
  quck: [
    {
      type: 'timepick',
      placeholder: '请选择日期',
      label: '日期选择',
      key: 'dateRange',
      default: [startDate, endDate],
      isclarable: false
    },
  ],
};

const tableParams = ref({
  url: '/api/ProductionPlan/GetDayPlans',
  listQuery: { dateRange: [startDate, endDate] },
  toolbar: [
    { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' },
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' }
  ],
  columns: [
    {
      name: '日期', key: 'date', width: '',
      formatter: (row) => {
        return moment(row.date, 'YYYY/MM/DD HH:mm:ss').format('YYYY-MM-DD');
      }
    },
    { name: '毛煤计划量(t)', key: 'rawCoalPlanVolume', width: '' },
    { name: '原煤计划入洗量(t)', key: 'rawCoalWashingPlanVolume', width: '' },
    { name: '产品煤计划产量(t)', key: 'productCoalPlanVolume', width: '' },
    { name: '最后修改人', key: 'updateAccountId', width: '' },
    {
      name: '最后修改时间', key: 'updateTime', width: '',
      formatter: (row) => {
        return moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss');
      },
    }
  ],
});

function search(data) {
  tableParams.value.listQuery = {
    dateRange: data.dateRange
  };
  reloadTable();
}

const reloadTable = () => {
  nextTick(() => {
    tablepage.value.reloadTable();
  });
};

//#endregion

const handleButtonEvent = (row, methods) => {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row);
  } else {
    console.error(` ${methods} 方法未定义！`);
  }
};

const myMethods = {
  handleEdit(row) {
    isDetail.value = false
    dialogTitle.value = '编辑排产计划';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    dialogVisible.value = true;
  },
  handleDetail(row) {
    isDetail.value = true
    dialogTitle.value = '排产计划详情';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    dialogVisible.value = true;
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
    border-radius: inherit;
  }

  .header__search {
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

.header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }
}
</style>
