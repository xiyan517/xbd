<template>
    <div class="app-container">
        <div class="search-container" style="padding: 15px;">
            <search-box :searchList="SearchItems" @search="handleFilter" ref="searchBoxRef" />
        </div>
        <el-tabs type="border-card" v-model="tabName" @tab-click="handleClick">
            <el-tab-pane label="全厂考核水分" name="first">
                <el-card shadow="never" v-if="tabName == 'first'">
                    <template #header>
                        <el-button type="success"
                            @click="handleExportExcel('精煤水分考核统计表.xlsx', 'Sheet1')"><el-icon class="mr-1"><Download /></el-icon>导出</el-button>
                    </template>
                    <!-- <show-data-detail v-if="showDataDetailVisible" ref="showDataDetailRef" :url="'/api/CcoalAm/GetMoistures?slipDate='+formattedDate2" columnSize="5" showKey="moistureValue"
                lable="moistureName" title="考核水分" style="margin-bottom: 15px;" />  -->
                    <show-data-detail ref="showDataDetailRef" :url="`/api/CcoalAm/GetMoistures?slipDate=${formattedDate2}`"
                        columnSize="5" showKey="moistureValue" lable="moistureName" title="考核水分"
                        style="margin-bottom: 15px;" />
                    <table-page :tableParams="tableParams" ref="tablepageRef" />
                </el-card>
                <el-card shadow="never" class="align-center" v-if="tabName == 'first'">
                    <echar-line ref="echarLineRef" :url="'/api/CcoalAm/GetMAssessments'" style="padding-top: 50px;" />
                </el-card>
            </el-tab-pane>
            <el-tab-pane label="分区考核水分" name="second">
                <el-card shadow="never" v-if="tabName == 'second'">
                    <template #header>
                        <el-button type="success"
                            @click="handleExportExcel('精煤水分考核统计表.xlsx', 'Sheet1')"><el-icon class="mr-1"><Download /></el-icon>导出</el-button>
                    </template>
                    <!-- <show-data-detail v-if="showDataDetailVisible" ref="showDataDetailRef" :url="'/api/CcoalAm/GetMoistures?slipDate='+formattedDate2" columnSize="5" showKey="moistureValue"
                lable="moistureName" title="考核水分" style="margin-bottom: 15px;" />  -->
                    <show-data-detail ref="showDataDetailRef" :url="`/api/CcoalAm/GetMoistures?slipDate=${formattedDate2}`"
                        columnSize="5" showKey="moistureValue" lable="moistureName" title="考核水分"
                        style="margin-bottom: 15px;" />
                    <table-page :tableParams="tableParams2" ref="tablepageRef2" />
                </el-card>
                <el-card shadow="never" class="align-center" v-if="tabName == 'second'">
                    <echar-line ref="echarLineRef2" :url="'/api/CcoalAm/GetMAssessments_Area'" style="padding-top: 50px;" />
                </el-card>
            </el-tab-pane>
        </el-tabs>

    </div>
</template>

<script lang='ts' setup>
import * as XLSX from 'xlsx'
import echarLine from './components/echarLine.vue';
import moment from 'moment';
import { Download } from '@element-plus/icons-vue'

const echarLineRef = ref()
const echarLineRef2 = ref()
const tabName = ref('first')
const showDataDetailRef = ref()
const tablepageRef = ref()
const tablepageRef2 = ref()
const SearchItems = {
    quck: [
        { label: '日期', key: 'slipDate', type: 'monthpick', default: moment().format("YYYY-MM") },
        { label: '', key: 'containFlg', type: 'select', options: [{ label: "不包含芦岭厂", value: "0" }, { label: "包含芦岭厂", value: "1" }], default: "0" }
    ],
    // more: []
}
const tableParams = ref({
    listQuery: { slipDate: moment().format("YYYY-MM"), containFlg: "0" },
    url: '/api/CcoalAm/GetMAssessments',
    rowNumber: false,
    singleSelect: true,
    pagination: false,
    toolbar: [],
    currentPage: 1,
    columns: [
        {
            name: '',
            width: '',
            children: [
                {
                    name: '月份',
                    width: '',
                    children:
                        [
                            { name: '精煤产品', key: 'name', width: '' },
                        ]
                },
                {
                    name: '',
                    width: '',
                    children:
                        [
                            { name: '折前量', key: 'monthTotal', width: '' },
                            { name: '水分', key: 'monthMoisture', width: '' }
                        ]
                },
                {
                    name: '累计',
                    width: '',
                    children:
                        [
                            { name: '折前量', key: 'yearTotal', width: '' },
                            { name: '水分', key: 'yearMoisture', width: '' }
                        ]
                }

            ]
        }
    ]
})

const tableParams2 = ref({
    listQuery: { slipDate: moment().format("YYYY-MM"), containFlg: "0" },
    url: '/api/CcoalAm/GetMAssessments_Area',
    rowNumber: false,
    singleSelect: true,
    pagination: false,
    toolbar: [],
    currentPage: 1,
    columns: [
        {
            name: '',
            width: '',
            children: [
                {
                    name: '月份',
                    width: '',
                    children:
                        [
                            { name: '精煤产品', key: 'name', width: '' },
                        ]
                },
                {
                    name: '',
                    width: '',
                    children:
                        [
                            { name: '折前量', key: 'monthTotal', width: '' },
                            { name: '水分', key: 'monthMoisture', width: '' }
                        ]
                },
                {
                    name: '累计',
                    width: '',
                    children:
                        [
                            { name: '折前量', key: 'yearTotal', width: '' },
                            { name: '水分', key: 'yearMoisture', width: '' }
                        ]
                }

            ]
        }
    ]
})

const searchBoxRef = ref()
var exportList = ref([]) as any
// const showDataDetailVisible = ref(false)

