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
                        value-format="YYYY-MM-DD"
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
import { Adds } from "@/api/ccoalAm";
const tablepageRef = ref()
const ImportExcelDia = ref(false)
const ImportDate = ref()
const AddExcel = ref([]) as any
const excelInputRef = ref<HTMLInputElement>()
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
    url: '/api/CcoalAm/GetCcoalAms',
    toolbar: [],
    currentPage: 1,
    columns: [
        { name: '批次', key: 'batchno', width: '120' },
        { name: '品种', key: 'variety', width: '' },
        { name: '规格', key: 'standard', width: '' },
        { name: '发运日期', key: 'shipDate', width: '180' },
        { name: '收货人', key: 'consignee', width: '150' },
        { name: '折前量', key: 'bamount', width: '' },
        { name: '折后量', key: 'eamount', width: '' },
        { name: '车数', key: 'batchCount', width: '' },
        { name: '灰分(Ad)', key: 'ad', width: '' },
        { name: '全水分(Mt)', key: 'mt', width: '120' },
        { name: '挥发分(Vd)', key: 'vd', width: '120' },
        { name: '挥发分(Vdaf)', key: 'vdaf', width: '150' },
        { name: '发热量(Qnet,ar)', key: 'qnet', width: '180' },
        { name: '干燥基全硫(St,d)', key: 'std', width: '180' },
        { name: '胶质层厚度(Y)', key: 'y', width: '150' },
        { name: '粘结指数(GR.I)', key: 'gr', width: '180' },
        { name: '煤款盈亏', key: 'pl', width: '' },
        { name: '备注', key: 'memo', width: '' },
    ]
})

const downloadImportTemplate = () => {
    // 注意：导入解析依赖首行(B1~S1)固定列名的“文本”，请勿修改首行字段名与顺序
    const header = [
        '',
        '批次',
        '品种',
        '规格',
        '发运日期',
        '收货人',
        '折前量',
        '折后量',
        '车数',
        '灰分(Ad)',
        '全水分(Mt)',
        '挥发分(Vd)',
        '挥发分(Vdaf)',
        '发热量(Qnet,ar)',
        '干燥基全硫(St,d)',
        '胶质层厚度(Y)',
        '粘结指数(GR.I)',
        '煤款盈亏',
        '备注',
    ]
    const sample = [
        '',
        '20260101',
        '示例品种',
        '示例规格',
        '2026-01-01',
        '示例收货人',
        '100',
        '99.5',
        '10',
        '10.5',
        '8.2',
        '20.1',
        '25.2',
        '5500',
        '0.8',
        '12',
        '65',
        '0',
        '示例备注',
    ]

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet([header, sample])
    XLSX.utils.book_append_sheet(wb, ws, '模板')
    XLSX.writeFile(wb, '商品煤灰水质量导入模板.xlsx')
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
    await upload({ raw: file }, [])
}
// 导出
function handleExportExcel() {
    console.log("handleExportExcel");
    let columnsLab = tableParams.value.columns
    ExportExcel("商品煤灰水质量表", columnsLab)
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

        const h = worksheet as any
        const batchHeader = h?.B1?.h
        const varietyHeader = h?.C1?.h
        if (!batchHeader || !varietyHeader) {
            ElMessage.error('Excel模板不匹配：请使用系统要求的导入模板（首行表头需与示例一致）')
            return
        }

        const colD = h?.D1?.h
        const colE = h?.E1?.h
        const colF = h?.F1?.h
        const colG = h?.G1?.h
        const colH = h?.H1?.h
        const colI = h?.I1?.h
        const colJ = h?.J1?.h
        const colK = h?.K1?.h
        const colL = h?.L1?.h
        const colM = h?.M1?.h
        const colN = h?.N1?.h
        const colO = h?.O1?.h
        const colP = h?.P1?.h
        const colQ = h?.Q1?.h
        const colR = h?.R1?.h
        const colS = h?.S1?.h
        if (!colD || !colE || !colF || !colG || !colH || !colI || !colJ || !colK || !colL || !colM || !colN || !colO || !colP || !colQ || !colR || !colS) {
            ElMessage.error('Excel模板不匹配：首行表头必须包含 B~S 列（请使用【下载模板】）')
            return
        }

        const ExcelArr: any[] = []
        let skipped = 0
        for (const row of result) {
            const batchno = elVal(row, batchHeader)
            const variety = elVal(row, varietyHeader)
            if (!batchno || !variety) {
                skipped++
                continue
            }

            const shipRaw = elVal(row, colE)
            let shipDate = ''
            if (shipRaw instanceof Date) {
                shipDate = moment(shipRaw).format('YYYY-MM-DD')
            } else if (shipRaw !== '' && shipRaw !== undefined && shipRaw !== null) {
                const m = moment(shipRaw, ['YYYY-MM-DD', 'YYYY/MM/DD', moment.ISO_8601], true)
                shipDate = m.isValid() ? m.format('YYYY-MM-DD') : String(shipRaw)
            }

            ExcelArr.push({
                id: "",
                batchno,
                variety,
                standard: elVal(row, colD),
                shipDate,
                consignee: elVal(row, colF),
                bamount: elVal(row, colG),
                eamount: elVal(row, colH),
                batchCount: elVal(row, colI),
                ad: elVal(row, colJ),
                mt: elVal(row, colK),
                vd: elVal(row, colL),
                vdaf: elVal(row, colM),
                qnet: elVal(row, colN),
                std: elVal(row, colO),
                y: elVal(row, colP),
                gr: elVal(row, colQ),
                pl: elVal(row, colR),
                memo: elVal(row, colS),
            })
        }
        AddExcel.value = [...ExcelArr]
        if (ExcelArr.length === 0) {
            ElMessage.warning('未解析到有效数据行：请检查【批次/品种】是否填写，或按模板填写')
            return
        }
        if (skipped > 0) {
            ElMessage.warning(`已跳过 ${skipped} 行（批次/品种为空）`)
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
    Adds({ slipDate: ImportDate.value, data: AddExcel.value }).then((res: any) => {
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