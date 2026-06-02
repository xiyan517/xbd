import * as XLSX from 'xlsx'
import http from '@/axios'

export type ColDef = { key: string; title: string; width?: number }

/** Excel 单元格 → 本地 YYYY-MM-DD（避免 Date.toISOString 按 UTC 少一天） */
export function excelCellToLocalDateStr(v: unknown): string {
  if (v == null || v === '') return ''
  if (v instanceof Date) {
    const y = v.getFullYear()
    const m = String(v.getMonth() + 1).padStart(2, '0')
    const d = String(v.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  if (typeof v === 'number' && Number.isFinite(v)) {
    const parsed = XLSX.SSF.parse_date_code(v)
    if (parsed?.y) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`
    }
  }
  const s = String(v).trim()
  if (!s) return ''
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  const m = s.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/)
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  }
  return s
}

/** 解析导出接口 4xx/5xx 时的错误正文 */
async function readExportError(err: unknown): Promise<string> {
  const ax = err as { response?: { data?: unknown; status?: number } }
  const data = ax?.response?.data
  if (data instanceof Blob) {
    const text = (await data.text()).trim()
    if (text) return text
  }
  if (typeof data === 'string' && data.trim()) return data.trim()
  if (data && typeof data === 'object' && 'msg' in (data as object)) {
    return String((data as { msg?: string }).msg)
  }
  return `导出失败（HTTP ${ax?.response?.status ?? ''}）`
}

/** GET 导出文件（服务端 Blob），需登录态（走 http 以携带 Authorization） */
export async function downloadCoalBlob(
  relativePath: string,
  params: Record<string, unknown>,
  filename: string
) {
  let res: any
  try {
    res = await http.get({
      url: relativePath,
      params,
      responseType: 'blob',
    })
  } catch (err) {
    throw new Error(await readExportError(err))
  }
  const blob: Blob = res?.data instanceof Blob ? res.data : res
  if (!(blob instanceof Blob)) throw new Error('导出响应无效')

  const mime = (blob.type || '').toLowerCase()
  const lowerName = filename.toLowerCase()
  const isFileExport =
    mime.includes('csv') ||
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime.includes('octet-stream') ||
    lowerName.endsWith('.csv') ||
    lowerName.endsWith('.xlsx')

  if (!isFileExport) {
    const text = (await blob.text()).trim()
    if (text.startsWith('{') || text.startsWith('[')) {
      try {
        const j = JSON.parse(text)
        throw new Error(j?.msg || j?.message || text)
      } catch (e) {
        if (e instanceof Error && !e.message.startsWith('Unexpected token')) throw e
      }
    }
    if (mime.includes('text/html')) throw new Error('导出失败（服务端返回 HTML）')
    if (text) throw new Error(text.slice(0, 300) || '导出失败')
    throw new Error('导出失败：空响应')
  }

  const a = document.createElement('a')
  const url = URL.createObjectURL(blob)
  a.href = url
  a.download = lowerName.endsWith('.xlsx') || lowerName.endsWith('.csv')
    ? filename
    : `${filename}.xlsx`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** @deprecated 请使用 downloadCoalBlob；保留兼容旧调用 */
export async function downloadCoalCsv(relativePath: string, params: Record<string, unknown>, filename: string) {
  const name = filename.endsWith('.csv') ? filename : `${filename}.csv`
  return downloadCoalBlob(relativePath, params, name)
}

/** 导出为 xlsx（首行为表头中文） */
export function exportToExcel(filename: string, sheetName: string, columns: ColDef[], rows: Record<string, unknown>[]) {
  const aoa: unknown[][] = [columns.map((c) => c.title)]
  for (const row of rows) {
    aoa.push(columns.map((c) => row[c.key] ?? ''))
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || 'Sheet1')
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`)
}

/**
 * 商品煤灰水质量表列（与「商品煤灰水质量表.xlsx」/ 原 ccoal 模块一致）
 */
export const COMMERCIAL_COLUMN_DEFS: ColDef[] = [
  { key: 'batchNo', title: '批次', width: 100 },
  { key: 'productType', title: '品种', width: 90 },
  { key: 'specification', title: '规格', width: 80 },
  { key: 'shipDate', title: '发运日期', width: 100 },
  { key: 'receiver', title: '收货人', width: 100 },
  { key: 'grossWeight', title: '折前量', width: 80 },
  { key: 'netWeight', title: '折后量', width: 80 },
  { key: 'truckCount', title: '车数', width: 64 },
  { key: 'ash', title: '灰分(Ad)', width: 88 },
  { key: 'moisture', title: '全水分(Mt)', width: 96 },
  { key: 'volatileVd', title: '挥发分(Vd)', width: 96 },
  { key: 'volatileVdaf', title: '挥发分(Vdaf)', width: 100 },
  { key: 'calorificValue', title: '发热量(Qnet,ar)', width: 112 },
  { key: 'sulfur', title: '干燥基全硫(St,d)', width: 112 },
  { key: 'yValue', title: '胶质层厚度(Y)', width: 108 },
  { key: 'gValue', title: '粘结指数(GR.I)', width: 108 },
  { key: 'profitLoss', title: '煤款盈亏', width: 88 },
  { key: 'remark', title: '备注', width: 100 },
]

/** 表头中文/英文 → 字段名 */
const COMMERCIAL_HEADER_MAP: Record<string, keyof ReturnType<typeof emptyCommercialRow>> = {
  批次: 'batchNo',
  批次号: 'batchNo',
  batchNo: 'batchNo',
  品种: 'productType',
  productType: 'productType',
  规格: 'specification',
  specification: 'specification',
  发运日期: 'shipDate',
  shipDate: 'shipDate',
  收货人: 'receiver',
  receiver: 'receiver',
  折前量: 'grossWeight',
  grossWeight: 'grossWeight',
  折后量: 'netWeight',
  netWeight: 'netWeight',
  车数: 'truckCount',
  truckCount: 'truckCount',
  '灰分(Ad)': 'ash',
  灰分: 'ash',
  ash: 'ash',
  '全水分(Mt)': 'moisture',
  全水分: 'moisture',
  moisture: 'moisture',
  '挥发分(Vd)': 'volatileVd',
  挥发分Vd: 'volatileVd',
  volatileVd: 'volatileVd',
  '挥发分(Vdaf)': 'volatileVdaf',
  挥发分Vdaf: 'volatileVdaf',
  volatileVdaf: 'volatileVdaf',
  '发热量(Qnet,ar)': 'calorificValue',
  发热量: 'calorificValue',
  calorificValue: 'calorificValue',
  '干燥基全硫(St,d)': 'sulfur',
  '硫分(St,d)': 'sulfur',
  硫分: 'sulfur',
  sulfur: 'sulfur',
  '胶质层厚度(Y)': 'yValue',
  'Y值(mm)': 'yValue',
  胶质层Y: 'yValue',
  yValue: 'yValue',
  '粘结指数(GR.I)': 'gValue',
  粘结指数G: 'gValue',
  G值: 'gValue',
  gValue: 'gValue',
  煤款盈亏: 'profitLoss',
  profitLoss: 'profitLoss',
  备注: 'remark',
  remark: 'remark',
}

function emptyCommercialRow() {
  return {
    batchNo: '',
    productType: '',
    specification: '',
    shipDate: '',
    receiver: '',
    grossWeight: undefined as number | undefined,
    netWeight: undefined as number | undefined,
    truckCount: 0,
    ash: undefined as number | undefined,
    moisture: undefined as number | undefined,
    volatileVd: undefined as number | undefined,
    volatileVdaf: undefined as number | undefined,
    calorificValue: undefined as number | undefined,
    sulfur: undefined as number | undefined,
    yValue: undefined as number | undefined,
    gValue: undefined as number | undefined,
    profitLoss: undefined as number | undefined,
    remark: undefined as string | undefined,
    dataSource: 'manual',
  }
}

/** 下载商品煤导入模板（中文表头，与桌面「商品煤灰水质量表」一致） */
export function exportCommercialImportTemplate() {
  const sample: Record<string, unknown> = {
    batchNo: '20260101',
    productType: '示例品种',
    specification: '示例规格',
    shipDate: '2026-01-01',
    receiver: '示例收货人',
    grossWeight: 100,
    netWeight: 99.5,
    truckCount: 10,
    ash: 10.5,
    moisture: 8.2,
    volatileVd: 20.1,
    volatileVdaf: 25.2,
    calorificValue: 5500,
    sulfur: 0.8,
    yValue: 12,
    gValue: 65,
    profitLoss: 0,
    remark: '示例备注',
  }
  exportToExcel('商品煤灰水质量导入模板', '模板', COMMERCIAL_COLUMN_DEFS, [sample])
}

/** 商品煤导入：支持中文表头（商品煤灰水质量表）或英文字段名 */
export function parseCommercialImportRows(buf: ArrayBuffer): Record<string, unknown>[] {
  const wb = XLSX.read(buf, { type: 'array', cellDates: true })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as unknown[][]
  if (!aoa.length) return []

  let headerIdx = 0
  for (let i = 0; i < Math.min(aoa.length, 8); i++) {
    const cells = (aoa[i] || []).map((c) => String(c ?? '').trim())
    if (cells.some((h) => h === '批次' || h === '批次号' || h === 'batchNo')) {
      headerIdx = i
      break
    }
  }

  const headers = (aoa[headerIdx] || []).map((c) => String(c ?? '').trim())
  const colMap: Partial<Record<keyof ReturnType<typeof emptyCommercialRow>, number>> = {}
  headers.forEach((h, idx) => {
    if (!h) return
    const field = COMMERCIAL_HEADER_MAP[h] ?? COMMERCIAL_HEADER_MAP[h.replace(/\s+/g, '')]
    if (field) colMap[field] = idx
  })

  if (!colMap.batchNo && !colMap.productType) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    return rows
      .map((r) => normalizeCommercialRow(r))
      .filter((r) => r.batchNo && r.productType && r.shipDate)
  }

  const out: Record<string, unknown>[] = []
  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const line = aoa[i] || []
    const pick = (field: keyof ReturnType<typeof emptyCommercialRow>) => {
      const idx = colMap[field]
      if (idx === undefined) return undefined
      return line[idx]
    }
    const raw: Record<string, unknown> = {
      batchNo: pick('batchNo'),
      productType: pick('productType'),
      specification: pick('specification'),
      shipDate: pick('shipDate'),
      receiver: pick('receiver'),
      grossWeight: pick('grossWeight'),
      netWeight: pick('netWeight'),
      truckCount: pick('truckCount'),
      ash: pick('ash'),
      moisture: pick('moisture'),
      volatileVd: pick('volatileVd'),
      volatileVdaf: pick('volatileVdaf'),
      calorificValue: pick('calorificValue'),
      sulfur: pick('sulfur'),
      yValue: pick('yValue'),
      gValue: pick('gValue'),
      profitLoss: pick('profitLoss'),
      remark: pick('remark'),
    }
    const row = normalizeCommercialRow(raw)
    if (row.batchNo && row.productType && row.shipDate) out.push(row)
  }
  return out
}

