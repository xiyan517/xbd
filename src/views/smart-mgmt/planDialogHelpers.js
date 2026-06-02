function isRecord(v) {
  return v !== null && typeof v === 'object'
}

/** 将 GetTypeLists 返回的树或平面列表规范为表格行（兼容 Id/TypeName、children 子树） */
export function rowsFromTypeListApi(data) {
  const out = []
  const walk = (nodes) => {
    if (!Array.isArray(nodes)) return
    for (const raw of nodes) {
      if (!isRecord(raw)) continue
      const id = raw.id ?? raw.Id
      const name = raw.typeName ?? raw.TypeName
      const idNum = id != null && id !== '' ? Number(id) : NaN
      const label = name != null ? String(name).trim() : ''
      if (!Number.isNaN(idNum) && label !== '') {
        out.push({ typeId: idNum, typeName: label, volume: 0 })
      }
      const ch = raw.children
      if (Array.isArray(ch) && ch.length) walk(ch)
    }
  }
  walk(data)
  return out
}

export function rowsFromPlanDetails(arr) {
  if (!Array.isArray(arr)) return []
  return arr.map((raw) => {
    if (!isRecord(raw)) {
      return { typeId: 0, typeName: '', volume: 0 }
    }
    const id = raw.typeId ?? raw.TypeId
    const name = raw.typeName ?? raw.TypeName
    const vol = raw.volume ?? raw.Volume
    return {
      typeId: id != null && id !== '' ? Number(id) : 0,
      typeName: name != null ? String(name) : '',
      volume: vol != null && vol !== '' ? Number(vol) : 0
    }
  })
}

export function splitPlanDetailsPayload(body) {
  const d = isRecord(body) ? body : {}
  return {
    romCoals: rowsFromPlanDetails(d.romCoals ?? d.RomCoals),
    rawCoals: rowsFromPlanDetails(d.rawCoals ?? d.RawCoals),
    productCoals: rowsFromPlanDetails(d.productCoals ?? d.ProductCoals)
  }
}
