<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" v-print="'#printMe'" :icon="MessageBox" round>打印</el-button>
    </el-card>
    <el-card class="mt-1" v-loading="showLoading" id="printMe">
      <div>
        <div class="font-bold text-center">成本情况分析</div>
        <table class="myTable" style="border: 1px solid black;">
          <tr>
            <td rowspan="2">项目</td>
            <td colspan="3">本月</td>
            <td rowspan="2">平均</td>
            <td rowspan="2">累计</td>
          </tr>
          <tr>
            <td>实际</td>
            <td>同比(%)</td>
            <td>环比(%)</td>
          </tr>
          <tr v-for="(el, index) in dataTitle" :key="index">
            <td>{{ el.name }}</td>
            <td><span v-text="nowList[index].money"></span></td>
            <td><span
                v-text="nowList[index].upMonth ? (nowList[index].money - nowList[index].upMonth) / nowList[index].upMonth * 100 : '--'"></span>
            </td>
            <td>
              <span
                v-text="nowList[index].upYear ? (nowList[index].money - nowList[index].upYear) / nowList[index].upYear * 100 : '--'">
              </span>
            </td>
            <td>{{ nowList[index].avgYear || 0 }}</td>
            <td>{{ nowList[index].allYear || 0 }}</td>
          </tr>
        </table>
      </div>
      <div id="main" class="mt-5" style="height: 35vh;"></div>
    </el-card>
  </div>
</template>

<script setup>
import { ElEmpty } from 'element-plus';
import { MessageBox } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import { GetCostAnalyseAndCharts } from '@/api/manage';
import moment from 'moment';
// 搜索框
const SearchList = {
  quck: [
    { type: 'monthpick', label: '', key: 'DateMonth', isclarable: false, default: moment().format("YYYY-MM") },
  ],
};
const showLoading = ref(false);
const nowList = ref(null);
const dataTitle = ref(null);
// const titleList = ref(null);
// const yearMoneyList = ref(null);
// 搜索按钮回调事件
function search(search) {
  showLoading.value = true;
  GetCostAnalyseAndCharts(search.DateMonth).then((result) => {
    let data = JSON.parse(result.data)

    console.log(data);
    dataTitle.value = data.dataTitle
    nowList.value = data.nowList
    showLoading.value = false;
    initChart(data.listData, dataTitle.value)
  })


}

function initChart(dataList, dataTitle) {
  let ortherarr = []

  for (let it of dataTitle) {
    ortherarr.push({
      name: it.name,
      type: 'line',
      data: dataList.map(item => item[it.name]),
    },)
  }
  console.log(ortherarr);
  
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
    legend: {},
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
    series: ortherarr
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