function normalizeCommercialRow(r: Record<string, unknown>) {
  const num = (v: unknown) => {
    if (v === '' || v === null || v === undefined) return undefined
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  const int = (v: unknown) => {
    const x = num(v)
    return x === undefined ? undefined : Math.round(x)
  }
  const str = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim())
  const dateStr = (v: unknown) => {
    if (v instanceof Date) return v.toISOString().slice(0, 10)
    const s = str(v)
    if (!s) return ''
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
    return s
  }
  return {
    batchNo: str(r.batchNo),
    productType: str(r.productType),
    specification: str(r.specification),
    shipDate: dateStr(r.shipDate),
    receiver: str(r.receiver),
    mineName: str(r.mineName) || undefined,
    grossWeight: num(r.grossWeight),
    netWeight: num(r.netWeight),
    truckCount: int(r.truckCount) ?? 0,
    profitLoss: num(r.profitLoss),
    remark: str(r.remark) || undefined,
    ash: num(r.ash),
    moisture: num(r.moisture),
    volatileVdaf: num(r.volatileVdaf),
    volatileVd: num(r.volatileVd),
    calorificValue: num(r.calorificValue),
    sulfur: num(r.sulfur),
    yValue: int(r.yValue),
    gValue: int(r.gValue),
    dataSource: str(r.dataSource) || 'manual',
  }
}

