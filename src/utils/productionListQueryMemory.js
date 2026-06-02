/** 生产分析页列表筛选条件记忆（刷新/重新进入仍保留，避免「库里有数、列表为空」） */

const prefix = 'prod-list-query:'

export function loadProductionListQuery(pageKey, defaults = {}) {
  try {
    const raw = sessionStorage.getItem(prefix + pageKey)
    if (!raw) return { ...defaults }
    return { ...defaults, ...JSON.parse(raw) }
  } catch {
    return { ...defaults }
  }
}

export function saveProductionListQuery(pageKey, query) {
  try {
    sessionStorage.setItem(prefix + pageKey, JSON.stringify(query))
  } catch {
    /* quota / private mode */
  }
}
