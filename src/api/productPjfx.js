import http from '@/axios'

/** 重选工艺性能评定-记录分页列表 */
export const GetZxRecordPage = (data) => {
  return http.post({ url: '/api/ProductPJFX/GetZxRecordPage', data })
}

/** 重选工艺性能评定-记录详情 */
export const GetZxRecordById = (id) => {
  return http.get({ url: '/api/ProductPJFX/GetZxRecordById', params: { id } })
}

/** 重选工艺性能评定-完整详情 */
export const GetZxRecordDetail = (id) => {
  return http.get({ url: '/api/ProductPJFX/GetZxRecordDetail', params: { id } })
}

/** 重选工艺性能评定-保存完整填报 */
export const SaveZxRecordFull = (data) => {
  return http.post({ url: '/api/ProductPJFX/SaveZxRecordFull', data })
}

/** 重选工艺性能评定-保存记录 */
export const SaveZxRecord = (data) => {
  return http.post({ url: '/api/ProductPJFX/SaveZxRecord', data })
}

/** 重选工艺性能评定-删除记录 */
export const DeleteZxRecord = (id) => {
  return http.post({ url: `/api/ProductPJFX/DeleteZxRecord?id=${id}` })
}

/** 标准指标与评价口径-分页列表 */
export const GetStandardIndicatorPage = (data) => {
  return http.post({ url: '/api/ProductPJFX/GetStandardIndicatorPage', data })
}

/** 标准指标与评价口径-详情 */
export const GetStandardIndicatorById = (id) => {
  return http.get({ url: '/api/ProductPJFX/GetStandardIndicatorById', params: { id } })
}

/** 标准指标与评价口径-筛选项元数据 */
export const GetStandardIndicatorMeta = () => {
  return http.get({ url: '/api/ProductPJFX/GetStandardIndicatorMeta' })
}

/** 工艺效果评价（破碎+筛分）-分页列表 */
export const GetProcessEffectEvalPage = (data) => {
  return http.post({ url: '/api/ProductPJFX/GetProcessEffectEvalPage', data })
}

/** 工艺效果评价（破碎+筛分）-筛选项元数据 */
export const GetProcessEffectEvalMeta = () => {
  return http.get({ url: '/api/ProductPJFX/GetProcessEffectEvalMeta' })
}

/** 破碎评价-完整详情 */
export const GetCrushingEvalDetail = (id) => {
  return http.get({ url: '/api/ProductPJFX/GetCrushingEvalDetail', params: { id } })
}

/** 破碎评价-分页列表 */
export const GetCrushingEvalPage = (data) => {
  return http.post({ url: '/api/ProductPJFX/GetCrushingEvalPage', data })
}

/** 筛分评价-分页列表 */
export const GetScreeningEvalPage = (data) => {
  return http.post({ url: '/api/ProductPJFX/GetScreeningEvalPage', data })
}

/** 筛分评价-完整详情 */
export const GetScreeningEvalDetail = (id) => {
  return http.get({ url: '/api/ProductPJFX/GetScreeningEvalDetail', params: { id } })
}

/** 评价任务-分页列表 */
export const GetEvaluationTaskPage = (data) => {
  return http.post({ url: '/api/ProductPJFX/GetEvaluationTaskPage', data })
}

/** 评价任务-完整详情（v5 全流程） */
export const GetEvaluationTaskDetail = (id) => {
  return http.get({ url: '/api/ProductPJFX/GetEvaluationTaskDetail', params: { id } })
}

/** 评价任务-保存完整填报数据 */
export const SaveEvaluationTaskFull = (data) => {
  return http.post({ url: '/api/ProductPJFX/SaveEvaluationTaskFull', data })
}
