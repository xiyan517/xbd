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
    http.post({
        url: "/api/CcoalAm/GetQQuantity",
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
                console.log("item",item);
                if (item.valueName == "东区普肥" || item.valueName == '西区普焦' || item.valueName == '西区普肥' || item.valueName == '西区低肥' || item.valueName == "西区1/3焦" || item.valueName == "芦岭分厂1/3焦") {
                    datalist[0].push(item.sumAmount1)
                    datalist[1].push(item.sumAmount2)
                    datalist[2].push(item.sumAmount3)
                    datalist[3].push(item.sumAmount4)
                }
            }
        } else {
            datalist = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]
        }
        console.log("---------------------------------datalist----------------------------", datalist);

        initeChart(datalist)
    });
}

const initeChart = (datalist: any) => {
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
        tooltip: {
            trigger: 'axis',
            axisPointer: {
                type: 'shadow'
            }
        },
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
        xAxis: [
            {
                type: 'category',
                axisTick: { show: false },
                data: ['东区普肥', '西区普焦', '西区普肥', '西区低肥', "西区1/3焦", "芦岭分厂1/3焦"]
            }
        ],
        yAxis: [
            {
                // max: function (value) {//取最大值向上取整为最大刻度
                //     return Math.ceil(value.max)
                // },
                type: 'value'
            }
        ],
        legend: {},
        series: [
            {
                stack: 'total',
                name: '质量过剩',
                type: 'bar',
                // barGap: 0,
                label: labelOption,
                emphasis: {
                    focus: 'series'
                },
                data: datalist[0]//[320, 332, 301, 334, 390]
            },
            {
                stack: 'total',
                name: '稳定区间下限',
                type: 'bar',
                label: labelOption,
                emphasis: {
                    focus: 'series'
                },
                data: datalist[1]//[220, 182, 191, 234, 290]
            },
            {
                stack: 'total',
                name: '稳定区间上限',
                type: 'bar',
                label: labelOption,
                emphasis: {
                    focus: 'series'
                },
                data: datalist[2]//[150, 232, 201, 154, 190]
            },
            {
                stack: 'total',
                name: '超灰',
                type: 'bar',
                label: labelOption,
                emphasis: {
                    focus: 'series'
                },
                data: datalist[3]//[98, 77, 101, 99, 40]
            }
        ]
    };
    myChart.setOption(option);
    loading.value = false
}


defineExpose({
    reload
})

</script>
<style scoped lang='less'></style>