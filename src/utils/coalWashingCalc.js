/** 与后端 CoalWashingService 一致的产率计算 */

export function calcCleanCoalYield(screening, cleanCoal) {
  const s = Number(screening)
  const c = Number(cleanCoal)
  if (!s || s <= 0 || cleanCoal == null) return null
  return Math.round((c / s) * 10000) / 100
}

export function calcRawGangueRate(screening, gangueWash, washTds) {
  const s = Number(screening)
  if (!s || s <= 0 || gangueWash == null) return null
  const g = Number(gangueWash) || 0
  const w = washTds == null ? 0 : Number(washTds) || 0
  return Math.round(((g + w) / s) * 10000) / 100
}

export function calcWashGangueRate(washing, gangueWash) {
  const w = Number(washing)
  if (!w || w <= 0 || gangueWash == null) return null
  return Math.round((Number(gangueWash) / w) * 10000) / 100
}

export function calcWashRate(screening, washing) {
  const s = Number(screening)
  const w = Number(washing)
  if (!s || s <= 0 || washing == null) return null
  return Math.round((w / s) * 10000) / 100
}

export function fmtPct(v) {
  if (v == null || v === '') return '#DIV/0!'
  return `${Number(v).toFixed(1)}%`
}
