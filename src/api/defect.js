import http from '@/axios'

/** 保存缺陷登记（新增/编辑） */
export const SaveDefect = (data) => {
  return http.post({
    url: `/api/Defect/SaveDefect`,
    data
  })
}

/** 分页查询缺陷列表 */
export const GetDefectList = (data) => {
  return http.post({
    url: `/api/Defect/GetDefectList`,
    data
  })
}

/** 缺陷详情（含整改、消除信息） */
export const GetDefectDetail = (rowId) => {
  return http.get({
    url: `/api/Defect/GetDefectDetail?rowId=${rowId}`
  })
}

/** 缺陷流程操作（整改中 / 待验收 / 已消除 等状态流转及字段） */
export const SaveDefectWorkflow = (data) => {
  return http.post({
    url: `/api/Defect/SaveDefectWorkflow`,
    data
  })
}

/** 派发整改可选用户（角色名含「整改」） */
export const GetRectifyCandidates = () => {
  return http.get({
    url: `/api/Defect/GetRectifyCandidates`
  })
}
