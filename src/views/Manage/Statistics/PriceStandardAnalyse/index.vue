<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" v-print="'#printMe'" :icon="MessageBox" round>打印</el-button>
    </el-card>
    <el-card class="mt-1" v-loading="showLoading" id="printMe">
      <div>
        <div class="font-bold text-center">价格标准情况分析</div>
        <table class="myTable" style="border: 1px solid black;" v-if="showData">
          <tr>
            <td rowspan="2">项目</td>
            <td colspan="3">本月</td>
            <td rowspan="2">年平均</td>
          </tr>
          <tr>
            <td>实际</td>
            <td>同比(%)</td>
            <td>环比(%)</td>
            <!-- <td>实际</td> -->
          </tr>
          <tr v-for="(el, index) in showData.dataTitle" :key="index">
            <td>{{ el.name }}</td>
            <td><span v-text="baseData[el.key].money || '--'"></span></td>
            <td><span v-text="baseData[el.key].upMonth || '--'"></span></td>
            <td><span v-text="baseData[el.key].upYear || '--'"></span></td>
            <td>{{ baseData[el.key].yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>加工费(元)</td>
            <td>{{ showData.jgData.money }}</td>
            <td>{{ showData.jgData.upMonth ? ((showData.jgData.money -
              showData.jgData.upMonth)
              / showData.jgData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.jgData.upYear ? ((showData.jgData.money -
              showData.jgData.upYear)
              / showData.jgData.upYear * 100) : '--' }}</td>
            <td>{{ showData.jgData.yearMoney || 0 }}</td>
          </tr>
          <tr>
            <td>入洗价格(元)</td>
            <td>{{ showData.rxData.money }}</td>
            <td>{{ showData.rxData.upMonth ? ((showData.rxData.money -
              showData.rxData.upMonth)
              / showData.rxData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.rxData.upYear ? ((showData.rxData.money -
              showData.rxData.upYear)
              / showData.rxData.upYear * 100) : '--' }}</td>
            <td>{{ showData.rxData.yearMoney || 0 }}</td>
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
import { GetPriceStandard, GetPriceStandardCharts } from '@/api/manage';
import moment from 'moment';
// 搜索框
const SearchList = {
  quck: [
    { type: 'monthpick', label: '', key: 'DateMonth', isclarable: false, default: moment().format("YYYY-MM") },
  ],
};
const showLoading = ref(false);
const showData = ref(null);
const baseData = ref(null);
// const titleList = ref(null);
// const yearMoneyList = ref(null);
// 搜索按钮回调事件
function search(search) {
  showLoading.value = true;
  GetPriceStandard(search.DateMonth).then((result) => {
    let data = JSON.parse(result.data)
    showData.value = data
    console.log(showData.value);

    if (data) {
      console.log(data);
      let titleList = data.dataTitle
      baseData.value = {}
      let money = JSON.parse(data.priceData.money)
      let upMonth = JSON.parse(data.priceData.upMonth)
      let upYear = JSON.parse(data.priceData.upYear)
      let yearMoneyList = data.priceData.yearMoney.map(item => {
        return JSON.parse(item);
      })
      for (let i = 0; i < titleList.length; i++) {
        console.log(titleList[i]);
        let el = titleList[i]
        if (!baseData.value[el.key])
          baseData.value[el.key] = {}
        if (money[el.key]) {
          baseData.value[el.key].money = money[el.key]
        } else {
          baseData.value[el.key].money = "--"
        }
        if (money && upMonth && money[el.key] && upMonth[el.key]) {
          baseData.value[el.key].upMonth = ((money[el.key] - upMonth[el.key]) / upMonth[el.key] * 100)
        } else {
          baseData.value[el.key].upMonth = "--"
        }
        if (money && upYear && money[el.key] && upYear[el.key]) {
          baseData.value[el.key].upYear = ((money[el.key] - upYear[el.key]) / upYear[el.key] * 100)
        } else {
          baseData.value[el.key].upYear = "--"
        }

        baseData.value[el.key].yearMoney = (yearMoneyList.reduce((accumulator, currentValue) => accumulator + currentValue[el.key], 0)) / yearMoneyList.length;
      }
    }
    showLoading.value = false;
  })

  GetPriceStandardCharts(search.DateMonth).then(res => {
    console.log("GetPriceStandardCharts", JSON.parse(res.data));
    let resData = JSON.parse(res.data)
    let data = resData.data //JSON.parse(res.data)
    let listData = [
      {}, {}, {}, {},
      {}, {}, {}, {},
      {}, {}, {}, {},
    ]
    for (let i = 0; i < data.length; i++) {
      const el = data[i];
      if (el) {
        console.log("----------", el);
        // console.log(el);

        listData[i].ProcesPrice = el.ProcesPrice || 0
        listData[i].RawCoalPrice = el.RawCoalPrice || 0
        let arr = JSON.parse(el.CoalPriceStr)
        if (arr) {
          for (let it of resData.dataTitle) {
            listData[i][it.key] = arr[it.key] || 0
          }
        } else {
          for (let it of resData.dataTitle) {
            listData[i][it.key] = 0
          }
        }
      } else {
        // console.log("-----3-----", titleList.value);
        listData[i].ProcesPrice = 0
        listData[i].RawCoalPrice = 0
        for (let it of resData.dataTitle) {
          listData[i][it.key] = 0
        }
      }
    }
    initChart(listData, resData.dataTitle)
  })
}

function initChart(dataList, dataTitle) {
  let ortherarr = []

  for (let it of dataTitle) {
    ortherarr.push({
      name: it.name,
      type: 'line',
      data: dataList.map(item => item[it.key]),
    },)
  }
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
    series: [
      {
        name: '加工费',
        type: 'line',
        data: dataList.map(item => item.ProcesPrice),
      },
      {
        name: '入洗价格',
        type: 'line',
        // yAxisIndex: 1,
        data: dataList.map(item => item.RawCoalPrice),
      },
      ...ortherarr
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