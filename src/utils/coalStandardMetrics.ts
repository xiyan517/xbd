/** 商品煤判定标准：指标字段与展示名 */

export const COMMERCIAL_STANDARD_METRICS = [

  { label: '灰分(Ad)', minKey: 'ashMin', maxKey: 'ashMax', unit: '%', precision: 2 },

  { label: '全水分(Mt)', minKey: 'moistureMin', maxKey: 'moistureMax', unit: '%', precision: 2 },

  { label: '干燥基全硫(St,d)', minKey: 'sulfurMin', maxKey: 'sulfurMax', unit: '%', precision: 2 },

  { label: '发热量(Qnet,ar)', minKey: 'calorificMin', maxKey: 'calorificMax', unit: '', precision: 2 },

  { label: '挥发分(Vdaf)', minKey: 'volatileVdafMin', maxKey: 'volatileVdafMax', unit: '%', precision: 2 },

  { label: '挥发分(Vd)', minKey: 'volatileVdMin', maxKey: 'volatileVdMax', unit: '%', precision: 2 },

  { label: '粘结指数(G)', minKey: 'gMin', maxKey: 'gMax', unit: '', precision: 0 },

  { label: '胶质层(Y)', minKey: 'yMin', maxKey: 'yMax', unit: 'mm', precision: 0 },

] as const



export const RAW_STANDARD_METRICS = [

  { label: '灰分(Ad)', minKey: 'ashMin', maxKey: 'ashMax', unit: '%', precision: 2 },

  { label: '干燥基全硫(St,d)', minKey: 'sulfurMin', maxKey: 'sulfurMax', unit: '%', precision: 2 },

  { label: '挥发分(Vd)', minKey: 'volatileVdMin', maxKey: 'volatileVdMax', unit: '%', precision: 2 },

  { label: '挥发分(Vdaf)', minKey: 'volatileVdafMin', maxKey: 'volatileVdafMax', unit: '%', precision: 2 },

  { label: 'G值', minKey: 'gMin', maxKey: 'gMax', unit: '', precision: 0 },

  { label: '胶质层(Y)', minKey: 'yMin', maxKey: 'yMax', unit: 'mm', precision: 0 },

] as const



export function metricHasLimit(model: Record<string, unknown>, minKey: string, maxKey: string) {

  const lo = model[minKey]

  const hi = model[maxKey]

  return (lo != null && lo !== '') || (hi != null && hi !== '')

}



export function activeCommercialMetricLabels(row: Record<string, unknown>) {

  return COMMERCIAL_STANDARD_METRICS.filter((m) => metricHasLimit(row, m.minKey, m.maxKey)).map((m) => m.label)

}



export function activeRawMetricLabels(row: Record<string, unknown>) {

  return RAW_STANDARD_METRICS.filter((m) => metricHasLimit(row, m.minKey, m.maxKey)).map((m) => m.label)

}

/** 化验字段 key → 中文（超标预警列表/筛选） */
export const COAL_VIOLATION_FIELD_LABELS: Record<string, string> = {
  ash: '灰分',
  moisture: '全水分',
  sulfur: '硫分',
  calorificValue: '发热量',
  volatileVdaf: '挥发分(Vdaf)',
  volatileVd: '挥发分(Vd)',
  gValue: 'G值',
  yValue: 'Y值',
}

export function formatCoalDataType(dataType: string | null | undefined) {
  if (dataType === 'raw') return '原煤'
  if (dataType === 'commercial') return '商品煤'
  return dataType || '—'
}

export function formatViolationFieldLabel(key: string) {
  return COAL_VIOLATION_FIELD_LABELS[key] ?? key
}

export function formatViolationFieldKeys(keys: string[] | null | undefined) {
  if (!keys?.length) return '—'
  return keys.map((k) => formatViolationFieldLabel(k)).join('、')
}

