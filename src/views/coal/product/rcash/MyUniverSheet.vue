<template>
  <div class="univer-rcash-root">
    <div :id="containerId" class="univer-rcash-mount"></div>
  </div>
</template>

<script lang="ts" setup>
/**
 * Univer 封装：init / GetCellsValue / SetCellsValue / GetJsonData / getSheetData
 * 单 Univer 实例，换数据仅 disposeUnit + createUnit。
 */
import { computed, nextTick, onBeforeUnmount, watch } from 'vue'
import { FUniver } from '@univerjs/facade'
import {
  ICommandService,
  IPermissionService,
  LocaleType,
  Tools,
  Univer,
  UniverInstanceType,
  type CellValue,
  type Nullable,
} from '@univerjs/core'
import {
  RangeProtectionRuleModel,
  WorkbookEditablePermission,
  WorkbookManageCollaboratorPermission,
  WorksheetEditPermission,
  WorksheetSetCellValuePermission,
} from '@univerjs/sheets'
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

const props = withDefaults(
  defineProps<{
    luckySheetId?: string
    JsonData?: string
    ExcelTitle?: string
    /** App WebView `readonly=1` 时只读 */
    readOnly?: boolean
  }>(),
  {
    luckySheetId: 'luckySheetId',
    JsonData: '',
    ExcelTitle: '',
    readOnly: false,
  }
)

const containerId = computed(() => `univer-${props.luckySheetId || 'sheet'}`)

let univer: Univer | null = null
let univerAPI: ReturnType<typeof FUniver.newAPI> | null = null
let sheetUnit: { getUnitId: () => string } | null = null

function buildDefaultRcAshWorkbook() {
  return {
    id: `workbook-${Date.now()}`,
    name: 'rcash',
    sheetOrder: ['sheet-rcash-01'],
    sheets: {
      'sheet-rcash-01': {
        id: 'sheet-rcash-01',
        name: '原煤灰分',
        rowCount: 100,
        columnCount: 40,
        defaultColumnWidth: 100,
        defaultRowHeight: 28,
        zoomRatio: 1,
        scrollTop: 0,
        scrollLeft: 0,
        status: 1,
        showGridlines: 1,
        hideRow: [],
        hideColumn: [],
        rowHeader: { width: 46 },
        columnHeader: { height: 20 },
        selections: ['A1'],
        pluginMeta: {},
        mergeData: [],
        cellData: {},
      },
    },
  }
}

/** 模板快照里若含工作表保护 / 区域保护，加载后会导致整表或单元格不可编辑（与 setEditable 无关） */
const SHEET_GUARD_RESOURCE_NAMES = new Set([
  'SHEET_WORKSHEET_PROTECTION_PLUGIN',
  'SHEET_WORKSHEET_PROTECTION_POINT_PLUGIN',
  'SHEET_RANGE_PROTECTION_PLUGIN',
])

function stripGuardResourcesFromWorkbook(wb: Record<string, unknown>) {
  const resources = wb.resources
  if (!Array.isArray(resources) || !resources.length) return
  wb.resources = resources.filter(
    (item: { name?: string }) =>
      item?.name && !SHEET_GUARD_RESOURCE_NAMES.has(item.name)
  )
}

function ensureWorkbookShape(raw: unknown) {
  if (!raw || typeof raw !== 'object') return buildDefaultRcAshWorkbook()
  const o = raw as Record<string, unknown>
  const sheets = o.sheets
  if (!sheets || typeof sheets !== 'object' || Array.isArray(sheets)) {
    return buildDefaultRcAshWorkbook()
  }
  const ids = Object.keys(sheets as Record<string, unknown>)
  if (!ids.length) return buildDefaultRcAshWorkbook()

  const wb = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
  const sheetOrder = Array.isArray(wb.sheetOrder) && wb.sheetOrder.length ? wb.sheetOrder : ids
  const firstId = String(sheetOrder[0] ?? ids[0])
  const sh = (wb.sheets as Record<string, unknown>)[firstId]
  if (sh && typeof sh === 'object') {
    const s = sh as Record<string, unknown>
    s.rowCount = Math.max(Number(s.rowCount) || 0, 80)
    s.columnCount = Math.max(Number(s.columnCount) || 0, 30)
  }
  wb.sheetOrder = sheetOrder
  return wb
}

function parseWorkbookFromJsonData(jsonStr: string) {
  const raw = jsonStr?.trim()
  if (!raw) return buildDefaultRcAshWorkbook()
  try {
    const parsed = JSON.parse(raw) as unknown
    const wb = ensureWorkbookShape(parsed)
    if (!props.readOnly && wb && typeof wb === 'object') {
      stripGuardResourcesFromWorkbook(wb as Record<string, unknown>)
    }
    return wb
  } catch {
    return buildDefaultRcAshWorkbook()
  }
}