/**
 * 原煤煤种指标表列（与「原煤煤种指标表.xlsx」/ 原 rctype 模块一致）
 */
/** 原煤 vs 商品煤手动对比：共有指标（列名与化验表一致） */
export const PAIR_COMPARE_METRICS: {
  key: string
  label: string
  commLabel?: string
  rawOnly?: boolean
  commOnly?: boolean
}[] = [
  { key: 'ash', label: '灰分(Ad)' },
  { key: 'volatileVd', label: '挥发分(Vd)' },
  { key: 'sulfur', label: '干燥基全硫(St,d)' },
  { key: 'volatileVdaf', label: '挥发分(Vdaf)' },
  { key: 'gValue', label: 'G', commLabel: '粘结指数(GR.I)' },
  { key: 'yValue', label: '胶质层厚度(Y)' },
  { key: 'moisture', label: '全水分(Mt)', commOnly: true },
  { key: 'calorificValue', label: '发热量(Qnet,ar)', commOnly: true },
]

export const RAW_COLUMN_DEFS: ColDef[] = [
  { key: 'batchNo', title: '批次', width: 90 },
  { key: 'testDate', title: '日期', width: 100 },
  { key: 'mineName', title: '矿别', width: 90 },
  { key: 'ash', title: '灰分(Ad)', width: 88 },
  { key: 'volatileVd', title: '挥发分(Vd)', width: 96 },
  { key: 'sulfur', title: '干燥基全硫(St,d)', width: 112 },
  { key: 'volatileVdaf', title: '挥发分(Vdaf)', width: 100 },
  { key: 'gValue', title: 'G', width: 56 },
  { key: 'yValue', title: '胶质层厚度(Y)', width: 108 },
]

