<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
            <el-button class="ml-1" type="primary" v-print="'#printMe'" :icon="MessageBox" round>打印</el-button>
        </el-card>
        <el-card class="mt-1" v-loading="showLoading" id="printMe">
            <div>
                <div class="font-bold text-center">经营指标情况分析</div>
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
                        <td>入洗量(吨)</td>
                        <td>{{ showData.rxData.plan }}</td>
                        <td>{{ showData.rxData.practical }}</td>
                        <td>{{ (showData.rxData.practical - showData.rxData.plan) }}</td>
                        <td>{{ showData.rxData.upMonth ? ((showData.rxData.practical - showData.rxData.upMonth)
                            / showData.rxData.upMonth * 100) : '--' }}</td>
                        <td>{{ showData.rxData.upYear ? ((showData.rxData.practical - showData.rxData.upYear)
                            / showData.rxData.upYear * 100) : '--' }}</td>
                        <td>{{ showData.rxData.yearPlan || 0 }}</td>
                        <td>{{ showData.rxData.yearPractical || 0 }}</td>
                        <td>{{ ((showData.rxData.yearPractical || 0) - (showData.rxData.yearPlan || 0)) }}</td>
                    </tr>
                    <tr>
                        <td>加工费(元/吨)</td>
                        <td>{{ showData.jgData.plan }}</td>
                        <td>{{ showData.jgData.practical }}</td>
                        <td>{{ (showData.jgData.practical - showData.jgData.plan) }}</td>
                        <td>{{ showData.jgData.upMonth ? ((showData.jgData.practical - showData.jgData.upMonth)
                            / showData.jgData.upMonth * 100) : '--' }}</td>
                        <td>{{ showData.jgData.upYear ? ((showData.jgData.practical - showData.jgData.upYear)
                            / showData.jgData.upYear * 100) : '--' }}</td>
                        <td>{{ showData.jgData.yearPlan || 0 }}</td>
                        <td>{{ showData.jgData.yearPractical || 0 }}</td>
                        <td>{{ ((showData.jgData.yearPractical || 0) - (showData.jgData.yearPlan || 0)) }}</td>
                    </tr>
                    <tr>
                        <td>利润(元)</td>
                        <td>{{ showData.lrData.plan }}</td>
                        <td>{{ showData.lrData.practical }}</td>
                        <td>{{ (showData.lrData.practical - showData.lrData.plan) }}</td>
                        <td>{{ showData.lrData.upMonth ? ((showData.lrData.practical - showData.lrData.upMonth)
                            / showData.lrData.upMonth * 100) : '--' }}</td>
                        <td>{{ showData.lrData.upYear ? ((showData.lrData.practical - showData.lrData.upYear)
                            / showData.lrData.upYear * 100) : '--' }}</td>
                        <td>{{ showData.lrData.yearPlan || 0 }}</td>
                        <td>{{ showData.lrData.yearPractical || 0 }}</td>
                        <td>{{ ((showData.lrData.yearPractical || 0) - (showData.lrData.yearPlan || 0)) }}</td>
                    </tr>
                    <tr>
                        <td>销售成本(元)</td>
                        <td colspan="3">{{ showData.xsData.salesRevenue }}</td>
                        <td>{{ showData.xsData.upMonth ? ((showData.xsData.salesRevenue -
                            showData.xsData.upMonth)
                            / showData.xsData.upMonth * 100) : '--' }}</td>
                        <td>{{ showData.xsData.upYear ? ((showData.xsData.salesRevenue - showData.xsData.upYear)
                            / showData.xsData.upYear * 100) : '--' }}</td>
                        <td colspan="3">{{ showData.xsData.yearSalesRevenue }}</td>
                    </tr>
                    <tr>
                        <td>降低措施</td>
                        <td colspan="8">{{ showData.csData }}</td>
                    </tr>
                </table>
                <el-empty description="本月未录入相关数据" style="height: 35vh;" v-else/>
            </div>
            <div id="main" class="mt-5" style="height: 35vh;"></div>
        </el-card>
    </div>
</template>

<script setup>
import { ElEmpty } from 'element-plus';
import { MessageBox } from '@element-plus/icons-vue';
import * as echarts from 'echarts';
import { GetTargetAnalyse, GetTargetAnalyseCharts } from '@/api/manage';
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
    GetTargetAnalyse(data.DateMonth).then((result) => {
        // console.log("GetTargetAnalyse", result);
        showData.value = JSON.parse(result.data);
        // console.log(showData.value);
        showLoading.value = false;
    })

    GetTargetAnalyseCharts(data.DateMonth).then(res => {
        console.log("GetTargetAnalyseCharts", res);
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
            data: ['入洗量', '加工费', '利润', '销售成本']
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
                name: '入洗量',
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
                name: '加工费',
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
                    formatter: '{value} (元/吨)'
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
                name: '销售成本',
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
                name: '入洗量',
                type: 'line',
                data: dataList.rxData
            },
            {
                name: '加工费',
                type: 'line',
                yAxisIndex: 1,
                data: dataList.jgData
            },
            {
                name: '利润',
                type: 'line',
                yAxisIndex: 2,
                data: dataList.lrData
            },
            {
                name: '销售成本',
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