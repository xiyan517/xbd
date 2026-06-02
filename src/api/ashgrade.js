import http from '@/axios'

export const GetAshGrades = (data) => {
  return http.post({
    url: '/api/AshGrade/GetAshGrades',
    data
  })
}

export const Add = (data) => {
  const body = { ...(data || {}) }
  delete body.ashId
  return http.post({
    url: '/api/AshGrade/Add',
    data: body
  })
}

export const Edit = (data) => {
  return http.post({
    url: '/api/AshGrade/Edit',
    data
  })
}

export const Del = (ashId) => {
  return http.post({
    url: `/api/AshGrade/Del?ashId=${ashId}`
  })
}

export const GetCoalTypeSelectList = () => {
  return http.get({
    url: '/api/Common/GetTypeLists?type=原煤'
  })
}
