import { DANGER_STATUS, RISK_LABELS, DANGER_TYPES } from './_shared'

/** 区域下拉（options 为 flattenAreas 结果） */
export function areaSelectSchema(areaOptions, width = '140px') {
  return {
    field: 'areaId',
    label: '区域',
    component: 'Select',
    componentProps: {
      clearable: true,
      placeholder: '全部',
      style: { width },
      options: (areaOptions || []).map((a) => ({ label: a.name, value: a.id }))
    }
  }
}

export function dateSchema(field, label, width = '160px') {
  return {
    field,
    label,
    component: 'DatePicker',
    componentProps: {
      type: 'date',
      valueFormat: 'YYYY-MM-DD',
      clearable: true,
      style: { width }
    }
  }
}

export function inputSchema(field, label, width = '140px') {
  return {
    field,
    label,
    component: 'Input',
    componentProps: {
      clearable: true,
      style: { width }
    }
  }
}

/** 数字枚举 Map → Select options */
export function selectFromMapSchema(field, label, map, width = '120px') {
  return {
    field,
    label,
    component: 'Select',
    componentProps: {
      clearable: true,
      placeholder: '全部',
      style: { width },
      options: Object.entries(map).map(([value, lb]) => ({
        label: lb,
        value: Number(value)
      }))
    }
  }
}

export function selectStringOptionsSchema(field, label, items, width = '130px') {
  return {
    field,
    label,
    component: 'Select',
    componentProps: {
      clearable: true,
      placeholder: '全部',
      style: { width },
      options: (items || []).map((t) => ({ label: t, value: t }))
    }
  }
}

export const inspectionSearchSchema = (areaOptions) => [
  areaSelectSchema(areaOptions),
  dateSchema('startDate', '日期起'),
  dateSchema('endDate', '日期止'),
  {
    field: 'result',
    label: '结果',
    component: 'Select',
    componentProps: {
      clearable: true,
      placeholder: '全部',
      style: { width: '100px' },
      options: [
        { label: '正常', value: 0 },
        { label: '异常', value: 1 }
      ]
    }
  }
]

export const dangerSearchSchema = (areaOptions) => [
  selectFromMapSchema('status', '状态', DANGER_STATUS),
  areaSelectSchema(areaOptions, '130px'),
  selectFromMapSchema('riskLevel', '风险等级', RISK_LABELS, '110px')
]

export const accidentSearchSchema = () => [
  inputSchema('location', '地点', '160px'),
  selectStringOptionsSchema('accidentType', '类型', DANGER_TYPES),
  dateSchema('startDate', '日期起'),
  dateSchema('endDate', '日期止')
]

export const envSearchSchema = (areaOptions) => [
  areaSelectSchema(areaOptions, '130px'),
  {
    field: 'compliant',
    label: '达标',
    component: 'Select',
    componentProps: {
      clearable: true,
      placeholder: '全部',
      style: { width: '100px' },
      options: [
        { label: '达标', value: 1 },
        { label: '超标', value: 0 }
      ]
    }
  }
]

export const alarmHistorySearchSchema = () => [
  inputSchema('alarmType', '类型', '120px'),
  inputSchema('deviceCode', '设备', '120px'),
  dateSchema('startDate', '起', '160px'),
  dateSchema('endDate', '止', '160px')
]

/** 将 Search 回传条件写入 query（未出现的字段置空） */
export function mergeSearchIntoQuery(query, data, fields, defaults = {}) {
  for (const key of fields) {
    if (data && Object.prototype.hasOwnProperty.call(data, key)) {
      query[key] = data[key]
    } else {
      query[key] = defaults[key] !== undefined ? defaults[key] : null
    }
  }
}
