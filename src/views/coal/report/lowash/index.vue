<template>
    <div class="app-container">
        <div class="search-container" style="padding: 15px;">
            <search-box :searchList="SearchItems" @search="handleFilter" />
        </div>

        <el-card shadow="never">
            <template #header>
                <el-button type="success" @click="handleExportExcel">
                    <el-icon class="mr-1"><Download /></el-icon>
                    导出
                </el-button>
            </template>
            <table-page :tableParams="tableParams" ref="tablepageRef" />
        </el-card>

       

    </div>
</template>

<script lang='ts' setup>
import * as XLSX from 'xlsx'
import moment from 'moment';
import { ElMessage } from 'element-plus';
import { Download } from '@element-plus/icons-vue'
const tablepageRef = ref()
const SearchItems = {
    quck: [
        { label: '品种', key: 'variety', type: 'input' },
        { label: '规格', key: 'standard', type: 'input' },
        { label: '批次', key: 'batchno', type: 'input' },
        { label: '发运日期', key: 'slipDate', type: 'monthpick', default: moment().format("YYYY-MM") },
    ],
    // more: []
}
const tableParams = ref({
    listQuery: { variety: "", standard: "", batchno: "", slipDate: moment().format("YYYY-MM") },
    url: '/api/CcoalAm/GetLowAshes',
    toolbar: [],
    currentPage: 1,
    columns: [
        { name: '发运日期', key: 'shipDate', width: '180' },
        { name: '批次', key: 'batchno', width: '120' },
        { name: '品种', key: 'variety', width: '' },
        { name: '规格', key: 'standard', width: '' },
        { name: '收货人', key: 'consignee', width: '150' },
        { name: '折前量', key: 'bamount', width: '' },
        { name: '折后量', key: 'eamount', width: '' },
        { name: '车数', key: 'batchCount', width: '' },
        { name: '灰分(Ad)', key: 'ad', width: '' },
        { name: '全水分(Mt)', key: 'mt', width: '120' },
    ]
})

// 导出
function handleExportExcel() {
    console.log("handleExportExcel");
    let columnsLab = tableParams.value.columns
    ExportExcel("精煤低灰统计表", columnsLab)
}

// 导出excel
const ExportExcel = (excelName: any, columnsLab: any) => {
    let tableDom = tablepageRef.value as any
    let DataArr = tableDom.getTableDataByFa()
    if (DataArr.length > 0) {
        let PrintData = []
        let DataLabs = []
        for (let i = 0; i < columnsLab.length; i++) {
            let el = columnsLab[i]
            DataLabs.push(el.name)
        }
        PrintData.push(DataLabs)
        let filename = excelName + '.xlsx'
        for (let index = 0; index < DataArr.length; index++) {
            let el = DataArr[index]
            let item = []
            for (let j = 0; j < columnsLab.length; j++) {
                let columnStr = columnsLab[j]
                item.push(el[columnStr.key])
            }
            PrintData.push(item)
        }

        // Excel第一个sheet的名称
        const wsname = 'Sheet1'
        const wb = XLSX.utils.book_new()
        const ws = XLSX.utils.aoa_to_sheet(PrintData)
        XLSX.utils.book_append_sheet(wb, ws, wsname) // 将数据添加到工作薄
        XLSX.writeFile(wb, filename) // 导出Excel
    } else {
        ElMessage.error({
            message: '无数据导出',
            center: true
        })
    }
}


// 搜索
function handleFilter(searchs: any) {
    tableParams.value.listQuery = searchs
    // 把子组件的页数归1
    tableParams.value.currentPage = 1
    nextTick(() => {
        // 刷新子组件的table
        tablepageRef.value.reloadTable()
    })
}
</script>
<style scoped lang='less'></style>