/** 生产消耗计算（与后端 ProductionConsumptionBusinessRules / Excel 公式一致） */

function round2(n) {
  if (n == null || Number.isNaN(n)) return null
  return Math.round(n * 100) / 100
}

export function totalScreening(screening, screeningExtra) {
  return (screening ?? 0) + (screeningExtra ?? 0)
}

/** 吨煤电耗 = 电耗 / (筛选量B + 筛选量C) */
export function electricityPerTon(screening, screeningExtra, electricity) {
  const denom = totalScreening(screening, screeningExtra)
  if (denom <= 0 || electricity == null) return null
  return round2(electricity / denom)
}

/** 吨煤水耗 = 水耗 / 入洗量 */
export function waterPerTon(washing, water) {
  if (washing == null || washing <= 0 || water == null) return null
  return round2(water / washing)
}

/** 吨煤介耗 kg/t = 介耗×1000 / 入洗量 */
export function mediumPerTonKg(washing, medium) {
  if (washing == null || washing <= 0 || medium == null) return null
  return round2((medium * 1000) / washing)
}

/** 吨煤药耗（絮凝剂）g/t */
export function flocculantPerTonG(washing, flocculant) {
  if (washing == null || washing <= 0 || flocculant == null) return null
  if (flocculant === 0) return 0
  return round2((flocculant * 25 * 1000) / washing)
}

/** 吨煤药耗（凝聚剂）g/t */
export function coagulantPerTonG(washing, coagulant) {
  if (washing == null || washing <= 0 || coagulant == null) return null
  if (coagulant === 0) return 0
  return round2((coagulant * 25 * 1000) / washing)
}

/** 入洗率(%) = 入洗量 / 筛选量B */
export function washRate(screening, washing) {
  if (screening == null || screening <= 0 || washing == null) return null
  return Math.round((washing / screening) * 1000) / 10
}

export function calcDerived(row) {
  return {
    electricityPerTon: electricityPerTon(row.screening, row.screeningExtra, row.electricity),
    waterPerTon: waterPerTon(row.washing, row.water),
    mediumPerTonKg: mediumPerTonKg(row.washing, row.medium),
    flocculantPerTonG: flocculantPerTonG(row.washing, row.flocculant),
    coagulantPerTonG: coagulantPerTonG(row.washing, row.coagulant),
    washRate: washRate(row.screening, row.washing)
  }
}
