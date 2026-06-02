/** 生产管理数值校验：允许 0，仅禁止负数 */

export function hasNegativeNumber(...values) {
  return values.some((v) => v != null && v !== '' && Number(v) < 0)
}
