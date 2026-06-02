<template>
    <div v-loading="loading" id="echart-line" style="width: 80vw;height: 70vh;"></div>
</template>
  
<script lang='ts' setup>
import http from '@/axios'
import * as echarts from "echarts";
import { onMounted, ref } from "vue";
const loading = ref(false)

const reload = (searchs: any) => {
    console.log("reload", searchs.value)
    let datalist = [[], [], [], []] as any
    let allData = [] as any
    http.post({
        url: "/api/CcoalAm/GetPassRates",
        data: {
            ...searchs.value,
            pageIndex: 1,
            pageSize: 15
        }
    }).then(res => {
        console.log("reloadLine", res)
        let resData = res.data
        let parsed = typeof resData === 'string' ? JSON.parse(resData) : resData
        let jsonList = parsed.Data ?? parsed.data ?? []
        if (jsonList.length > 0) {
            for (const item of jsonList) {
                console.log(item);
                if (item.valueName == "全厂合计" || item.valueName == "东区普肥" || item.valueName == '西区普焦' || item.valueName == '西区普肥' || item.valueName == '西区低肥' || item.valueName == "西区1/3焦" || item.valueName == "芦岭分厂1/3焦") {
                    datalist[0].push(item.rate1)
                    datalist[1].push(item.rate2)
                    datalist[2].push(item.rate3)
                    datalist[3].push(item.rate4)
                }
            }
        } else {
            datalist = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]
        }
        initeChart(datalist, allData)
    });
}

const initeChart = (datalist: any, allData: any) => {
    console.log("inineChart")
    loading.value = true
    var chartDom = document.getElementById("echart-line")!;
    var myChart = echarts.init(chartDom);
    let labelOption = {
        show: false,
        rotate: 90,
        align: "left",
        verticalAlign: "middle",
        position: "insideBottom",
        distance: 15,
        formatter: '{c}  {name|{a}}',
        fontSize: 16,
        rich: {
            name: {}
        }
    };
    let option = {
        dataset: {
            source: [
                ['煤种', '东区普肥', '西区普焦', '西区普肥', '西区低肥', '西区1/3焦', '芦岭分厂1/3焦', '全部'],
                ["质量过剩", ...datalist[0]],
                ["稳定区间下限", ...datalist[1]],
                ["稳定区间上限", ...datalist[2]],
                ["超灰", ...datalist[3]],
            ]
        },
        legend: {},
        tooltip: {
            trigger: 'axis',
            showContent: false
        },
        xAxis: { type: 'category' },
        yAxis: { gridIndex: 0 },
        grid: { top: '55%' },
        toolbox: {
            show: true,
            orient: 'vertical',
            left: 'right',
            top: 'center',
            feature: {
                mark: { show: true },
                dataView: { show: true, readOnly: false },
                magicType: { show: true, type: ['line', 'bar', 'stack'] },
                restore: { show: true },
                saveAsImage: { show: true }
            }
        },
        series: [
            {
                type: 'bar',
                smooth: true,
                seriesLayoutBy: 'row',
                emphasis: { focus: 'series' }
            },
            {
                type: 'bar',
                smooth: true,
                seriesLayoutBy: 'row',
                emphasis: { focus: 'series' }
            },
            {
                type: 'bar',
                smooth: true,
                seriesLayoutBy: 'row',
                emphasis: { focus: 'series' }
            },
            {
                type: 'bar',
                smooth: true,
                seriesLayoutBy: 'row',
                label: labelOption,
                emphasis: { focus: 'series' }
            },
            {
                type: 'pie',
                id: 'pie',
                radius: '30%',
                center: ['50%', '25%'],
                emphasis: {
                    focus: 'self'
                },
                label: {
                    formatter: '{b}: {@全部} ({d}%)'
                },
                encode: {
                    itemName: '煤种',
                    value: '全部',
                    tooltip: '全部'
                }
            }
        ]
    };
    myChart.on('updateAxisPointer', function (event: any) {
        const xAxisInfo = event.axesInfo[0];
        if (xAxisInfo) {
            const dimension = xAxisInfo.value + 1;
            console.log("1234", dimension);
            myChart.setOption({
                series: {
                    id: 'pie',
                    label: {
                        formatter: '{b}: {@[' + dimension + ']} ({d}%)'
                    },
                    encode: {
                        value: dimension,
                        tooltip: dimension
                    }
                }
            });
        }
    });
    myChart.setOption(option);
    loading.value = false
}


defineExpose({
    reload
})

</script>
<style scoped lang='less'></style>