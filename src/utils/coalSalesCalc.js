/** 商品煤销售计算（与后端 CoalSalesService 汇总一致，不入库） */

function round2(n) {
  if (n == null || Number.isNaN(n)) return null
  return Math.round(n * 100) / 100
}

export function truckTotalTonnage(mixed, lump) {
  return (mixed ?? 0) + (lump ?? 0)
}

export function totalSales(train, mixed, lump) {
  return (train ?? 0) + truckTotalTonnage(mixed, lump)
}

export function totalGangue(g1, g2) {
  return (g1 ?? 0) + (g2 ?? 0)
}

export function trainRatioPct(train, mixed, lump) {
  const tot = totalSales(train, mixed, lump)
  if (tot <= 0) return null
  return Math.round(((train ?? 0) / tot) * 1000) / 10
}

export function truckRatioPct(train, mixed, lump) {
  const tot = totalSales(train, mixed, lump)
  if (tot <= 0) return null
  return Math.round((truckTotalTonnage(mixed, lump) / tot) * 1000) / 10
}

export function calcDerived(row) {
  return {
    truckTotalTonnage: round2(truckTotalTonnage(row.truckMixedTonnage, row.truckLumpTonnage)),
    totalSales: round2(totalSales(row.trainTonnage, row.truckMixedTonnage, row.truckLumpTonnage)),
    totalGangue: round2(totalGangue(row.gangueCompany1Tonnage, row.gangueCompany2Tonnage)),
    trainRatioPct: trainRatioPct(row.trainTonnage, row.truckMixedTonnage, row.truckLumpTonnage),
    truckRatioPct: truckRatioPct(row.trainTonnage, row.truckMixedTonnage, row.truckLumpTonnage)
  }
}
