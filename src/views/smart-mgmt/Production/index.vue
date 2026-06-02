<template>
  <el-card shadow="never" class="page-card">
    <div class="header">
      <SearchBox class="header__search" @search="search" :searchList="SearchList" />
      <div class="header__actions">
        <el-button type="primary" class="add-btn" :icon="Plus" @click="handleDialogValue()" />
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
    v-if="dialogVisible"
    v-model="dialogVisible"
    :dialogTitle="dialogTitle"
    :dialogTableVal="dialogTableVal"
    :isDetail="isDetail"
    @init-list="reloadTable"
  />
</template>
<script setup>
import { Plus } from '@element-plus/icons-vue';
import moment from 'moment';
import { nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import Dialog from './component/dialog.vue'
import { ProductionDel } from '@/api/production'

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
  url: '/api/Production/GetProductions',
  listQuery: { dateRange: [startDate, endDate] },
  toolbar: [
    { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' },
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
  ],
  columns: [
    { name: '生产系统', key: 'systemName', width: '' },
    {
      name: '起始时间', key: 'startTime', width: '',
      formatter: (row) => {
        return moment(row.startTime).format('YYYY-MM-DD HH:mm:ss');
      }
    },
    {
      name: '结束时间', key: 'endTime', width: '',
      formatter: (row) => {
        return !row.endTime ? '' : moment(row.endTime).format('YYYY-MM-DD HH:mm:ss');
      }
    },
    { name: '产品煤', key: 'productCoal', width: '' },
    { name: '入洗原煤量', key: 'rawCoalInWash', width: '' },
    { name: '产品煤产量', key: 'productCoalOutput', width: '' },
    { name: '状态', key: 'status', width: '' },
    { name: '仓位', key: 'productStorage', width: '' },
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

const handleDialogValue = () => {
  isDetail.value = false
  dialogTitle.value = '新增生产任务';
  dialogTableVal.value = {};
  dialogVisible.value = true;
};

const myMethods = {
  handleEdit(row) {
    isDetail.value = false
    dialogTitle.value = '编辑生产任务';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    dialogVisible.value = true;
  },
  handleDetail(row) {
    isDetail.value = true
    dialogTitle.value = '生产任务详情';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    dialogVisible.value = true;
  },
  async handleDel(row) {
    await ProductionDel(row.id).then((res) => {
      if (res.code === 200) {
        ElMessage.success('删除成功');
      } else {
        ElMessage.error('删除失败' + res.msg);
      }
      reloadTable();
    });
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

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

.add-btn {
  --sched-group-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --sched-group-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--sched-group-add-btn-size) !important;
  height: var(--sched-group-add-btn-size) !important;
  min-width: var(--sched-group-add-btn-size) !important;
  padding: var(--sched-group-add-btn-inset) !important;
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
