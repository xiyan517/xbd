<template>
    <div>
        <el-card>
            <div class="flex">
                <el-radio-group v-model="RadioDate" aria-label="size control" @change="changeDate">
                    <el-radio-button value="今天">今天</el-radio-button>
                    <el-radio-button value="昨天">昨天</el-radio-button>
                    <el-radio-button value="本周">本周</el-radio-button>
                    <el-radio-button value="本月">本月</el-radio-button>
                    <el-radio-button value="本年">本年</el-radio-button>
                </el-radio-group>
                <div class="ml-2">
                    <el-date-picker
v-model="SearchData" type="daterange" unlink-panels value-format="YYYY-MM-DD"
                        format="YYYY-MM-DD" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" />
                    <el-button type="primary" class="ml-2" :icon="Refresh" @click="RefreshSearch">刷新</el-button>
                </div>
            </div>
        </el-card>
        <el-card class="mt-1">
            <el-row :gutter="20">
                <el-col :span="12">
                    <div class="flex">
                        <el-card class="flex-1 m-2">
                            <template #header>
                                <div class="card-header font-bold">
                                    报警总数 <span class="color-red m-1" v-text="AlarmCount"></span>条
                                </div>
                            </template>
                            <div class="flex">
                                <div class="flex-1">集控报警<span
class="color-blue font-bold m-1"
                                        v-text="AlarmData.jk || 0"></span>条
                                </div>
                                <div class="flex-1">测温测振<span
class="color-blue font-bold m-1"
                                        v-text="AlarmData.zw || 0"></span>条
                                </div>
                            </div>
                            <div class="flex  mt-2">
                                <div class="flex-1">智能视频<span
class="color-blue font-bold m-1"
                                        v-text="AlarmData.sp || 0"></span>条
                                </div>
                                <div class="flex-1">其他报警<span
class="color-blue font-bold m-1"
                                        v-text="AlarmData.qt || 0"></span>条
                                </div>
                            </div>
                        </el-card>
                        <el-card class="flex-1  m-2">
                            <template #header>
                                <div class="card-header font-bold">
                                    <span>报警等级</span>
                                </div>
                            </template>
                            <div class="flex">
                                <div class="flex-1">一级报警<span
class="color-blue font-bold m-1"
                                        v-text="AlarmLvData.bj1 || 0"></span>条
                                </div>
                                <div class="flex-1">二级报警<span
class="color-blue font-bold m-1"
                                        v-text="AlarmLvData.bj2 || 0"></span>条
                                </div>
                            </div>
                            <div class="flex  mt-2">
                                <div class="flex-1">三级报警<span
class="color-blue font-bold m-1"
                                        v-text="AlarmLvData.bj3 || 0"></span>条
                                </div>
                                <div class="flex-1">四级报警<span
class="color-blue font-bold m-1"
                                        v-text="AlarmLvData.bj4 || 0"></span>条
                                </div>
                            </div>
                        </el-card>
                    </div>
                    <div id="alarmChartPid" style="width: 100%;height: 58vh;" class="p8"></div>
                </el-col>
                <el-col :span="12">
                    <el-card>
                        <TablePage ref="tablepage" :tableParams="tableParams" />
                    </el-card>
                </el-col>
            </el-row>
        </el-card>
    </div>
</template>
<script setup>
import * as echarts from 'echarts';
import { ElRadioGroup, ElRadioButton, ElRow, ElCol } from 'element-plus';
import { GetSafetyAlarmWorkplace } from '@/api/safety';
import { Refresh } from '@element-plus/icons-vue';

import moment from 'moment';
const AlarmCount = ref(0)
const AlarmData = ref({
    jk: 0,
    zw: 0,
    sp: 0,
    qt: 0
})
const AlarmLvData = ref({ bj1: 0, bj2: 0, bj3: 0, bj4: 0 })
const RadioDate = ref('今天');
const SearchData = ref([moment().format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]);
const changeDate = (val) => {
    console.log(val);
    if (val == "今天") {
        SearchData.value = [moment().format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]
    } else if (val == "昨天") {
        SearchData.value = [moment().subtract(1, "day").format('YYYY-MM-DD'), moment().subtract(1, "day").format('YYYY-MM-DD')]
    } else if (val == "本周") {
        SearchData.value = [moment().startOf('week').add(1, "day").format('YYYY-MM-DD'), moment().endOf('week').add(1, "day").format('YYYY-MM-DD')]
    } else if (val == "本月") {
        SearchData.value = [moment().startOf('month').format('YYYY-MM-DD'), moment().endOf('month').format('YYYY-MM-DD')]
    } else if (val == "本年") {
        SearchData.value = [moment().startOf('year').format('YYYY-MM-DD'), moment().endOf('year').format('YYYY-MM-DD')]
    }
    RefreshSearch()
};

const tablepage = ref();
// table-page
const tableParams = ref({
    url: '/api/Safety/GetSafetyAlarmPage',
    listQuery: { Content: "", Detail: "", DateRange: [moment().format("YYYY-MM-DD"), moment().format("YYYY-MM-DD")] },
    toolbar: [],
    columns: [
        { name: '报警等级', key: 'AlarmLv', width: '' },
        { name: '报警类型', key: 'AlarmType', width: '' },
        { name: '内容', key: 'Content', width: '' },
        { name: '详情', key: 'Detail', width: '' },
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
        { name: '时长', key: 'Duration', width: '' },
        { name: '备注', key: 'Remark', width: '' },
    ],
});

// 刷新数据
const RefreshSearch = () => {
    // console.log(SearchData.value);
    tableParams.value.listQuery = { Content: "", Detail: "", DateRange: SearchData.value }
    GetSafetyAlarmWorkplace(SearchData.value[0], SearchData.value[1]).then(res => {
        console.log("GetSafetyAlarmWorkplace", res);
        if (res.code == 200) {
            let data = JSON.parse(res.data)
            AlarmCount.value = data.total
            AlarmData.value = data.alarmData
            AlarmLvData.value = data.alarmLvData
            initAlarmChartPid()
        }
    })
    reloadTable()
};
// 刷新页面
const reloadTable = () => {
    nextTick(() => {
        tablepage.value.reloadTable();
    });
};
const initAlarmChartPid = () => {
    const myChart = echarts.init(document.getElementById('alarmChartPid'));
    const option = {
        title: {
            text: '报警总数',
            subtext: AlarmCount.value + '条',
            left: 'center'
        },
        tooltip: {
            trigger: 'item'
        },
        legend: {
            orient: 'vertical',
            left: 'left'
        },
        series: [
            {
                name: '报警类型',
                type: 'pie',
                radius: '50%',
                data: [
                    { value: AlarmData.value.jk, name: '集控报警' },
                    { value: AlarmData.value.zw, name: '测温测振' },
                    { value: AlarmData.value.sp, name: '智能视频' },
                    { value: AlarmData.value.qt, name: '其他报警' },
                ],
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowOffsetX: 0,
                        shadowColor: 'rgba(0, 0, 0, 0.5)'
                    }
                }
            }
        ]
    };
    myChart.setOption(option);
}
onMounted(() => {
    RefreshSearch()
})
</script>
<style></style>