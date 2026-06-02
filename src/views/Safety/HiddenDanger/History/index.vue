<template>
  <div>
      <el-card>
          <SearchBox @search="search" :searchList="SearchList" />
      </el-card>
      <el-card class="mt-1">
          <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
      </el-card>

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

const dialogVisibleInfo = ref(false);

const infoRef = ref();
const tablepage = ref();
// 搜索框
const SearchList = {
  quck: [
      {
          type: 'input',
          placeholder: '请输入设备名称',
          label: '设备',
          key: 'Equipment',
      }, {
          type: 'select',
          placeholder: '请选择风险类型',
          label: '类型',
          key: 'DangerType',
          options: [
              { label: '低风险', value: '低风险' },
              { label: '中等风险', value: '中等风险' },
              { label: '高风险', value: '高风险' },
              { label: '重大风险', value: '重大风险' },
          ]
      },
      { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
  ],
};
// table-page
const tableParams = ref({
  url: '/api/Safety/GetHiddenDangerApproveHistory',
  listQuery: { Equipment: '', DangerType: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
  toolbar: [
      { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
  ],
  columns: [
      { name: '编号', key: 'Code', width: '' },
      { name: '风险等级', key: 'DangerType', width: '' },
      { name: '排查类型', key: 'Way', width: '' },
      { name: '设备名称', key: 'Equipment', width: '' },
      { name: '状态', key: 'State', width: '' },
      { name: '隐患位置', key: 'DangerAddress', width: '' },
      { name: '隐患信息', key: 'HazardInfo', width: '' },
      // { name: '备注', key: 'Remark', width: '' },
      { name: '申请人', key: 'CreateName', width: '' },
      {
          name: '申请时间',
          key: 'CreateDate',
          width: '',
          formatter: (row, index) => {
              return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
          },
      },
  ],
});

// 搜索按钮回调事件
function search(data) {
  console.log('search', data);
  tableParams.value.listQuery = { ...data }
  reloadTable();
}

// 刷新页面
const reloadTable = () => {
  nextTick(() => {
      tablepage.value.reloadTable();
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
};

const closeDialog = () => {
  dialogVisibleInfo.value = false;
  reloadTable();
};
</script>
<style></style>