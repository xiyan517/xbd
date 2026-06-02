<template>
  <el-card shadow="never" class="page-card">
    <div class="header">
      <SearchBox class="header__search" @search="search" :searchList="SearchList" />
      <div class="header__actions">
        <el-button type="primary" class="add-btn" :icon="Plus" @click="handleDialogValue()" />
      </div>
    </div>

    <TablePage
ref="tablepage" class="page-card__table" :tableParams="tableParams"
        @button-handle="handleButtonEvent" />
  </el-card>
  <Dialog
v-if="dialogVisible" v-model="dialogVisible" :dialogTitle="dialogTitle" :dialogTableVal="dialogTableVal"
    :isDetail="isDetail" @init-list="reloadTable" />
</template>
<script setup>
import { Plus } from '@element-plus/icons-vue';
import moment from 'moment';
import { nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import Dialog from './component/dialog.vue'
import { AnnualDelete } from '@/api/annuaplan'

const dialogVisible = ref(false);
const dialogTableVal = ref({});
const dialogTitle = ref('');
const isDetail = ref(false)

const currentYear = new Date().getFullYear(); // 获取当前年份
const fiveYearsLater = currentYear + 5; // 计算五年后的年份

//#region 表格数据
const tablepage = ref();
// 搜索框
const SearchList = {
  quck: [
    {
      type: 'y-ypicker',
      placeholder: '请选择年度',
      label: '年度选择',
      key: 'dateRange',
      default: [currentYear.toString(), fiveYearsLater.toString()],
      isclarable: false
    },
  ],
};

// table-page
const tableParams = ref({
  url: '/api/ProductionPlan/GetAnnuaPlans',
  listQuery: { dateRange: [currentYear.toString(), fiveYearsLater.toString()] },
  toolbar: [
    { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' },
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
  ],
  columns: [
    { name: '年度', key: 'year', width: '' },
    { name: '毛煤计划量(t)', key: 'rawCoalPlanVolume', width: '' },
    { name: '原煤计划入洗量(t)', key: 'rawCoalWashingPlanVolume', width: '' },
    { name: '产品煤计划产量(t)', key: 'productCoalPlanVolume', width: '' },
    { name: '最后修改人', key: 'updateAccountId', width: '' },
    {
      name: '最后修改时间', key: 'updateTime', width: '',
      formatter: (row, index) => {
        return moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss');
      },
    }
  ],
});

// 搜索按钮回调事件
function search(data) {
  tableParams.value.listQuery = {
    dateRange: data.dateRange,
  };
  reloadTable();
}

// 刷新页面
const reloadTable = () => {
  nextTick(() => {
    tablepage.value.reloadTable();
  });
};

//#endregion

// 按钮回调事件
const handleButtonEvent = (row, methods) => {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row);
  } else {
    console.error(` ${methods} 方法未定义！`);
  }
};

// 添加
const handleDialogValue = () => {
  isDetail.value = false
  dialogTitle.value = '新增排产计划';
  dialogTableVal.value = {}
  dialogVisible.value = true;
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
  },
  async handleDel(row) {
    await AnnualDelete(row.id).then((res) => {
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
  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
  }
}
/* 仅图标：正方形主按钮（边长与筛选栏控件高度一致，内边距留白） */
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
