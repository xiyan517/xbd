<template>
    <div>
        <my-descriptions :desList="desList" :columnNum="2" />
        <div id="mainCharts" style="width: 500px;height: 500px;margin: 15px auto;"></div>
    </div>
</template>

<script setup>
import * as echarts from 'echarts';
import { MyDescriptions } from '@/components/MyDescriptions';
import moment from 'moment';

const desList = ref([
    { label: '日期', value: '', key: "Date", showtype: "tag" },
    { label: '时间', value: '', key: "Time", showtype: "tag" },
    { label: '检测产品', value: '', key: "CoalName", showtype: "text" },
    { label: '水分', value: '', key: "Sf", showtype: "text" },
    { label: '灰分', value: '', key: "Hf", showtype: "text" },
    { label: '沉物', value: '', key: "Cw", showtype: "text" },
    { label: '浮物', value: '', key: "Fw", showtype: "text" },
    { label: '中间物', value: '', key: "Zjw", showtype: "text" },
    { label: '备注', value: '', key: "Remark", showtype: "text" },
])

const rowData = ref();

// 初始化数据
const init = (row) => {
    rowData.value = Object.assign({}, row);
    for (let key in rowData.value) {
        if (key == "Date") {
            rowData.value[key] = moment(rowData.value[key]).format("YYYY-MM-DD")
        }
        let index = desList.value.findIndex((item) => item.key == key)
        if (index != -1) {
            desList.value[index].value = rowData.value[key]
        }
    }
    initCharts()
}

const initCharts = () => {
    let chartDom = document.getElementById('mainCharts');
    let myChart = echarts.init(chartDom);
    let option = {
        title: {
            text: '浮沉率占比',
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
                name: `浮沉占比`,
                type: 'pie',
                radius: '70%',
                data: [
                    { value: desList.value[3].value, name: desList.value[3].label },
                    { value: desList.value[4].value, name: desList.value[4].label },
                    { value: desList.value[5].value, name: desList.value[5].label },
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

    option && myChart.setOption(option);

}

defineExpose({
    init
})

</script>

<style></style>