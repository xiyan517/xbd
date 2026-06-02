<template>
  <div>
    <el-card class="mb-12px">
      <div class="toolbar-row">
        <el-tag type="success">线上Excel最简示例</el-tag>
        <span class="text-13px color-#666">日期：</span>
        <el-date-picker
          v-model="selectedDate"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择日期"
          style="width: 180px"
          @change="handleDateChange"
        />
        <el-button type="primary" plain :loading="loading" @click="loadByDate">读取</el-button>
        <el-button class="ml-auto" type="primary" :loading="loading" @click="handleSaveByDate">保存当日内容</el-button>
      </div>
      <div class="mt-8px text-12px text-#666">
        说明：每个日期对应一份表格数据；首次打开该日期时显示“采集单”模板，可从第3行开始直接录入，保存后再次打开可回显。
      </div>
    </el-card>
    <div id="univer-quickstart"></div>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  getUniverTemplateDetail,
  saveUniverTemplate,
} from '@/api/onlineUniverTemplate'
import { LocaleType, Tools, Univer, UniverInstanceType } from '@univerjs/core'
import { defaultTheme } from '@univerjs/design'
import { UniverRenderEnginePlugin } from '@univerjs/engine-render'
import { UniverFormulaEnginePlugin } from '@univerjs/engine-formula'
import { UniverUIPlugin } from '@univerjs/ui'
import { UniverDocsPlugin } from '@univerjs/docs'
import { UniverDocsUIPlugin } from '@univerjs/docs-ui'
import { UniverSheetsPlugin } from '@univerjs/sheets'
import { UniverSheetsUIPlugin } from '@univerjs/sheets-ui'
import { UniverSheetsFormulaPlugin } from '@univerjs/sheets-formula'
import { UniverFindReplacePlugin } from '@univerjs/find-replace'
import { UniverSheetsFindReplacePlugin } from '@univerjs/sheets-find-replace'
import { UniverSheetsNumfmtPlugin } from '@univerjs/sheets-numfmt'
import { UniverSheetsDataValidationPlugin } from '@univerjs/sheets-data-validation'
import { UniverSheetsZenEditorPlugin } from '@univerjs/sheets-zen-editor'
import { UniverSheetsSortUIPlugin } from '@univerjs/sheets-sort-ui'
import { UniverSheetsDrawingUIPlugin } from '@univerjs/sheets-drawing-ui'
import { FUniver } from '@univerjs/facade'

import '@univerjs/design/lib/index.css'
import '@univerjs/ui/lib/index.css'
import '@univerjs/docs-ui/lib/index.css'
import '@univerjs/sheets-ui/lib/index.css'
import '@univerjs/sheets-formula/lib/index.css'
import '@univerjs/find-replace/lib/index.css'

import DesignZhCN from '@univerjs/design/lib/locale/zh-CN.json'
import UIZhCN from '@univerjs/ui/lib/locale/zh-CN.json'
import DocsUIZhCN from '@univerjs/docs-ui/lib/locale/zh-CN.json'
import SheetsZhCN from '@univerjs/sheets/lib/locale/zh-CN.json'
import SheetsUIZhCN from '@univerjs/sheets-ui/lib/locale/zh-CN.json'
import SheetsFormulaZhCN from '@univerjs/sheets-formula/lib/locale/zh-CN.json'
import SheetsNumFmtZhCN from '@univerjs/sheets-numfmt/lib/locale/zh-CN.json'
import SheetsDataValidationZhCN from '@univerjs/sheets-data-validation/lib/locale/zh-CN.json'
import SheetsSortUiZhCN from '@univerjs/sheets-sort-ui/lib/locale/zh-CN.json'
import SheetsDrawingUiZhCN from '@univerjs/sheets-drawing-ui/lib/locale/zh-CN.json'
import FindReplaceZhCN from '@univerjs/find-replace/lib/locale/zh-CN.json'
import SheetsFindReplaceZhCN from '@univerjs/sheets-find-replace/lib/locale/zh-CN.json'

const loading = ref(false)
const selectedDate = ref<string>(dayjs().format('YYYY-MM-DD'))
let univer: Univer | null = null
let univerAPI: any = null

function getModulesNameByDate(dateStr: string) {
  return `指标录入_${dateStr}`
}

function buildDefaultWorkbook() {
  const headers = ['序号', '日期', '物料名称', '型号规格', '数量', '备注']
  const cellData: any = {
    0: {},
    1: {},
    2: {},
  }
  // 第1行：合并标题（A1:F1）
  cellData[0][0] = { v: '采集单' }
  // 第2行：表头
  headers.forEach((h, idx) => {
    cellData[1][idx] = { v: h }
  })
  // 第3行：初始可输入行
  headers.forEach((_, idx) => {
    cellData[2][idx] = { v: '' }
  })

  return {
    id: `workbook-${Date.now()}`,
    name: 'online-kpi-sheet',
    sheetOrder: ['sheet-01'],
    sheets: {
      'sheet-01': {
        id: 'sheet-01',
        name: '指标录入',
        rowCount: 50,
        columnCount: 20,
        defaultColumnWidth: 120,
        defaultRowHeight: 28,
        zoomRatio: 1,
        scrollTop: 0,
        scrollLeft: 0,
        status: 1,
        showGridlines: 1,
        hideRow: [],
        hideColumn: [],
        rowHeader: {
          width: 46,
        },
        columnHeader: {
          height: 20,
        },
        selections: ['A3'],
        pluginMeta: {},
        // A1:F1 合并为“采集单”
        mergeData: [
          {
            startRow: 0,
            startColumn: 0,
            endRow: 0,
            endColumn: 5,
          },
        ],
        cellData,
      },
    },
  }
}

