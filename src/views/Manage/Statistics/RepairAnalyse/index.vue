<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" v-print="'#printMe'" :icon="MessageBox" round>打印</el-button>
    </el-card>
    <el-card class="mt-1" v-loading="showLoading" id="printMe">
      <div>
        <div class="font-bold text-center">设备维修情况分析</div>
        <table class="myTable" style="border: 1px solid black;" v-if="showData">
          <tr>
            <td rowspan="2">项目</td>
            <td colspan="3">本月</td>
            <td>累计</td>
          </tr>
          <tr>
            <td>实际</td>
            <td>同比(%)</td>
            <td>环比(%)</td>
            <td>实际</td>
          </tr>
          <tr>
            <td>内部单位维修(元)</td>
            <td>{{ showData.nbData.money }}</td>
            <td>{{ showData.nbData.upMonth ? ((showData.nbData.money -
              showData.nbData.upMonth)
              / showData.nbData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.nbData.upYear ? ((showData.nbData.money -
              showData.nbData.upYear)
              / showData.nbData.upYear * 100) : '--' }}</td>
            <td>{{ showData.nbData.yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>外部返厂或招标维修(元)</td>
            <td>{{ showData.ybData.money }}</td>
            <td>{{ showData.ybData.upMonth ? ((showData.ybData.money -
              showData.ybData.upMonth)
              / showData.ybData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.ybData.upYear ? ((showData.ybData.money -
              showData.ybData.upYear)
              / showData.ybData.upYear * 100) : '--' }}</td>
            <td>{{ showData.ybData.yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>土建工程-内部维修(元)</td>
            <td>{{ showData.tjnbData.money }}</td>
            <td>{{ showData.tjnbData.upMonth ? ((showData.tjnbData.money -
              showData.tjnbData.upMonth)
              / showData.tjnbData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.tjnbData.upYear ? ((showData.tjnbData.money -
              showData.tjnbData.upYear)
              / showData.tjnbData.upYear * 100) : '--' }}</td>
            <td>{{ showData.tjnbData.yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>土建工程-外部维修(元)</td>
            <td>{{ showData.tjybData.money }}</td>
            <td>{{ showData.tjybData.upMonth ? ((showData.tjybData.money -
              showData.tjybData.upMonth)
              / showData.tjybData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.tjybData.upYear ? ((showData.tjybData.money -
              showData.tjybData.upYear)
              / showData.tjybData.upYear * 100) : '--' }}</td>
            <td>{{ showData.tjybData.yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>运输(元)</td>
            <td>{{ showData.ysData.money }}</td>
            <td>{{ showData.ysData.upMonth ? ((showData.ysData.money -
              showData.ysData.upMonth)
              / showData.ysData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.ysData.upYear ? ((showData.ysData.money -
              showData.ysData.upYear)
              / showData.ysData.upYear * 100) : '--' }}</td>
            <td>{{ showData.ysData.yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>杂项(元)</td>
            <td>{{ showData.zxData.money }}</td>
            <td>{{ showData.zxData.upMonth ? ((showData.zxData.money -
              showData.zxData.upMonth)
              / showData.zxData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.zxData.upYear ? ((showData.zxData.money -
              showData.zxData.upYear)
              / showData.zxData.upYear * 100) : '--' }}</td>
            <td>{{ showData.zxData.yearMoney || 0 }}</td>
          </tr>
        </table>

        <el-empty description="本月未录入相关数据" style="height: 35vh;" v-else />
      </div>
      <div id="main" class="mt-5" style="height: 35vh;"></div>
    </el-card>
  </div>
</template>

<script setup>
import { ElEmpty } from 'element-plus';
import { MessageBox } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import { GetRepairAnalyse, GetRepairAnalyseCharts } from '@/api/manage';
import moment from 'moment';
// 搜索框
const SearchList = {
  quck: [
    { type: 'monthpick', label: '', key: 'DateMonth', isclarable: false, default: moment().format("YYYY-MM") },
  ],
};
const showLoading = ref(false);
const showData = ref(null);
// 搜索按钮回调事件
function search(data) {
  showLoading.value = true;
  GetRepairAnalyse(data.DateMonth).then((result) => {
    showData.value = JSON.parse(result.data);
    showLoading.value = false;
  })

  GetRepairAnalyseCharts(data.DateMonth).then(res => {
    // console.log("GetRepairAnalyseCharts", res);
    initChart(JSON.parse(res.data))
  })
}

function initChart(dataList) {
  let chartDom = document.getElementById('main');
  let myChart = echarts.init(chartDom);
  let option;

  // const colors = ['#5470C6', '#91CC75', '#EE6666', "#fac858"];
  option = {
    // color: colors,
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      }
    },
    grid: {
      right: '20%'
    },
    toolbox: {
      feature: {
        dataView: { show: true, readOnly: false },
        restore: { show: true },
        saveAsImage: { show: true }
      }
    },
    legend: {
      // data: ['原煤量', '精煤量', '利润', '销售收入']
    },
    xAxis: [
      {
        type: 'category',
        axisTick: {
          alignWithLabel: true
        },
        // prettier-ignore
        data: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
      }
    ],
    yAxis: {
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        color: '#999'
      }
    },
    series: [
      {
        name: '单位维修',
        type: 'line',
        data: dataList.nbData
      },
      {
        name: '招标维修',
        type: 'line',
        // yAxisIndex: 1,
        data: dataList.ybData
      },
      {
        name: '土建内部',
        type: 'line',
        // yAxisIndex: 2,
        data: dataList.tjnbData
      },
      {
        name: '土建外部',
        type: 'line',
        // yAxisIndex: 3,
        data: dataList.tjybData
      },
      {
        name: '运输',
        type: 'line',
        // yAxisIndex: 3,
        data: dataList.ysData
      },
      {
        name: '杂项',
        type: 'line',
        // yAxisIndex: 3,
        data: dataList.zxData
      }
    ]
  };

  option && myChart.setOption(option);
}
onMounted(() => {
  search({ DateMonth: moment().format('YYYY-MM') })
});
</script>

<style scoped>
.myTable {
  font-family: "Trebuchet MS", Arial, Helvetica, sans-serif;
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
}

th {
  min-width: 120px;
  height: 40px;
  padding: 3px 7px 2px 7px;
  border: 1px solid #a5a7a9;
  vertical-align: middle;
  background-color: #eaf2d3;
}

td {
  text-align: center;
  min-width: 120px;
  height: 40px;
  padding: 3px 7px 2px 7px;
  border: 1px solid #a5a7a9;
  vertical-align: middle;

}
</style>