function cellValueToDisplayString(v: Nullable<CellValue>): string {
  if (v == null || v === '') return ''
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return String(v)
  }
  if (typeof v === 'object' && v !== null) {
    const o = v as Record<string, unknown>
    if (o.m != null) return String(o.m)
    if (o.v != null) return String(o.v)
  }
  return String(v)
}

function disposeSheetUnit() {
  if (sheetUnit && univerAPI) {
    try {
      univerAPI.disposeUnit(sheetUnit.getUnitId())
    } catch {
      /* empty */
    }
  }
  sheetUnit = null
}

function bootstrapUniverEngine(containerEl: HTMLElement) {
  if (univer) return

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
        SheetsFindReplaceZhCN
      ),
    },
  })

  univer.registerPlugin(UniverRenderEnginePlugin)
  univer.registerPlugin(UniverFormulaEnginePlugin)
  univer.registerPlugin(UniverUIPlugin, { container: containerEl })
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
}

function resolveTargetWorkbook() {
  if (!univerAPI) return null
  const id = sheetUnit?.getUnitId()
  if (id) {
    const byId = univerAPI.getUniverSheet?.(id)
    if (byId) return byId
  }
  return univerAPI.getActiveWorkbook?.() ?? null
}

/** 工作表级权限（含 SetCellValue）为 false 时，Zen 编辑与写入会被禁用 */
function syncWorksheetEditPermissions(unitId: string, editable: boolean) {
  if (!univer) return
  const wb = univerAPI?.getUniverSheet?.(unitId)
  if (!wb) return
  const permissionService = univer.__getInjector().get(IPermissionService)
  const sheetPerms = [WorksheetEditPermission, WorksheetSetCellValuePermission]
  for (const sheet of wb.getSheets()) {
    const subUnitId = sheet.getSheetId()
    for (const Perm of sheetPerms) {
      const point = new Perm(unitId, subUnitId)
      if (!permissionService.getPermissionPoint$(point.id)) {
        try {
          permissionService.addPermissionPoint(point)
        } catch {
          /* 已由 WorksheetPermissionService 注册 */
        }
      }
      permissionService.updatePermissionPoint(point.id, editable)
    }
  }
}

/** 模板资源若已写入「工作表保护 / 区域保护」模型，仅删 JSON 片段不够，需在运行时清除规则 */
function forceClearSheetGuardsForWebEdit(unitId: string) {
  if (!univer || props.readOnly) return
  const injector = univer.__getInjector()
  const cmd = injector.get(ICommandService)
  const rangeModel = injector.get(RangeProtectionRuleModel)
  const wb = univerAPI?.getUniverSheet?.(unitId)
  if (!wb) return

  const DEL_WS = 'sheet.mutation.delete-worksheet-protection'
  const DEL_RANGE = 'sheet.mutation.delete-range-protection'

  for (const sheet of wb.getSheets()) {
    const subUnitId = sheet.getSheetId()
    cmd.syncExecuteCommand(DEL_WS, { unitId, subUnitId })
    const rules = rangeModel.getSubunitRuleList(unitId, subUnitId)
    const ruleIds = rules.map((r) => r.id)
    if (ruleIds.length) {
      cmd.syncExecuteCommand(DEL_RANGE, { unitId, subUnitId, ruleIds })
    }
  }
}

function applyEditableFromProps() {
  const wb = resolveTargetWorkbook()
  if (!wb) return
  const unitId = wb.getId()
  const editable = !props.readOnly
  ensureCriticalWorkbookPermissionPoints(unitId)
  if (editable) {
    forceClearSheetGuardsForWebEdit(unitId)
  }
  wb.setEditable(editable)
  syncWorksheetEditPermissions(unitId, editable)
}

/** 回填格子后不要触发 window resize，避免打断格式刷等交互 */
function setWorkbookEditableOnly() {
  applyEditableFromProps()
}

function ensureWorkbookCanEditAfterSnapshot() {
  applyEditableFromProps()
  window.dispatchEvent(new Event('resize'))
}

/**
 * sheets-ui 会通过 composePermission$ 组合 WorkbookEditable + ManageCollaborator；
 * dispose/create 切换 workbook 时偶发权限点尚未写入 Map，导致控制台报错并影响编辑。
 */
function ensureCriticalWorkbookPermissionPoints(unitId: string) {
  if (!univer) return
  const permissionService = univer.__getInjector().get(IPermissionService)
  for (const PermissionCtor of [WorkbookEditablePermission, WorkbookManageCollaboratorPermission]) {
    const instance = new PermissionCtor(unitId)
    if (!permissionService.getPermissionPoint$(instance.id)) {
      try {
        permissionService.addPermissionPoint(instance)
      } catch {
        /* 已由 WorkbookPermissionService 注册 */
      }
    }
  }
}

