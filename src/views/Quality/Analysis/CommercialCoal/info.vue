<template>
    <div>
        <div class="flex">
            <div class="flex-1">
                <my-descriptions :desList="desList" :columnNum="4" />
            </div>
            <div>
                <div id="mainCharts" style="width: 350px;height: 200px;"></div>
            </div>
        </div>
        <!-- 预览 -->
        <el-divider>
            在线预览
        </el-divider>
        <el-image v-if="fileData && fileData.FileType == 'Image'" :src="baseUrl + fileData.FilePath" />
        <vue-office-docx
style="min-height: 50vh;" v-else-if="fileData && fileData.FileType == 'Word'"
            :src="baseUrl + fileData.FilePath" @rendered="rendered" @error="errorHandler" />
        <vue-office-excel
style="min-height: 50vh;" v-else-if="fileData && fileData.FileType == 'Excel'"
            :src="baseUrl + fileData.FilePath" @rendered="renderedHandler" @error="errorHandler" />
        <vue-office-pdf
style="min-height: 50vh;" v-else-if="fileData && fileData.FileType == 'PDF'"
            :src="baseUrl + fileData.FilePath" @rendered="renderedHandler" @error="errorHandler" />
        <div v-else>
            <el-empty :image-size="200" description="该文件无法进行预览" />
        </div>
    </div>
</template>

<script setup>
import * as echarts from 'echarts';
import { GetQualityAmsCoalFileById } from '@/api/quality'
import { getFileType } from '@/utils/filetype/fileutil.js'
import { MyDescriptions } from '@/components/MyDescriptions';
import { ElDivider, ElImage, ElEmpty } from 'element-plus';
import VueOfficePdf from '@vue-office/pdf'
import VueOfficeExcel from '@vue-office/excel'
import '@vue-office/excel/lib/index.css'
import VueOfficeDocx from '@vue-office/docx'
import '@vue-office/docx/lib/index.css'
import axios from 'axios';
import moment from 'moment';
const baseUrl = import.meta.env.VITE_API_BASE_PATH

const desList = ref([
    { label: '日期', value: '', key: "Date", showtype: "tag" },
    { label: '时间', value: '', key: "Time", showtype: "tag" },
    { label: '矿别', value: '', key: "CoalName", showtype: "text" },
    { label: '灰分(Ad)', value: '', key: "Hf", showtype: "text" },
    { label: '挥发分(Vd)', value: '', key: "Hff", showtype: "text" },
    { label: '挥发分(Vdaf)', value: '', key: "VHff", showtype: "text" },
    { label: '全水分(Mt)', value: '', key: "Qsf", showtype: "text" },
    { label: '干燥基全硫(St,d)', value: '', key: "Gzjql", showtype: "text" },
    { label: '发热量(Qnet,ar)', value: '', key: "Frl", showtype: "text" },
    { label: '胶质层厚度(Y)', value: '', key: "Jzchd", showtype: "text" },
    { label: '粘结指数(GR.I)', value: '', key: "Njzs", showtype: "text", colSpan: 2 },
    { label: '备注', value: '', key: "Remark", showtype: "text" },
])

const rowData = ref();

const fileData = ref({ FileType: "", FilePath: "" });

// 初始化数据
const init = (row) => {
    GetQualityAmsCoalFileById(row.Id).then(res => {
        let data = JSON.parse(res.data)
        if (data) {
            // console.log("GetQualityRawCoalFileById", getFileType(data.FileType));
            fileData.value.FileType = getFileType(data.FileType)
            fileData.value.FilePath = data.FilePath
            // console.log("rowData.value", fileData.value);

        }
    })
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
        tooltip: {
            trigger: 'item'
        },
        series: [
            {
                name: `${desList.value[2].value}成份占比`,
                type: 'pie',
                radius: '80%',
                data: [
                    { value: desList.value[3].value, name: desList.value[3].label },
                    { value: desList.value[4].value, name: desList.value[4].label },
                    { value: desList.value[5].value, name: desList.value[5].label },
                    { value: desList.value[6].value, name: desList.value[6].label },
                    { value: desList.value[7].value, name: desList.value[7].label },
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

const rendered = () => {
    console.log("渲染完成")
}

const errorHandler = () => {
    console.log("渲染失败")
}
defineExpose({
    init
})

</script>

<style></style>