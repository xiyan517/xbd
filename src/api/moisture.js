import http from '@/axios'

export const GetAshGrades = (data) => {
  return http.post({
    url: '/api/MoistureGrade/GetMoistures',
    data
  })
}

export const Add = (data) => {
  const body = { ...(data || {}) }
  delete body.moistureId
  return http.post({
    url: '/api/MoistureGrade/Add',
    data: body
  })
}

export const Edit = (data) => {
  return http.post({
    url: '/api/MoistureGrade/Edit',
    data
  })
}

export const Del = (moistureId) => {
  return http.post({
    url: `/api/MoistureGrade/Del?moistureId=${moistureId}`
  })
}

export const GetCoalTypeSelectList = () => {
  return http.get({
    url: '/api/Common/GetTypeLists?type=原煤'
  })
}
