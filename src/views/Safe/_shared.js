export const RISK_LABELS = { 1: '低风险', 2: '一般风险', 3: '较大风险', 4: '重大风险' }

/** 隐患类型（固定选项） */
export const DANGER_TYPES = [
  '机械伤害',
  '电气故障',
  '粉尘爆炸',
  '瓦斯积聚',
  '高处坠落',
  '其他'
]

/** LEC 填写说明（展示用） */
export const LEC_LEVEL_RULES = [
  { range: 'D < 20', label: '低风险', level: 1 },
  { range: '20 ≤ D < 70', label: '一般风险', level: 2 },
  { range: '70 ≤ D < 160', label: '较大风险', level: 3 },
  { range: 'D ≥ 160', label: '重大风险', level: 4 }
]

export const LEC_PARAM_HINTS = {
  l: { title: 'L — 事故发生的可能性', low: '极不可能 (0.5)', mid: '偶尔可能 (3)', high: '完全可能 (10)' },
  e: { title: 'E — 人员暴露于危险环境的频率', low: '每年几次 (0.5)', mid: '每天几次 (6)', high: '持续暴露 (10)' },
  c: { title: 'C — 事故后果的严重程度', low: '轻微伤害 (1)', mid: '严重伤害 (7)', high: '多人死亡 (15)' }
}

/** LEC 风险等级标签色：低/一般/较大/重大 */
export function riskTagType(level) {
  const map = { 1: 'success', 2: 'warning', 3: '', 4: 'danger' }
  return map[Number(level)] ?? 'info'
}
export const DANGER_STATUS = {
  0: '新登记',
  1: '已派发',
  2: '整改中',
  3: '待验收',
  4: '已关闭',
  5: '已驳回'
}
export const AREA_STATUS = { 0: '正常', 1: '预警', 2: '报警' }
export const INSPECTION_STATUS = { 0: '待整改', 1: '已闭环' }
export const ALARM_LEVEL = { 1: '提示', 2: '警告', 3: '严重' }

/** Element Plus el-tag type：1 提示(info) / 2 警告(warning) / 3 严重(danger) */
export function alarmLevelTagType(level) {
  const map = { 1: 'info', 2: 'warning', 3: 'danger' }
  return map[Number(level)] || 'info'
}

export const RULE_TYPE_LABELS = {
  dust_limit: '浓度限值(mg/m³)',
  noise_limit: '噪声限值(dB)',
  danger_overdue: '超期分级(天)',
  env_exceed_pct: '超标分级(%)'
}

/**
 * 将上传接口返回的相对路径转为浏览器可访问的完整地址。
 * 文件物理目录：API 项目下 wwwroot/{yyyy-MM-dd}/{guid}.扩展名
 * 库中存的路径示例：/2026-05-21/xxxxxxxx.jpg
 */
export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return ''
  if (/^https?:\/\//i.test(url)) return url
  let base = (import.meta.env.VITE_API_BASE_PATH || '').replace(/\/$/, '')
  // 本地 dev 时 VITE_API_BASE_PATH 常为空，图片会错误请求到 Vite 端口；回退到 API 地址
  if (!base && import.meta.env.DEV) {
    base = 'http://127.0.0.1:7290'
  }
  return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`
}

export function flattenAreas(nodes, list = []) {
  if (!Array.isArray(nodes)) return list
  for (const n of nodes) {
    list.push({ id: n.id, name: n.name })
    if (n.children?.length) flattenAreas(n.children, list)
  }
  return list
}