function emptyRawRow() {
  return {
    testDate: '',
    mineName: '',
    batchNo: '',
    ash: undefined as number | undefined,
    volatileVd: undefined as number | undefined,
    sulfur: undefined as number | undefined,
    volatileVdaf: undefined as number | undefined,
    gValue: undefined as number | undefined,
    yValue: undefined as number | undefined,
    testTime: undefined as string | undefined,
    dataSource: 'manual',
  }
}

const RAW_HEADER_MAP: Record<string, keyof ReturnType<typeof emptyRawRow>> = {
  日期: 'testDate',
  化验日期: 'testDate',
  testDate: 'testDate',
  矿别: 'mineName',
  产区矿别: 'mineName',
  mineName: 'mineName',
  批次: 'batchNo',
  批次号: 'batchNo',
  batchNo: 'batchNo',
  '灰分(Ad)': 'ash',
  灰分: 'ash',
  ash: 'ash',
  '挥发分(Vd)': 'volatileVd',
  挥发分Vd: 'volatileVd',
  volatileVd: 'volatileVd',
  '干燥基全硫(St,d)': 'sulfur',
  '硫分(St,d)': 'sulfur',
  硫分: 'sulfur',
  sulfur: 'sulfur',
  '挥发分(Vdaf)': 'volatileVdaf',
  挥发分Vdaf: 'volatileVdaf',
  volatileVdaf: 'volatileVdaf',
  G: 'gValue',
  G值: 'gValue',
  gValue: 'gValue',
  '胶质层厚度(Y)': 'yValue',
  'Y值(mm)': 'yValue',
  胶质层Y: 'yValue',
  yValue: 'yValue',
  化验时间: 'testTime',
  testTime: 'testTime',
}

/** 下载原煤导入模板（中文表头，与原煤煤种指标表一致） */
export function exportRawImportTemplate() {
  const sample: Record<string, unknown> = {
    testDate: '2026-01-01',
    mineName: '示例矿别',
    batchNo: '1',
    ash: 10.5,
    volatileVd: 20.1,
    sulfur: 0.8,
    volatileVdaf: 25.2,
    gValue: 65,
    yValue: 12,
  }
  exportToExcel('原煤煤种指标导入模板', '模板', RAW_COLUMN_DEFS, [sample])
}

