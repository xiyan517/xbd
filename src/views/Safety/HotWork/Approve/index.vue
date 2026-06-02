<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" />
    </el-card>
    <el-tabs type="border-card">
      <el-tab-pane label="待审批">
        <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
      </el-tab-pane>
      <el-tab-pane label="已审批">
        <TablePage ref="tablepage2" :tableParams="tableParams2" @button-handle="handleButtonEvent" />
      </el-tab-pane>
    </el-tabs>
    <!-- 详情 -->
    <el-dialog
:title="'详情'" v-model="dialogVisibleInfo" :close-on-click-modal="false" :destroy-on-close="true"
      :append-to-body="true" fullscreen>
      <info ref="infoRef" @close-dialog="closeDialog" />
    </el-dialog>
  </div>
</template>

<script setup>
import info from '../Apply/info.vue'
import moment from 'moment';
import { ElMessage, ElMessageBox } from 'element-plus';

const dialogVisibleInfo = ref(false);
const infoRef = ref();
const tablepage = ref();
const tablepage2 = ref();

// 搜索框
const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入申请单位',
      label: '申请单位',
      key: 'ApplyUnit',
    },
    {
      type: 'input',
      placeholder: '请输入动火区域',
      label: '动火区域',
      key: 'Address',
    },
    {
      type: 'input',
      placeholder: '请输入动火方式',
      label: '动火方式',
      key: 'HotWay',
    },
    { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
  ],
};

// table-page
const tableParams = ref({
  url: '/api/Safety/GetHotworkApprove',
  listQuery: { ApplyUnit: '', Address: "", HotWay: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
  toolbar: [
    { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
    { methods: 'handleApprove', name: '审批', key: 6, type: 'success', iconame: 'svg-icon:jurs-approve' },
  ],
  columns: [
    { name: '申请编号', key: 'Code', width: '' },
    { name: '动火等级', key: 'HotLv', width: '' },
    { name: '申请单位', key: 'ApplyUnit', width: '' },
    { name: '车间名称', key: 'WorkShop', width: '' },
    { name: '动火区域', key: 'Address', width: '' },
    { name: '动火方式', key: 'HotWay', width: '' },
    // { name: '状态', key: 'State', width: '' },
    {
      name: '开始时间', key: 'BeginTime', width: '', formatter: (row, index) => {
        return moment(row.BeginTime).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    {
      name: '结束时间', key: 'EndTime', width: '', formatter: (row, index) => {
        return moment(row.EndTime).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    {
      name: '申请时间', key: 'CreateDate', width: '', formatter: (row, index) => {
        return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    { name: '申请人', key: 'ApplyName', width: '' },
  ],
});

const tableParams2 = ref({
  url: '/api/Safety/GetHotworkApproveOver',
  listQuery: { ApplyUnit: '', Address: "", HotWay: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
  toolbar: [
    { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
  ],
  columns: [
    { name: '申请编号', key: 'Code', width: '' },
    { name: '动火等级', key: 'HotLv', width: '' },
    { name: '申请单位', key: 'ApplyUnit', width: '' },
    { name: '车间名称', key: 'WorkShop', width: '' },
    { name: '动火区域', key: 'Address', width: '' },
    { name: '动火方式', key: 'HotWay', width: '' },
    { name: '状态', key: 'State', width: '' },
    {
      name: '开始时间', key: 'BeginTime', width: '', formatter: (row, index) => {
        return moment(row.BeginTime).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    {
      name: '结束时间', key: 'EndTime', width: '', formatter: (row, index) => {
        return moment(row.EndTime).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    {
      name: '申请时间', key: 'CreateDate', width: '', formatter: (row, index) => {
        return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    { name: '申请人', key: 'ApplyName', width: '' },
  ],
});

// 搜索按钮回调事件
function search(data) {
  console.log('search', data);
  tableParams.value.listQuery = { ...data }
  tableParams2.value.listQuery = { ...data }
  reloadTable();
}


// 刷新页面
const reloadTable = () => {
  nextTick(() => {
    tablepage.value.reloadTable();
    tablepage2.value.reloadTable();
  });
};

// 按钮回调事件
const handleButtonEvent = (row, methods) => {
  console.log('handleButtonEvent------->', row, methods);
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row);
  } else {
    console.error(` ${methods} 方法未定义！`);
  }
  // ['handleEdit'](row)
};



const myMethods = {
  handleInfo(row) {
    dialogVisibleInfo.value = true
    nextTick(() => {
      infoRef.value.init(row.Id, false);
    });
  },
  // 审批
  handleApprove(row) {
    if (row.State == "驳回") {
      return ElMessage.warning('已审批的不能再审批！');
    }
    dialogVisibleInfo.value = true
    nextTick(() => {
      infoRef.value.init(row.Id, true);
    });
  }
};
const closeDialog = () => {
  dialogVisibleInfo.value = false;
  reloadTable();
};
</script>

<style lang="scss" scoped></style>