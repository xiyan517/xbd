<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" />
      
    </el-card>
    <el-card class="mt-1">
      <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent"/>      
    </el-card>      
    <el-card v-if="showChart" class="mt-1">
      <EChartComponent :chartData="chartData" />
    </el-card>
  </div>
  
</template>

<script setup>
import { ref ,computed } from 'vue';
import moment from 'moment';
import { nextTick } from 'vue';
import EChartComponent from './EChartComponent.vue'; // 导入图表组件

const showChart = ref(false); // 控制图表显示
const chartData = ref({ xAxis: [], series: [] }); // 存储图表数据

const tablepage = ref();
// 搜索框
const SearchList = {
quck: [
  {
    type: 'input',
    placeholder: '请输入设备名称',
    label: '设备名称',
    key: 'sensorName',
  },
],
};
// table-page
const tableParams = ref({
url: '/api/VibrationTemp/GetAbnormalHistory',
listQuery: { sensorName: '' },
toolbar: [
  { methods: 'handleLine', name: '趋势', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
],
columns: [
  { name: '编码', key: 'sensorID', width: '' },
  { name: '设备名称', key: 'sensorName', width: '' },
  { name: 'x轴', key: 'ax', width: '' },
  { name: 'y轴', key: 'ay', width: '' },
  { name: 'z轴', key: 'az', width: '' },
  { name: '状态', key: 'bak', width: '' },
  {
    name: '创建时间',
    key: 'timeStr',
    width: '',
    formatter: (row, index) => {
      return moment(row.timeStr).format('YYYY-MM-DD HH:mm:ss');
    },
  },
],
});

// 搜索按钮回调事件
function search(data) {
console.log('search', data);
tableParams.value.listQuery = {
  sensorName: data.sensorName,
};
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
  // 修改
  handleLine(row) {
  console.log(row.sensorName);
     // 这里使用假数据，实际情况下请替换为实际 API 调用
  chartData.value = {
    xAxis: ['2024-09-01', '2024-09-02', '2024-09-03'],
    series: [10, 20, 30],
  };
  showChart.value = true;
  },

};
</script>