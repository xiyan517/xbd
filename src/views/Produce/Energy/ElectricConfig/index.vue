<template>
  <div>
    <el-card>
      <el-button class="ml-1" type="primary" round @click="handleDialogValue()" :icon="Plus">添加</el-button>
    </el-card>
    <el-card class="mt-1">
      <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
    </el-card>
  </div>
  <Dialog
v-if="dialogVisible" v-model="dialogVisible" :dialogTitle="dialogTitle" :dialogTableVal="dialogTableVal"
    :isDetail="isDetail" @init-list="reloadTable" />
</template>
<script setup>
import { Plus } from '@element-plus/icons-vue';
import moment from 'moment';
import { nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import Dialog from './component/dialog.vue'

const dialogVisible = ref(false);
const dialogTableVal = ref({});
const dialogTitle = ref('');
const isDetail = ref(false)


//#region 表格数据
const tablepage = ref();

// table-page
const tableParams = ref({
  url: '/api/ElectricConfig/GetConfigs',
  listQuery: {},
  toolbar: [
    // { methods: 'handleJurisdiction', name: '权限', key: 9, type: 'primary', iconame: 'svg-icon:jurs-jurisdiction' },
    { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' }
  ],
  columns: [
    {
      name: '生效日期', key: 'effectiveDate', width: '',
      formatter: (row, index) => {
        return moment(row.effectiveDate).format('YYYY-MM-DD');
      }
    },
    { name: '计价方式', key: 'pricingMethod', width: '' },
    { name: '功率因数基准值', key: 'powerFactorReference', width: '' },
    { name: '状态', key: 'isActive', width: '', tagtype: 'primary', formatter: (row) => { return row.isActive ? '生效中' : '已失效' } },
    { name: '最后修改人', key: 'updateAccountId', width: '' },
    {
      name: '最后修改时间', key: 'updateTime', width: '',
      formatter: (row, index) => {
        return moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss');
      },
    }
  ],
});



// 刷新页面
const reloadTable = () => {
  nextTick(() => {
    tablepage.value.reloadTable();
  });
};

//#endregion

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

// 添加
const handleDialogValue = () => {
  isDetail.value = false
  dialogTitle.value = '新增生产配置';
  dialogTableVal.value = {};
  dialogVisible.value = true;
};

const myMethods = {
  handleDetail(row) {
    isDetail.value = true
    dialogTitle.value = '生产配置详情';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    dialogVisible.value = true;
  }
}

onMounted(()=>{
})
</script>