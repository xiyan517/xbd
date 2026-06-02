<template>
    <div class="app-container">
        <div class="search-container" style="padding: 15px;">
            <search-box :searchList="SearchItems" @search="handleFilter" />
        </div>
        <el-card shadow="never" class="align-center">
            <template #header>
                <el-button type="success" @click="handleExportExcel('', 'Sheet1')">
                    <el-icon class="mr-1"><Download /></el-icon>
                    导出
                </el-button>
            </template>
            <!-- <p style="text-align: center">{{ formattedDate }}精煤合格量统计表</p> -->
            <table-page :tableParams="tableParams" id="my-table" ref="tablepageRef" />
        </el-card>
        <el-card shadow="never" class="align-center">
            <echar-line ref="echarLineRef" style="padding-top: 50px;" />
        </el-card>
    </div>
</template>


<script lang='ts' setup>
import echarLine from './components/echarLine.vue';
import moment from 'moment';
import * as XLSX from 'xlsx'
import { Download } from '@element-plus/icons-vue'
const tablepageRef = ref()
const echarLineRef = ref()
var exportList = ref([]) as any
// 导出 导出的表格名称 Excel第一个sheet的名称
function handleExportExcel(filename: string, ws_name: string) {
    console.log("handleExportExcel");
    exportList.value = tablepageRef.value.getTableDataByFa()
    let excelTitle = tableParams.value.columns[0].name + ".xlsx"
    let list = [
        [tableParams.value.columns[0].name, "", "", "", "", ""],
        ["煤种", "数量(吨)", "合格量", "", "", "不合格量"],
        ["", "", "质量过剩-0.5元", "稳定区间+0.05", "稳定区间+0.6元", "超灰-1元"],
    ]
    for (let index = 0; index < exportList.value.length; index++) {
        const element = exportList.value[index];
        console.log(element);
        list.push([element.valueName, element.sumAmount, element.sumAmount1, element.sumAmount2, element.sumAmount3, element.sumAmount4])
    }
    console.log("list", list);

    const wb = XLSX.utils.book_new(); // 创建一个工作簿对象：

    const ws = XLSX.utils.aoa_to_sheet(list);
    ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }, // A1:F1 合并
        { s: { r: 1, c: 0 }, e: { r: 2, c: 0 } }, // A2:A3 合并
        { s: { r: 1, c: 1 }, e: { r: 2, c: 1 } }, // B2:B3 合并
        { s: { r: 1, c: 2 }, e: { r: 1, c: 4 } }, // C2:E2 合并
    ];
    XLSX.utils.book_append_sheet(wb, ws, ws_name); // 将数据添加到工作薄
    XLSX.writeFile(wb, excelTitle); // 导出Excel
};
const SearchItems = {
    quck: [
        { label: '日期', key: 'slipDate', type: 'monthpick', default: moment().format("YYYY-MM") },
    ],
    // more: []
}

const tableParams = ref({
    listQuery: { slipDate: moment().format("YYYY-MM") },
    url: '/api/CcoalAm/GetQQuantity',
    rowNumber: false,
    pagination: false,
    toolbar: [],
    columns: [
        {
            name: '',
            width: '',
            children: [
                { name: '煤种', key: "valueName", width: '' },
                { name: '数量(吨)', key: "sumAmount", width: '' },
                {
                    name: '合格量',
                    align: 'center',
                    children: [
                        { name: '质量过剩', key: "sumAmount1", width: '' },
                        { name: '稳定区间下限', key: "sumAmount2", width: '' },
                        { name: '稳定区间上限', key: "sumAmount3", width: '' }
                    ]
                },
                {
                    name: '不合格量',
                    align: 'center',
                    children: [
                        { name: '超灰', key: "sumAmount4", width: '' }
                    ]
                }
            ]
        }
    ]
})



const formattedDate = ref(moment(tableParams.value.listQuery.slipDate).format('YYYY年M月份'))

// 搜索
function handleFilter(searchs: any) {
    tableParams.value.listQuery = searchs
    // 把子组件的页数归1
    nextTick(() => {
        formattedDate.value = moment(tableParams.value.listQuery.slipDate).format('YYYY年M月份')
        tableParams.value.columns[0].name = formattedDate.value + '精煤合格量统计表'
        tablepageRef.value.reloadTable()
        echarLineRef.value.reload(searchs)
    })
}

</script>
<style>
.align-center .cell {
    text-align: center;
}
</style>