const handleClick = (tab: any, event: Event) => {
    console.log(tab.paneName)
    tabName.value = tab.paneName
    handleFilter(toRef(tableParams.value.listQuery))
}


// 导出
function handleExportExcel(filename: string, ws_name: string) {
    console.log("handleExportExcel");
    if (tabName.value == 'first') {
        exportList.value = tablepageRef.value.getTableDataByFa()
    } else if (tabName.value == 'second') {
        exportList.value = tablepageRef2.value.getTableDataByFa()
    }
    let mesData = showDataDetailRef.value.getTableDataByFa()
    console.log(mesData);
    //    获取第一行数据
    let firstHead = []
    for (let el of mesData) {
        firstHead.push(el.moistureName)
        firstHead.push(el.moistureValue)
    }
    let list = [
        [formattedDate3.value + `精煤水分考核统计表（${searchBoxRef.value.listQuery.containFlg == 0 ? '不' : ''}包含芦岭厂）`],
        firstHead,
        ["月份", "", tableParams.value.columns[0].children[1].name, "", "", "", tableParams.value.columns[0].children[2].name, "", ""],
        ["精煤产品", "", "折前量", "", "水分", "", "折前量", "", "水分", ""],
    ]
    for (let index = 0; index < exportList.value.length; index++) {
        const element = exportList.value[index];
        console.log("for", element);
        list.push([element.name, "", element.monthTotal, "", element.monthMoisture, "", element.yearTotal, "", element.yearMoisture, ""])
    }
    console.log("list", list);

    const wb = XLSX.utils.book_new(); // 创建一个工作簿对象：

    const ws = XLSX.utils.aoa_to_sheet(list);

    ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, // B1:B10 合并
        { s: { r: 2, c: 0 }, e: { r: 2, c: 1 } }, // B1:B2 合并
        { s: { r: 2, c: 2 }, e: { r: 2, c: 5 } }, // B3:B6 合并
        { s: { r: 2, c: 6 }, e: { r: 2, c: 9 } }, // B7:B10 合并
        { s: { r: 3, c: 0 }, e: { r: 3, c: 1 } }, // C1:C2 合并
        { s: { r: 3, c: 2 }, e: { r: 3, c: 3 } },
        { s: { r: 3, c: 4 }, e: { r: 3, c: 5 } },
        { s: { r: 3, c: 6 }, e: { r: 3, c: 7 } },
        { s: { r: 3, c: 8 }, e: { r: 3, c: 9 } },
    ];

    for (let index = 0; index < exportList.value.length; index++) {
        ws['!merges'].push({ s: { r: 4 + index, c: 0 }, e: { r: 4 + index, c: 1 } })
        ws['!merges'].push({ s: { r: 4 + index, c: 2 }, e: { r: 4 + index, c: 3 } })
        ws['!merges'].push({ s: { r: 4 + index, c: 4 }, e: { r: 4 + index, c: 5 } })
        ws['!merges'].push({ s: { r: 4 + index, c: 6 }, e: { r: 4 + index, c: 7 } })
        ws['!merges'].push({ s: { r: 4 + index, c: 8 }, e: { r: 4 + index, c: 9 } })
    }
    // 设置宽度
    ws["!cols"] = [{ wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    ws["!rows"] = [{ hpt: 35 }, { hpt: 35 }];
    ws["A1"].s = {
        font: {
            bold: true,
        },
        alignment: {
            horizontal: "center",
            vertical: "center",
        },
    };
    // ws.CommonOptions.style = true
    // ws.A1.format_cell()
    console.log(ws)

    XLSX.utils.book_append_sheet(wb, ws, ws_name); // 将数据添加到工作薄
    XLSX.writeFile(wb, filename); // 导出Excel

}

const formattedDate = ref(moment(tableParams.value.listQuery.slipDate).format('M月份'))
const formattedDate2 = ref(moment(tableParams.value.listQuery.slipDate).format('YYYY-MM'))
const formattedDate3 = ref(moment(tableParams.value.listQuery.slipDate).format('YYYY年'))

// 搜索
function handleFilter(searchs: any) {
    console.log(searchs);


    nextTick(() => {
        tableParams.value.listQuery = searchs
        // 把子组件的页数归1
        tableParams.value.currentPage = 1
        formattedDate.value = moment(tableParams.value.listQuery.slipDate).format('M月份')
        formattedDate2.value = moment(tableParams.value.listQuery.slipDate).format('YYYY-MM')
        formattedDate3.value = moment(tableParams.value.listQuery.slipDate).format('YYYY年')
        if (tabName.value == 'first') {
            tableParams.value.columns[0].name = formattedDate3.value + `精煤水分考核统计表（${searchBoxRef.value.listQuery.containFlg == 0 ? '不' : ''}包含芦岭厂）`,
                tableParams.value.columns[0].children[1].name = formattedDate.value
            tableParams.value.columns[0].children[2].name = "1-" + formattedDate.value + '累计'
            tablepageRef.value.reloadTable()

            echarLineRef.value.reload(searchs)
        } else {
            tableParams2.value.listQuery = searchs
            // 把子组件的页数归1
            tableParams2.value.currentPage = 1
            tableParams2.value.columns[0].name = formattedDate3.value + `精煤水分考核统计表（${searchBoxRef.value.listQuery.containFlg == 0 ? '不' : ''}包含芦岭厂）`,
                tableParams2.value.columns[0].children[1].name = formattedDate.value
            tableParams2.value.columns[0].children[2].name = "1-" + formattedDate.value + '累计'
            tablepageRef2.value.reloadTable()
            echarLineRef2.value.reload(searchs)
        }
        showDataDetailRef.value.reload()
    })
}
</script>
<style scoped lang='less'></style>