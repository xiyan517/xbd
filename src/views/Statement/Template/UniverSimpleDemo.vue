<template>
  <div class="simple-demo-page">
    <el-alert
      title="Univer 最小示例（仅用于学习）"
      type="info"
      :closable="false"
      class="mb-12px"
    />
    <div id="univer-simple-demo"></div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { LocaleType, Tools, Univer, UniverInstanceType } from '@univerjs/core'
import { defaultTheme } from '@univerjs/design'
import { UniverRenderEnginePlugin } from '@univerjs/engine-render'
import { UniverFormulaEnginePlugin } from '@univerjs/engine-formula'
import { UniverUIPlugin } from '@univerjs/ui'
import { UniverSheetsPlugin } from '@univerjs/sheets'
import { UniverSheetsUIPlugin } from '@univerjs/sheets-ui'
import { UniverSheetsFormulaPlugin } from '@univerjs/sheets-formula'
import { SheetData } from './SHEET_DEMO'

import '@univerjs/design/lib/index.css'
import '@univerjs/ui/lib/index.css'
import '@univerjs/sheets-ui/lib/index.css'
import '@univerjs/sheets-formula/lib/index.css'

import DesignZhCN from '@univerjs/design/lib/locale/zh-CN.json'
import UIZhCN from '@univerjs/ui/lib/locale/zh-CN.json'
import SheetsZhCN from '@univerjs/sheets/lib/locale/zh-CN.json'
import SheetsUIZhCN from '@univerjs/sheets-ui/lib/locale/zh-CN.json'
import SheetsFormulaZhCN from '@univerjs/sheets-formula/lib/locale/zh-CN.json'

let univer: Univer | null = null

onMounted(() => {
  univer = new Univer({
    theme: defaultTheme,
    locale: LocaleType.ZH_CN,
    locales: {
      [LocaleType.ZH_CN]: Tools.deepMerge(
        DesignZhCN,
        UIZhCN,
        SheetsZhCN,
        SheetsUIZhCN,
        SheetsFormulaZhCN,
      ),
    },
  })

  univer.registerPlugin(UniverRenderEnginePlugin)
  univer.registerPlugin(UniverFormulaEnginePlugin)
  univer.registerPlugin(UniverUIPlugin, { container: 'univer-simple-demo' })
  univer.registerPlugin(UniverSheetsPlugin)
  univer.registerPlugin(UniverSheetsUIPlugin)
  univer.registerPlugin(UniverSheetsFormulaPlugin)

  univer.createUnit(UniverInstanceType.UNIVER_SHEET, SheetData)
})

onBeforeUnmount(() => {
  univer?.dispose()
  univer = null
})
</script>

<style scoped>
.simple-demo-page {
  padding: 12px;
}

#univer-simple-demo {
  height: calc(78vh);
  border: 1px solid #e5e7eb;
}
</style>
