<template>
    <div class="app-container">
        <div class="search-container" style="padding: 15px;">
            <search-box :searchList="SearchItems" @search="handleFilter" />
        </div>

        <el-card shadow="never">
            <template #header>
                <el-button type="success" @click="handleImport">
                    <el-icon class="mr-1"><Upload /></el-icon>
                    导入
                </el-button>
                <el-button type="success" @click="handleExportExcel">
                    <el-icon class="mr-1"><Download /></el-icon>
                    导出
                </el-button>
            </template>
            <table-page :tableParams="tableParams" ref="tablepageRef" />
        </el-card>

        <Dialog
            v-model="ImportExcelDia"
            title="附件上传"
            width="450"
            destroy-on-close
            draggable
            top="15vh"
            :append-to-body="true"
        >
            <div style="display: flex;margin: 15px;">
                <div style="flex: 1;">
                    <el-date-picker
                        v-model="ImportDate"
                        type="month"
                        value-format='YYYY-MM-DD'
                        :clearable="false"
                        style="width: 180px"
                        placeholder="选择月"
                    />
                </div>
                <div><el-button type="primary" @click="SubmitAdd">提交</el-button></div>

            </div>
            <input
                ref="excelInputRef"
                type="file"
                accept=".xlsx,.xls"
                style="display: none"
                @change="onExcelFileChange"
            />
            <div class="upload-fallback">
                <el-icon class="el-icon--upload" :size="52"><UploadFilled /></el-icon>
                <div class="el-upload__text" style="margin-top: 10px;">
                    请选择 Excel 文件（.xlsx / .xls）
                </div>
                <div style="margin-top: 12px;">
                    <el-button type="primary" @click="pickExcel">选择文件</el-button>
                    <el-button @click="downloadImportTemplate">下载模板</el-button>
                </div>
                <div class="el-upload__tip" style="margin-top: 10px;">
                    附件上传不大于5M；选择成功后会提示解析行数，再点【提交】写入数据库
                </div>
            </div>
        </Dialog>

    </div>
</template>

<script lang='ts' setup>
import { Dialog } from '@/components/Dialog'
import * as XLSX from 'xlsx'
import moment from 'moment';
import { ElMessage } from 'element-plus';
import { Upload, Download, UploadFilled } from '@element-plus/icons-vue'
import { Adds } from "@/api/rctype";
//import { dayjs } from 'element-plus';
const tablepageRef = ref()
const ImportExcelDia = ref(false)
const ImportDate = ref()
const AddExcel = ref([]) as any
const excelInputRef = ref<HTMLInputElement>()
const SearchItems = {
    quck: [
        { label: '矿别', key: 'categoryName', type: 'input' },
        { label: '日期', key: 'slipDate', type: 'monthpick', default: moment().format("YYYY-MM") },
    ],
    // more: []
}
const tableParams = ref({
    listQuery: { categoryName: "", slipDate: moment().format("YYYY-MM") },
    url: '/api/Rctype/GetRctypes',
    toolbar: [],
    currentPage: 1,
    columns: [
        { name: '日期', key: 'recordDate', width: '180', fixed: true },
        { name: '矿别', key: 'categoryName', width: '120' },
        { name: '批次', key: 'batchCount', width: '120' },
        { name: '灰分(Ad)', key: 'ad', width: '' },
        { name: '挥发分(Vd)', key: 'vd', width: '120' },
        { name: '干燥基全硫(St,d)', key: 'std', width: '180' },
        { name: '挥发分(Vdaf)', key: 'vdaf', width: '150' },
        { name: 'G', key: 'g', width: '150' },
        { name: '胶质层厚度(Y)', key: 'y', width: '150' },
    ]
})

const downloadImportTemplate = () => {
    // 注意：导入解析依赖首行(B1~J1)固定列名的“文本”，请勿修改首行字段名与顺序
    const header = [
        '',
        '日期',
        '矿别',
        '批次',
        '灰分(Ad)',
        '挥发分(Vd)',
        '干燥基全硫(St,d)',
        '挥发分(Vdaf)',
        'G',
        '胶质层厚度(Y)',
    ]
    const sample = [
        '',
        '2026-01-01',
        '示例矿别',
        '1',
        '10.5',
        '20.1',
        '0.8',
        '25.2',
        '65',
        '12',
    ]

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet([header, sample])
    XLSX.utils.book_append_sheet(wb, ws, '模板')
    XLSX.writeFile(wb, '原煤煤种指标导入模板.xlsx')
}

// 导入
function handleImport() {
    console.log("handleImport");
    ImportExcelDia.value = true
    nextTick(() => {
        excelInputRef.value && (excelInputRef.value.value = '')
    })
}

const pickExcel = () => {
    excelInputRef.value?.click()
}

