import http from '@/axios'

/** 生产评价（原 lh_fzjc / vue3demo Score 模块）→ /api/Score/* */

export const getScoreIndicatorType = () =>
  http.post({ url: '/api/Score/GetScoreIndicatorType' })

export const getScoreStandard = () =>
  http.post({ url: '/api/Score/GetScoreStandard' })

export const deleteScoreIndicator = (rowId) =>
  http.post({ url: '/api/Score/DeleteScoreIndicator', params: { rowId } })

export const saveScoreIndicator = (data) =>
  http.post({ url: '/api/Score/SaveScoreIndicator', data })

export const getProductionOverview = (month) =>
  http.get({ url: '/api/Score/GetProductionOverview', params: { month } })

export const getIndicatorScoresByType = (month) =>
  http.get({ url: '/api/Score/GetIndicatorScoresByType', params: { month } })

export const getIndicatorDataByType = (indicatorType, year) =>
  http.get({ url: '/api/Score/GetIndicatorDataByType', params: { indicatorType, year } })

export const getScoretop = (month) =>
  http.post({ url: '/api/Score/GetScoretop', params: { month } })

export const getScoreByMonth = (month) =>
  http.get({ url: '/api/Score/GetScoreByMonth', params: { month } })

export const getScoreBulkMaterial = (month) =>
  http.get({ url: '/api/Score/GetScoreBulkMaterial', params: { month } })

export const getScorCoalAshStatistics = (month) =>
  http.get({ url: '/api/Score/GetScorCoalAshStatistics', params: { month } })

export const getScoreData = (params) =>
  http.get({ url: '/api/Score/GetScoreData', params })

export const getListData = (params) =>
  http.get({ url: '/api/Score/GetListData', params })

export const getTableData = (data) =>
  http.post({ url: '/api/Score/GetTableData', data })

export const getIndicatorNames = (month, indicatorType) =>
  http.get({ url: '/api/Score/GetIndicatorNames', params: { month, indicatorType } })

export const saveScoreAll = (data) =>
  http.post({ url: '/api/Score/SaveScoreAll', data })

export const getManageWord = (dateMonth) =>
  http.post({ url: `/api/Score/GetManageWord?dateMonth=${dateMonth}` })

export const uploadTaskSupervisorExcel = (file) => {
  const form = new FormData()
  form.append('file', file)
  return http.post({
    url: '/api/Score/UploadTaskSupervisorExcel',
    data: form,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

/** 与 vue3demo @/api/socre 命名保持一致，便于 1:1 页面迁移 */
export const GetScoreIndicatorType = getScoreIndicatorType
export const GetScoreStandard = getScoreStandard
export const DeleteScoreIndicator = deleteScoreIndicator
export const SaveScoreIndicator = saveScoreIndicator
export const GetProductionOverview = getProductionOverview
export const GetIndicatorScoresByType = getIndicatorScoresByType
export const GetIndicatorDataByType = getIndicatorDataByType
export const GetScoretop = getScoretop
export const GetScoreByMonth = getScoreByMonth
export const GetScoreBulkMaterial = getScoreBulkMaterial
export const GetScorCoalAshStatistics = getScorCoalAshStatistics
export const GetScoreData = getScoreData
export const GetListData = getListData
export const GetTableData = getTableData
export const GetIndicatorNames = getIndicatorNames
export const SaveScoreAll = saveScoreAll
export const GetManageWord = getManageWord