/** 原煤导入：支持中文表头或英文字段名 */
export function parseRawImportRows(buf: ArrayBuffer): Record<string, unknown>[] {
  const wb = XLSX.read(buf, { type: 'array', cellDates: true })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as unknown[][]
  if (!aoa.length) return []

  let headerIdx = 0
  for (let i = 0; i < Math.min(aoa.length, 8); i++) {
    const cells = (aoa[i] || []).map((c) => String(c ?? '').trim())
    if (
      cells.some(
        (h) =>
          h === '日期' ||
          h === '化验日期' ||
          h === '矿别' ||
          h === '批次' ||
          h === '批次号' ||
          h === 'testDate'
      )
    ) {
      headerIdx = i
      break
    }
  }

  const headers = (aoa[headerIdx] || []).map((c) => String(c ?? '').trim())
  const colMap: Partial<Record<keyof ReturnType<typeof emptyRawRow>, number>> = {}
  headers.forEach((h, idx) => {
    if (!h) return
    const field = RAW_HEADER_MAP[h] ?? RAW_HEADER_MAP[h.replace(/\s+/g, '')]
    if (field) colMap[field] = idx
  })

  if (!colMap.testDate && !colMap.mineName && !colMap.batchNo) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    return rows.map((r) => normalizeRawRow(r)).filter((r) => r.testDate && r.mineName && r.batchNo)
  }

  const out: Record<string, unknown>[] = []
  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const line = aoa[i] || []
    const pick = (field: keyof ReturnType<typeof emptyRawRow>) => {
      const idx = colMap[field]
      if (idx === undefined) return undefined
      return line[idx]
    }
    const raw: Record<string, unknown> = {
      testDate: pick('testDate'),
      mineName: pick('mineName'),
      batchNo: pick('batchNo'),
      ash: pick('ash'),
      volatileVd: pick('volatileVd'),
      sulfur: pick('sulfur'),
      volatileVdaf: pick('volatileVdaf'),
      gValue: pick('gValue'),
      yValue: pick('yValue'),
      testTime: pick('testTime'),
    }
    const row = normalizeRawRow(raw)
    if (row.testDate && row.mineName && row.batchNo) out.push(row)
  }
  return out
}

function normalizeRawRow(r: Record<string, unknown>) {
  const num = (v: unknown) => {
    if (v === '' || v === null || v === undefined) return undefined
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  const int = (v: unknown) => {
    const x = num(v)
    return x === undefined ? undefined : Math.round(x)
  }
  const str = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim())
  const dateStr = (v: unknown) => {
    if (v instanceof Date) return v.toISOString().slice(0, 10)
    const s = str(v)
    if (!s) return ''
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
    return s
  }
  let testTime = str(r.testTime)
  if (testTime.includes(' ') && !testTime.includes('T')) testTime = testTime.replace(' ', 'T')
  return {
    testDate: dateStr(r.testDate),
    mineName: str(r.mineName),
    batchNo: str(r.batchNo),
    ash: num(r.ash),
    volatileVd: num(r.volatileVd),
    sulfur: num(r.sulfur),
    volatileVdaf: num(r.volatileVdaf),
    gValue: int(r.gValue),
    yValue: int(r.yValue),
    testTime: testTime || undefined,
    dataSource: str(r.dataSource) || 'manual',
  }
}

/** 生产过程检测唯一键：日期 + 时间(HH:mm) + 检测产品 */
export function normalizeProcessCoalTime(v: unknown): string {
  if (v instanceof Date) {
    const h = String(v.getHours()).padStart(2, '0')
    const m = String(v.getMinutes()).padStart(2, '0')
    return `${h}:${m}`
  }
  const s = String(v ?? '').trim()
  if (!s) return ''
  const hit = s.match(/^(\d{1,2}):(\d{2})/)
  if (hit) return `${hit[1].padStart(2, '0')}:${hit[2]}`
  return s
}

export function processCoalUniqueKey(date: unknown, time: unknown, coalName: unknown): string {
  const d = excelCellToLocalDateStr(date)
  const t = normalizeProcessCoalTime(time)
  const c = String(coalName ?? '').trim()
  if (!d || !t || !c) return ''
  return `${d}|${t}|${c}`
}

/** 生产过程检测列表/导出列 */
export const PROCESS_COAL_COLUMN_DEFS: ColDef[] = [
  { key: 'date', title: '日期' },
  { key: 'time', title: '时间' },
  { key: 'coalName', title: '检测产品' },
  { key: 'sf', title: '水分' },
  { key: 'hf', title: '灰分' },
  { key: 'cw', title: '沉物' },
  { key: 'fw', title: '浮物' },
  { key: 'zjw', title: '中间物' },
  { key: 'remark', title: '备注' },
]

