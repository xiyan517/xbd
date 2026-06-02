import dayjs from 'dayjs'

export const WORKSHOPS = ['快装', '筛分', '主洗', '电工']

export const CAUSE_CATEGORIES = [
  '机械故障',
  '电气故障',
  '工艺问题',
  '操作失误',
  '外部因素',
  '检修维护',
  '未分类'
]

export function unwrapApi(res) {
  if (res == null) return null
  if (res.code !== undefined && res.code !== 200) {
    throw new Error(res.msg || res.message || '请求失败')
  }
  return res.data !== undefined ? res.data : res
}

export function defaultMonth() {
  return dayjs().format('YYYY-MM')
}

/** 本月 1 日～月末（含当月未来日期，便于查看已插入的 PLC 日数据） */
export function defaultDateRange() {
  return [
    dayjs().startOf('month').format('YYYY-MM-DD'),
    dayjs().endOf('month').format('YYYY-MM-DD')
  ]
}

export function causeTagType(cause) {
  const map = {
    '机械故障': 'danger',
    '电气故障': 'warning',
    '工艺问题': 'info',
    '操作失误': 'info',
    '外部因素': 'warning',
    '检修维护': 'success',
    '未分类': 'info'
  }
  return map[cause] || 'info'
}

/** 停机原因 — 图表配色（与 causeTagType 语义一致） */
export const CAUSE_CHART_COLORS = {
  机械故障: '#f5222d',
  电气故障: '#fa8c16',
  工艺问题: '#1890ff',
  操作失误: '#13c2c2',
  外部因素: '#eb2f96',
  检修维护: '#52c41a',
  未分类: '#909399'
}

const CAUSE_CHART_FALLBACK = ['#722ed1', '#2f54eb', '#faad14', '#a0d911']

export function causeChartColor(cause, index = 0) {
  if (cause && CAUSE_CHART_COLORS[cause]) return CAUSE_CHART_COLORS[cause]
  return CAUSE_CHART_FALLBACK[index % CAUSE_CHART_FALLBACK.length]
}

/** 图表内文字字号（与 sbfx-typography.less 一致） */
export const SBFX_CHART_FONT = Object.freeze({
  axis: 12,
  legend: 12,
  tooltip: 13,
  label: 12,
  name: 12,
  empty: 13
})

export function emptyChart(hint = '暂无数据') {
  return {
    graphic: {
      type: 'text',
      left: 'center',
      top: 'middle',
      style: { text: hint, fill: '#909399', fontSize: SBFX_CHART_FONT.empty }
    },
    series: []
  }
}

export function resizeCharts(instances) {
  instances?.forEach((c) => c?.resize?.())
}

export function disposeCharts(instances) {
  while (instances?.length) instances.pop()?.dispose()
}

/** 解析 /api/Equipment/GetEquipmentList 返回（equ_base_info） */
export function parseEquipmentListPayload(data) {
  if (data == null || data === '') return []
  let obj = data
  if (typeof data === 'string') {
    try {
      obj = JSON.parse(data)
    } catch {
      return []
    }
  }
  if (Array.isArray(obj)) return obj
  const list = obj?.data ?? obj?.Data
  return Array.isArray(list) ? list : []
}

/** 设备全生命周期 — 设备信息（Code/Name） */
export async function loadEquBaseEquipmentOptions(getListFn) {
  const res = await getListFn({
    PageIndex: 1,
    PageSize: 5000,
    name: '',
    principalUser: ''
  })
  if (res?.code !== undefined && res.code !== 200) {
    throw new Error(res.msg || res.message || '设备列表加载失败')
  }
  const list = parseEquipmentListPayload(res?.data ?? res)
  return list
    .filter((r) => !(r.IsDeleted ?? r.isDeleted))
    .map((r) => {
      const equipmentCode = String(r.Code ?? r.code ?? '').trim()
      const equipmentName = String(r.Name ?? r.name ?? '').trim()
      return { equipmentCode, equipmentName, id: r.Id ?? r.id }
    })
    .filter((x) => x.equipmentName)
    .sort((a, b) => a.equipmentName.localeCompare(b.equipmentName, 'zh-CN'))
}