const onExcelFileChange = async (e: Event) => {
    const target = e.target as HTMLInputElement
    const files = target.files
    if (!files || files.length === 0) return
    const file = files[0]
    const name = (file.name || '').toLowerCase()
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
        ElMessage.error('仅支持 .xlsx / .xls 文件，请先下载模板按格式填写')
        target.value = ''
        return
    }
    const maxBytes = 5 * 1024 * 1024
    if (file.size > maxBytes) {
        ElMessage.error('文件过大，请保证不超过 5MB')
        target.value = ''
        return
    }
    // 复用原解析逻辑（模拟 el-upload onChange 传参）
    await upload({ raw: file }, [])
}
// 导出
function handleExportExcel() {
    console.log("handleExportExcel");
    let columnsLab = tableParams.value.columns
    console.log(columnsLab);
    
    ExportExcel("原煤煤种指标表", columnsLab)
}

// 导出excel
const ExportExcel = (excelName: any, columnsLab: any) => {
    let tableDom = tablepageRef.value as any
    if (!tableDom || typeof tableDom.getTableDataByFa !== 'function') {
        ElMessage.error('表格未就绪，请稍后重试')
        return
    }
    let DataArr = tableDom.getTableDataByFa()
    if (DataArr.length > 0) {
        let PrintData = []
        let DataLabs = []
        DataLabs.unshift("序号")
        for (let i = 0; i < columnsLab.length; i++) {
            let el = columnsLab[i]
            DataLabs.push(el.name)
        }
        PrintData.push(DataLabs)
        let filename = excelName + '.xlsx'
        for (let index = 0; index < DataArr.length; index++) {
            let el = DataArr[index]
            let item = []
            item.push(index + 1)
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

const upload = async (file: any, filelist: any) => {
    try {
        const files = file?.raw
        if (!files) {
            ElMessage.warning('未获取到文件，请重新选择')
            return
        }

        let data = await readFile(files)
        let workbook = XLSX.read(data, { type: "binary", cellDates: true }); //解析二进制格式数据
        let worksheet = workbook.Sheets[workbook.SheetNames[0]]; //获取第一个Sheet

        let result = XLSX.utils.sheet_to_json(worksheet); //json数据格式

        if (result.length == 0) {
            return ElMessage.warning("未读取到数据！！")
        }

        // 旧项目写法依赖模板单元格 B1/C1... 的“显示文本”。模板不一致时会直接异常导致“点了没反应”
        const h = worksheet as any
        const dateHeader = h?.B1?.h
        const mineHeader = h?.C1?.h
        if (!dateHeader || !mineHeader) {
            ElMessage.error('Excel模板不匹配：请使用系统导出的模板（首列表头需与示例一致）')
            return
        }

        const colD = h?.D1?.h
        const colE = h?.E1?.h
        const colF = h?.F1?.h
        const colG = h?.G1?.h
        const colH = h?.H1?.h
        const colI = h?.I1?.h
        const colJ = h?.J1?.h
        if (!colD || !colE || !colF || !colG || !colH || !colI || !colJ) {
            ElMessage.error('Excel模板不匹配：首行表头必须包含 B~J 列（请使用【下载模板】）')
            return
        }

        const ExcelArr: any[] = []
        let skipped = 0
        for (const row of result) {
            const m = moment(elVal(row, dateHeader), ['YYYY-MM-DD', 'YYYY/MM/DD', moment.ISO_8601], true)
            if (!m.isValid()) {
                skipped++
                continue
            }
            ExcelArr.push({
                id: "",
                recordDate: m.format('YYYY-MM-DD'),
                categoryName: elVal(row, mineHeader),
                batchCount: elVal(row, colD),
                ad: elVal(row, colE),
                vd: elVal(row, colF),
                std: elVal(row, colG),
                vdaf: elVal(row, colH),
                g: elVal(row, colI),
                y: elVal(row, colJ),
            })
        }
        AddExcel.value = [...ExcelArr]
        if (ExcelArr.length === 0) {
            ElMessage.warning('未解析到有效数据行：请检查日期列是否为 YYYY-MM-DD 格式')
            return
        }
        if (skipped > 0) {
            ElMessage.warning(`已跳过 ${skipped} 行无效日期数据`)
        }
        ElMessage.success(`已读取 ${ExcelArr.length} 行，请点击【提交】写入数据库`)
    } catch (e: any) {
        console.error(e)
        ElMessage.error(e?.message ? `导入解析失败：${e.message}` : '导入解析失败，请检查Excel模板是否为系统格式')
    }
}

const elVal = (row: any, key: string) => {
    if (!row || !key) return ''
    const v = row[key]
    return v === undefined || v === null ? '' : v
}

function SubmitAdd() {
    if (!ImportDate.value) {
        return ElMessage.warning("请选则日期")
    }
    if (!AddExcel.value || AddExcel.value.length == 0) {
        return ElMessage.warning("请选择要提交的文件")
    }

    Adds({ slipDate: moment(ImportDate.value).format('YYYY-MM-DD'), data: AddExcel.value }).then((res: any) => {
        if (res.code == 200) {
            ElMessage.success(res.msg)
            ImportExcelDia.value = false
            tablepageRef.value.reloadTable()
        } else {
            ElMessage.error(res.msg)
        }
    })
}

const readFile = (file: any) => {
    //文件读取
    return new Promise((resolve) => {
        let reader = new FileReader();
        reader.readAsBinaryString(file); //以二进制的方式读取
        reader.onload = (ev: any) => {
            resolve(ev.target.result);
        };
    });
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