function emptyProcessCoalRow() {
  return {
    date: '',
    time: '',
    coalName: '',
    sf: undefined as number | undefined,
    hf: undefined as number | undefined,
    cw: undefined as number | undefined,
    fw: undefined as number | undefined,
    zjw: undefined as number | undefined,
    remark: '',
  }
}

const PROCESS_COAL_HEADER_MAP: Record<string, keyof ReturnType<typeof emptyProcessCoalRow>> = {
  日期: 'date',
  date: 'date',
  Date: 'date',
  时间: 'time',
  time: 'time',
  Time: 'time',
  检测产品: 'coalName',
  产品: 'coalName',
  coalName: 'coalName',
  CoalName: 'coalName',
  水分: 'sf',
  sf: 'sf',
  Sf: 'sf',
  灰分: 'hf',
  hf: 'hf',
  Hf: 'hf',
  沉物: 'cw',
  cw: 'cw',
  Cw: 'cw',
  浮物: 'fw',
  fw: 'fw',
  Fw: 'fw',
  中间物: 'zjw',
  zjw: 'zjw',
  Zjw: 'zjw',
  备注: 'remark',
  remark: 'remark',
  Remark: 'remark',
}

/** 下载生产过程检测导入模板 */
export function exportProcessCoalImportTemplate() {
  const sample: Record<string, unknown> = {
    date: '2026-01-01',
    time: '08:00',
    coalName: '301',
    sf: 8.5,
    hf: 12.3,
    cw: 15.2,
    fw: 45.6,
    zjw: 20.1,
    remark: '',
  }
  exportToExcel('生产过程检测导入模板', '模板', PROCESS_COAL_COLUMN_DEFS, [sample])
}

/** 生产过程检测导入：支持中文表头或英文字段名 */
export function parseProcessCoalImportRows(buf: ArrayBuffer): Record<string, unknown>[] {
  const wb = XLSX.read(buf, { type: 'array', cellDates: false })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as unknown[][]
  if (!aoa.length) return []

  let headerIdx = 0
  for (let i = 0; i < Math.min(aoa.length, 8); i++) {
    const cells = (aoa[i] || []).map((c) => String(c ?? '').trim())
    if (cells.some((h) => h === '日期' || h === 'date' || h === 'Date' || h === '检测产品' || h === 'coalName')) {
      headerIdx = i
      break
    }
  }

  const headers = (aoa[headerIdx] || []).map((c) => String(c ?? '').trim())
  const colMap: Partial<Record<keyof ReturnType<typeof emptyProcessCoalRow>, number>> = {}
  headers.forEach((h, idx) => {
    if (!h) return
    const field = PROCESS_COAL_HEADER_MAP[h] ?? PROCESS_COAL_HEADER_MAP[h.replace(/\s+/g, '')]
    if (field) colMap[field] = idx
  })

  if (!colMap.date && !colMap.coalName) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    return rows.map((r) => normalizeProcessCoalRow(r)).filter((r) => r.date && r.coalName && r.time)
  }

  const out: Record<string, unknown>[] = []
  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const line = aoa[i] || []
    const pick = (field: keyof ReturnType<typeof emptyProcessCoalRow>) => {
      const idx = colMap[field]
      if (idx === undefined) return undefined
      return line[idx]
    }
    const row = normalizeProcessCoalRow({
      date: pick('date'),
      time: pick('time'),
      coalName: pick('coalName'),
      sf: pick('sf'),
      hf: pick('hf'),
      cw: pick('cw'),
      fw: pick('fw'),
      zjw: pick('zjw'),
      remark: pick('remark'),
    })
    if (row.date && row.coalName && row.time) out.push(row)
  }
  return out
}

function normalizeProcessCoalRow(r: Record<string, unknown>) {
  const num = (v: unknown) => {
    if (v === '' || v === null || v === undefined) return undefined
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  const str = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim())
  const dateStr = (v: unknown) => excelCellToLocalDateStr(v)
  const timeStr = (v: unknown) => normalizeProcessCoalTime(v)
  return {
    date: dateStr(r.date),
    time: timeStr(r.time),
    coalName: str(r.coalName),
    sf: num(r.sf),
    hf: num(r.hf),
    cw: num(r.cw),
    fw: num(r.fw),
    zjw: num(r.zjw),
    remark: str(r.remark),
  }
}
