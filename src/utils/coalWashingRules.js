/**
 * 原煤入洗业务规则（与后端 CoalWashingBusinessRules.cs 保持一致）。
 * 保存、导入确认前调用；勿在数据库 CHECK 中重复约束。
 */
import { hasNegativeNumber } from '@/utils/productionNumeric'

export const COAL_WASHING_SHIFTS = ['0点班', '8点班', '4点班']

/** @returns {string|null} 通过返回 null，否则返回错误说明 */
export function validateCoalWashingPayload(p) {
  if (!p?.recordDate) return '请填写日期'
  if (!p?.shift) return '请填写班次'
  if (!COAL_WASHING_SHIFTS.includes(p.shift)) return '班次须为：0点班、8点班、4点班'

  if (p.screening == null || p.washing == null || p.cleanCoal == null || p.gangueWash == null) {
    return '请填写筛选量、入洗量、块精煤产量、入洗矸石量'
  }

  if (
    hasNegativeNumber(
      p.screening,
      p.bypass,
      p.washing,
      p.mixedCoal,
      p.cleanCoal,
      p.gangueWash,
      p.bypassTds,
      p.washTds,
      p.slime,
      p.flocculant,
      p.coagulant,
      p.mediumCost,
      p.slimeBoard,
      p.runningTime
    )
  ) {
    return '数值不能为负数'
  }

  if (Number(p.screening) > 0 && Number(p.washing) > Number(p.screening)) {
    return '入洗量不能大于筛选量'
  }

  return null
}
