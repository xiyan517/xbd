<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" v-print="'#printMe'" :icon="MessageBox" round>打印</el-button>
    </el-card>
    <el-card class="mt-1" v-loading="showLoading" id="printMe">
      <div>
        <div class="font-bold text-center">外购指标情况分析</div>
        <table class="myTable" style="border: 1px solid black;" v-if="showData">
          <tr>
            <td rowspan="2">项目</td>
            <td colspan="5">本月</td>
            <td colspan="3">累计</td>
          </tr>
          <tr>
            <td>计划</td>
            <td>实际</td>
            <td>实际比计划</td>
            <td>同比(%)</td>
            <td>环比(%)</td>
            <td>计划</td>
            <td>实际</td>
            <td>实际比计划</td>
          </tr>
          <tr>
            <td>原煤量(吨)</td>
            <td>{{ showData.ymData.plan }}</td>
            <td>{{ showData.ymData.practical }}</td>
            <td>{{ (showData.ymData.practical - showData.ymData.plan) }}</td>
            <td>{{ showData.ymData.upMonth ? ((showData.ymData.practical - showData.ymData.upMonth)
              / showData.ymData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.ymData.upYear ? ((showData.ymData.practical - showData.ymData.upYear)
              / showData.ymData.upYear * 100) : '--' }}</td>
            <td>{{ showData.ymData.yearPlan || 0 }}</td>
            <td>{{ showData.ymData.yearPractical || 0 }}</td>
            <td>{{ ((showData.ymData.yearPractical || 0) - (showData.ymData.yearPlan || 0)) }}</td>
          </tr>
          <tr>
            <td>精煤量(吨)</td>
            <td>{{ showData.jmData.plan }}</td>
            <td>{{ showData.jmData.practical }}</td>
            <td>{{ (showData.jmData.practical - showData.jmData.plan) }}</td>
            <td>{{ showData.jmData.upMonth ? ((showData.jmData.practical - showData.jmData.upMonth)
              / showData.jmData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.jmData.upYear ? ((showData.jmData.practical - showData.jmData.upYear)
              / showData.jmData.upYear * 100) : '--' }}</td>
            <td>{{ showData.jmData.yearPlan || 0 }}</td>
            <td>{{ showData.jmData.yearPractical || 0 }}</td>
            <td>{{ ((showData.jmData.yearPractical || 0) - (showData.jmData.yearPlan || 0)) }}</td>
          </tr>
          <tr>
            <td>利润(元)</td>
            <td colspan="3">{{ showData.lrData.profit }}</td>
            <td>{{ showData.lrData.upMonth ? ((showData.lrData.profit -
              showData.lrData.upMonth)
              / showData.lrData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.lrData.upYear ? ((showData.lrData.profit - showData.lrData.upYear)
              / showData.lrData.upYear * 100) : '--' }}</td>
            <td colspan="3">{{ showData.lrData.yearProfit }}</td>
          </tr>
          <tr>
            <td>销售收入(元)</td>
            <td colspan="3">{{ showData.xsData.saleMoney }}</td>
            <td>{{ showData.xsData.upMonth ? ((showData.xsData.saleMoney -
              showData.xsData.upMonth)
              / showData.xsData.upMonth * 100) : '--' }}</td>
            <td>{{ showData.xsData.upYear ? ((showData.xsData.saleMoney - showData.xsData.upYear)
              / showData.xsData.upYear * 100) : '--' }}</td>
            <td colspan="3">{{ showData.xsData.yearSaleMoney }}</td>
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
import { GetOutsourceAnalyse, GetOutsourceAnalyseCharts } from '@/api/manage';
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
  GetOutsourceAnalyse(data.DateMonth).then((result) => {
    showData.value = JSON.parse(result.data);
    showLoading.value = false;
  })

  GetOutsourceAnalyseCharts(data.DateMonth).then(res => {
    initChart(JSON.parse(res.data))
  })
}

function initChart(dataList) {
  let chartDom = document.getElementById('main');
  let myChart = echarts.init(chartDom);
  let option;

  const colors = ['#5470C6', '#91CC75', '#EE6666', "#fac858"];
  option = {
    color: colors,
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
      data: ['原煤量', '精煤量', '利润', '销售收入']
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
    yAxis: [
      {
        type: 'value',
        name: '原煤量',
        position: 'right',
        alignTicks: true,
        axisLine: {
          show: true,
          lineStyle: {
            color: colors[0]
          }
        },
        axisLabel: {
          formatter: '{value} (吨)'
        }
      },
      {
        type: 'value',
        name: '精煤量',
        position: 'right',
        alignTicks: true,
        offset: 80,
        axisLine: {
          show: true,
          lineStyle: {
            color: colors[1]
          }
        },
        axisLabel: {
          formatter: '{value} (吨)'
        }
      },
      {
        type: 'value',
        name: '利润',
        position: 'left',
        alignTicks: true,
        offset: 80,
        axisLine: {
          show: true,
          lineStyle: {
            color: colors[2]
          }
        },
        axisLabel: {
          formatter: '{value} (元)'
        }
      }
      , {
        type: 'value',
        name: '销售收入',
        position: 'left',
        alignTicks: true,
        axisLine: {
          show: true,
          lineStyle: {
            color: colors[3]
          }
        },
        axisLabel: {
          formatter: '{value} (元)'
        }
      }
    ],
    series: [
      {
        name: '原煤量',
        type: 'line',
        data: dataList.ymData
      },
      {
        name: '精煤量',
        type: 'line',
        yAxisIndex: 1,
        data: dataList.jmData
      },
      {
        name: '利润',
        type: 'line',
        yAxisIndex: 2,
        data: dataList.lrData
      },
      {
        name: '销售收入',
        type: 'line',
        yAxisIndex: 3,
        data: dataList.xsData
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