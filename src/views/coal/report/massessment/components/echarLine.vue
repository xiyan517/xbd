<template>
    <div v-loading="loading" id="echart-line" style="width: 80vw;height: 70vh;"></div>
</template>
  
<script lang='ts' setup>
import http from '@/axios'
import * as echarts from "echarts";
import moment from 'moment';
import { onMounted, ref } from "vue";
const loading = ref(false)

const props = defineProps({
    url: {
        type: String,
        default: ""
    }
})


const reload = async (searchs: any) => {
    console.log("reload", searchs.value)
    let containFlg = searchs.value.containFlg
    // 获取时间的月份和年份
    let yearStr = searchs.value.slipDate.split("-")[0]
    let monthStr = parseInt(searchs.value.slipDate.split("-")[1])
    let datalist = [
        ["西区1/3焦"],
        ["西区低肥"],
        ["西区普肥"],
        ["西区普焦"],
        ["东区普肥"],
        ["焦煤"],
        ["普灰肥煤"],
        ["低灰肥煤"],
        ["1/3焦"],
        ["芦岭精煤"]
    ]
    let yList = ["月份"]
    for (let nowMonth = 1; nowMonth <= monthStr; nowMonth++) {
        yList.push(nowMonth + "月")
        let searchData = {
            containFlg: containFlg,
            slipDate: moment(yearStr + "-" + nowMonth).format('YYYY-MM')
        }
        await new Promise((resolve, reject) => {
            http.post({
                url: props.url,
                data: {
                    ...searchData,
                    pageIndex: 1,
                    pageSize: 15
                }
            }).then(res => {
                let resData = res.data
                let parsed = typeof resData === 'string' ? JSON.parse(resData) : resData
                let rows = parsed.Data ?? parsed.data ?? []
                for (const item of rows) {
                    if (item.name == '芦岭精煤' || item.name == "西区1/3焦" || item.name == "西区低肥" || item.name == "西区普肥" || item.name == "西区普焦" || item.name == "东区普肥"
                        || item.name == "焦煤" || item.name == "普灰肥煤" || item.name == "低灰肥煤" || item.name == "1/3焦") {
                        switch (item.name) {
                            case '西区1/3焦':
                                datalist[0].push(item.monthMoisture)
                                break;
                            case '西区低肥':
                                datalist[1].push(item.monthMoisture)
                                break;
                            case '西区普焦':
                                datalist[2].push(item.monthMoisture)
                                break;
                            case '西区普肥':
                                datalist[3].push(item.monthMoisture)
                                break;
                            case '东区普肥':
                                datalist[4].push(item.monthMoisture)
                                break;
                            case '焦煤':
                                datalist[5].push(item.monthMoisture)
                                break;
                            case '普灰肥煤':
                                datalist[6].push(item.monthMoisture)
                                break;
                            case '低灰肥煤':
                                datalist[7].push(item.monthMoisture)
                                break;
                            case '1/3焦':
                                datalist[8].push(item.monthMoisture)
                                break;
                            case '芦岭精煤':
                                datalist[9].push(item.monthMoisture)
                                break;
                            default:
                                break;
                        }
                    }
                }
                resolve(true)
            })
        })
    }
    console.log("yList", yList)
    console.log("datalist", datalist)
    initeChart(datalist, yList)
}


const initeChart = (datalist: any, yList: any) => {
    let source = [yList]
    let series = []
    for (let item of datalist) {
        if (item.length > 1) {
            source.push(item)
            series.push({
                type: 'line',
                smooth: true,
                seriesLayoutBy: 'row',
                emphasis: { focus: 'series' }
            })
        }

    }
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
            source: source
        },
        legend: {},
        tooltip: {
            trigger: 'axis',
            showContent: true
        },
        xAxis: { type: 'category' },
        yAxis: { gridIndex: 0, min: 8, max: 13, interval: 0.5},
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
        series: series
    };
    myChart.setOption(option);
    loading.value = false
}


defineExpose({
    reload
})

</script>
<style scoped lang='less'></style>