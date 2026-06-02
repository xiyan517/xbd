<template>
    <div>
        <el-card v-for="(item, index) in chartList" :key="index" class="ma-5">
            <div style="width: 100%;height:350px;" :id="'mainChart' + index">
            </div>
        </el-card>
    </div>
</template>

<script setup>
import * as echarts from 'echarts';
import { GeQualityProcessCoalEcharts } from '@/api/quality';

const chartList = ref([])

GeQualityProcessCoalEcharts().then(res => {
    let data = JSON.parse(res.data);
    chartList.value = data

    for (let i in data) {
        console.log(i)
        setTimeout(() => {
            let chartDom = document.getElementById('mainChart' + i);
            let myChart = echarts.init(chartDom);
            let option = {
                title: {
                    text: i + '成分分析'
                },
                tooltip: {
                    trigger: 'axis',
                    showContent: false
                },
                legend: {
                    data: ['灰分', '水分', '浮物', '中间物', '沉物']
                },
                xAxis: [
                    {
                        type: 'category',
                        axisTick: {
                            alignWithLabel: true
                        },
                        // prettier-ignore
                        data: data[i].map(a => `${a.DateStr} ${a.Time}`)// ['2012', '2013', '2014', '2015', '2016', '2017'] //
                    }
                ],
                yAxis: { gridIndex: 0 },
                // grid: { top: '55%' },
                series: [
                    {
                        name: '灰分',
                        type: 'line',
                        smooth: true,
                        seriesLayoutBy: 'row',
                        emphasis: { focus: 'series' },
                        data: data[i].map(a => a.Hf) //[56.5, 82.1, 88.7, 70.1, 53.4, 85.1]
                    },
                    {
                        name: '水分',
                        type: 'line',
                        smooth: true,
                        seriesLayoutBy: 'row',
                        emphasis: { focus: 'series' },
                        data: data[i].map(a => a.Sf)// [51.1, 51.4, 55.1, 53.3, 73.8, 68.7]
                    },
                    {
                        name: '浮物',
                        type: 'line',
                        smooth: true,
                        seriesLayoutBy: 'row',
                        emphasis: { focus: 'series' },
                        data: data[i].map(a => a.Fw)//[40.1, 62.2, 69.5, 36.4, 45.2, 32.5]
                    },
                    {
                        name: '中间物',
                        type: 'line',
                        smooth: true,
                        seriesLayoutBy: 'row',
                        emphasis: { focus: 'series' },
                        data: data[i].map(a => a.Zjw)//[25.2, 37.1, 41.2, 18, 33.9, 49.1]
                    },
                    {
                        name: '沉物',
                        type: 'line',
                        smooth: true,
                        seriesLayoutBy: 'row',
                        emphasis: { focus: 'series' },
                        data: data[i].map(a => a.Cw) //[220, 302, 181, 234, 210, 290]
                    },
                    {
                        name: 'Access From',
                        type: 'pie',
                        radius: '50%',
                        data: [
                            { value: 1048, name: 'Search Engine' },
                            { value: 735, name: 'Direct' },
                            { value: 580, name: 'Email' },
                            { value: 484, name: 'Union Ads' },
                            { value: 300, name: 'Video Ads' }
                        ]
                    }
                ]
            };
            myChart.on('updateAxisPointer', function (event) {
                const xAxisInfo = event.axesInfo[0];
                if (xAxisInfo) {
                    const dimension = xAxisInfo.value + 1;
                    myChart.setOption({
                        series: {
                            id: 'pie',
                            label: {
                                formatter: '{b}: {@[' + dimension + ']} ({d}%)'
                            },
                            data: [
                            { value: 1, name: 'Search Engine' },
                            { value: 735, name: 'Direct' },
                            { value: 580, name: 'Email' },
                            { value: 484, name: 'Union Ads' },
                            { value: 300, name: 'Video Ads' }
                        ]
                            
                        }
                    });
                }
            });
            option && myChart.setOption(option);
        })
    }
})



</script>

<style></style>