function mountWorkbookSnapshot(workbookData: unknown) {
  if (!univer || !univerAPI) return

  disposeSheetUnit()
  const data = workbookData ?? buildDefaultRcAshWorkbook()
  sheetUnit = univer.createUnit(UniverInstanceType.UNIVER_SHEET, data as Record<string, unknown>) as {
    getUnitId: () => string
  }

  applyEditableFromProps()

  void nextTick(() => {
    ensureWorkbookCanEditAfterSnapshot()
  })
  requestAnimationFrame(() => {
    applyEditableFromProps()
  })
  window.setTimeout(() => {
    applyEditableFromProps()
  }, 120)
}

function waitNextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}

async function recreate() {
  try {
    await nextTick()
    await waitNextFrames()

    const mountId = containerId.value
    let el = document.getElementById(mountId)
    if (!el) {
      await new Promise((r) => setTimeout(r, 50))
      el = document.getElementById(mountId)
    }
    if (!el) {
      console.error('[MyUniverSheet] 找不到挂载节点:', mountId)
      return
    }

    if (el.clientHeight < 2) {
      el.style.minHeight = '520px'
    }

    if (!univer) {
      bootstrapUniverEngine(el)
    }

    const data = parseWorkbookFromJsonData(props.JsonData || '')
    mountWorkbookSnapshot(data)
  } catch (e) {
    console.error('[MyUniverSheet] recreate failed', e)
  }
}

const init = async () => {
  await recreate()
}

watch(
  () => props.readOnly,
  () => {
    void nextTick(() => applyEditableFromProps())
  }
)

/** 不在此组件 onMounted 里 init：父页会先拉到 JsonData 再调 init()；提早 recreate 会用空模板抢建 workbook，与后续模板加载竞态导致无法编辑 */

onBeforeUnmount(() => {
  disposeSheetUnit()
  if (univer) {
    univer.dispose()
    univer = null
    univerAPI = null
  }
})

const GetCellsValue = (
  beginRow: number,
  begincolumn: number,
  endRow: number,
  endColumn: number
): string[][] => {
  const api = univerAPI
  const activeWb = api?.getActiveWorkbook?.()
  const sheet = activeWb?.getActiveSheet?.()
  if (!sheet) return []

  const rowNum = endRow - beginRow + 1
  const colNum = endColumn - begincolumn + 1
  if (rowNum <= 0 || colNum <= 0) return []

  const range = sheet.getRange(beginRow, begincolumn, rowNum, colNum)
  const vals = range?.getValues?.() ?? []
  return vals.map((row) =>
    (row ?? []).map((cell) => cellValueToDisplayString(cell))
  )
}

async function SetCellsValue(beginRow: number, begincolumn: number, data: string[][]) {
  const api = univerAPI
  const activeWb = api?.getActiveWorkbook?.()
  const sheet = activeWb?.getActiveSheet?.()
  if (!sheet || !data?.length) return

  const colCount = Math.max(...data.map((r) => r?.length ?? 0), 0)
  if (colCount <= 0) return

  const range = sheet.getRange(beginRow, begincolumn, data.length, colCount)
  const grid: CellValue[][] = data.map((row) => {
    const out: CellValue[] = []
    for (let c = 0; c < colCount; c++) {
      const v = row[c]
      out.push(v == null ? '' : v)
    }
    return out
  })
  await range?.setValues?.(grid)
  void nextTick(() => setWorkbookEditableOnly())
}

const GetJsonData = () => {
  return univerAPI?.getActiveWorkbook?.()?.save?.() ?? null
}

const getSheetData = (): string[][] => {
  const api = univerAPI
  const activeWb = api?.getActiveWorkbook?.()
  const sheet = activeWb?.getActiveSheet?.()
  if (!sheet) return []

  try {
    const range = sheet.getRange(0, 0, 400, 40)
    const vals = range?.getValues?.() ?? []
    return vals.map((row) =>
      (row ?? []).map((cell) => cellValueToDisplayString(cell))
    )
  } catch {
    return []
  }
}

defineExpose({
  init,
  GetCellsValue,
  SetCellsValue,
  GetJsonData,
  getSheetData,
})
</script>

<style scoped lang="less">
.univer-rcash-root {
  width: 100%;
  min-height: 520px;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.univer-rcash-mount {
  margin: 0;
  padding: 0;
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  height: calc(78vh);
  border: 1px solid #e5e7eb;
  box-sizing: border-box;
  overflow: hidden;
}
</style>