function normalizeWorkbookData(rawData: any) {
  const workbook = buildDefaultWorkbook()
  if (!rawData || typeof rawData !== 'object') return workbook

  const incomingSheetIds = Object.keys(rawData?.sheets || {})
  if (!incomingSheetIds.length) return workbook

  const firstSheet = rawData.sheets[incomingSheetIds[0]]
  if (!firstSheet || typeof firstSheet !== 'object') return workbook

  // 仅复用历史录入数据，其他结构全部使用可编辑默认模板，避免继承只读/保护配置
  const incomingCellData = firstSheet.cellData
  if (incomingCellData && typeof incomingCellData === 'object') {
    workbook.sheets['sheet-01'].cellData = incomingCellData
  }

  // 保证模板头部结构始终正确
  workbook.sheets['sheet-01'].cellData[0] = workbook.sheets['sheet-01'].cellData[0] || {}
  workbook.sheets['sheet-01'].cellData[0][0] = { v: '采集单' }
  workbook.sheets['sheet-01'].cellData[1] = {
    0: { v: '序号' },
    1: { v: '日期' },
    2: { v: '物料名称' },
    3: { v: '型号规格' },
    4: { v: '数量' },
    5: { v: '备注' },
  }
  workbook.sheets['sheet-01'].mergeData = [
    {
      startRow: 0,
      startColumn: 0,
      endRow: 0,
      endColumn: 5,
    },
  ]
  workbook.sheets['sheet-01'].selections = ['A3']
  workbook.sheets['sheet-01'].status = 1
  workbook.sheets['sheet-01'].showGridlines = 1
  workbook.sheets['sheet-01'].pluginMeta = workbook.sheets['sheet-01'].pluginMeta || {}

  return workbook
}

function mountUniverWithData(data: any) {
  if (univer) {
    univer.dispose()
    univer = null
    univerAPI = null
  }

  univer = new Univer({
    theme: defaultTheme,
    locale: LocaleType.ZH_CN,
    locales: {
      [LocaleType.ZH_CN]: Tools.deepMerge(
        DesignZhCN,
        UIZhCN,
        DocsUIZhCN,
        SheetsZhCN,
        SheetsUIZhCN,
        SheetsFormulaZhCN,
        SheetsNumFmtZhCN,
        SheetsDataValidationZhCN,
        SheetsSortUiZhCN,
        SheetsDrawingUiZhCN,
        FindReplaceZhCN,
        SheetsFindReplaceZhCN,
      ),
    },
  })

  univer.registerPlugin(UniverRenderEnginePlugin)
  univer.registerPlugin(UniverFormulaEnginePlugin)
  univer.registerPlugin(UniverUIPlugin, { container: 'univer-quickstart' })
  univer.registerPlugin(UniverDocsPlugin, { hasScroll: false })
  univer.registerPlugin(UniverDocsUIPlugin)
  univer.registerPlugin(UniverSheetsPlugin)
  univer.registerPlugin(UniverSheetsUIPlugin)
  univer.registerPlugin(UniverSheetsFormulaPlugin)
  univer.registerPlugin(UniverSheetsNumfmtPlugin)
  univer.registerPlugin(UniverSheetsDataValidationPlugin)
  univer.registerPlugin(UniverSheetsZenEditorPlugin)
  univer.registerPlugin(UniverSheetsSortUIPlugin)
  univer.registerPlugin(UniverSheetsDrawingUIPlugin)
  univer.registerPlugin(UniverFindReplacePlugin)
  univer.registerPlugin(UniverSheetsFindReplacePlugin)

  univerAPI = FUniver.newAPI(univer)
  univer.createUnit(UniverInstanceType.UNIVER_SHEET, data || buildDefaultWorkbook())
  const activeWorkbook = univerAPI?.getActiveWorkbook?.()
  activeWorkbook?.setEditable(true)
}

const loadByDate = async () => {
  if (!selectedDate.value) {
    ElMessage.warning('请先选择日期')
    return
  }
  const modulesName = getModulesNameByDate(selectedDate.value)
  loading.value = true
  try {
    const res = await getUniverTemplateDetail('Sheet', modulesName)
    if (res.code === 200 && res.data?.json) {
      mountUniverWithData(normalizeWorkbookData(JSON.parse(res.data.json)))
    } else {
      mountUniverWithData(normalizeWorkbookData(buildDefaultWorkbook()))
    }
  } catch (_) {
    mountUniverWithData(normalizeWorkbookData(buildDefaultWorkbook()))
  } finally {
    loading.value = false
  }
}

const handleSaveByDate = async () => {
  if (!selectedDate.value) {
    ElMessage.warning('请先选择日期')
    return
  }
  const workbookData = univerAPI?.getActiveWorkbook?.()?.save?.()
  if (!workbookData) {
    ElMessage.error('未获取到当前表格数据')
    return
  }
  const modulesName = getModulesNameByDate(selectedDate.value)

  const payload = {
    univerType: 'Sheet',
    modulesName,
    configJson: JSON.stringify(workbookData),
  }
  loading.value = true
  try {
    const res = await saveUniverTemplate(payload)
    if (res.code === 200) {
      ElMessage.success('保存成功，重新打开该日期可回显')
    } else {
      ElMessage.error(res.msg || '保存失败')
    }
  } finally {
    loading.value = false
  }
}

const handleDateChange = () => {
  loadByDate()
}

onMounted(() => {
  mountUniverWithData(buildDefaultWorkbook())
})

onBeforeUnmount(() => {
  univer?.dispose()
  univer = null
  univerAPI = null
})
</script>

<style scoped>
.toolbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

#univer-quickstart {
  height: calc(78vh);
  border: 1px solid #e5e7eb;
}
</style>
