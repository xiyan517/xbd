<template>
  <div>
    <el-alert
      title="可编辑测试版（直连 Univer）"
      type="success"
      :closable="false"
      class="mb-12px"
    />
    <div id="univer-editable-test"></div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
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
import { SheetData } from '@/views/Statement/Template/SHEET_DEMO'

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

let univer: Univer | null = null

onMounted(() => {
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
  univer.registerPlugin(UniverUIPlugin, { container: 'univer-editable-test' })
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

  univer.createUnit(UniverInstanceType.UNIVER_SHEET, JSON.parse(JSON.stringify(SheetData)))

  const workbook = FUniver.newAPI(univer).getActiveWorkbook()
  workbook?.setEditable(true)
})

onBeforeUnmount(() => {
  univer?.dispose()
  univer = null
})
</script>

<style scoped>
#univer-editable-test {
  height: calc(78vh);
  border: 1px solid #e5e7eb;
}
</style>
