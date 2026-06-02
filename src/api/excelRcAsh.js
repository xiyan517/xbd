import http from '@/axios'

export const SaveRcAsh = (data) => {
  return http.post({
    url: '/api/ExcelRcAsh/SaveRcAsh',
    data
  })
}

export const GetJsonData = (dateStr, typeStr) => {
  return http.get({
    url: `/api/ExcelRcAsh/GetJsonData?dateStr=${dateStr}&typeStr=${typeStr}`
  })
}

export const GetJsonDataById = (rowId) => {
  return http.get({
    url: `/api/ExcelRcAsh/GetJsonData?RowId=${rowId}`
  })
}

export const RcAshFlowAdds = (data) => {
  return http.post({
    url: '/api/RcAshFlow/Adds',
    data
  })
}
