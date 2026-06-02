import http from '@/axios'

export const getUniverTemplates = (univerType = 'Sheet', modulesName = 'all') => {
  return http.get({
    url: '/api/OnlineUniverTemplate/GetTemplates',
    params: { univerType, modulesName },
  })
}

export const getUniverTemplateDetail = (univerType, modulesName) => {
  return http.get({
    url: '/api/OnlineUniverTemplate/GetTemplateDetail',
    params: { univerType, modulesName },
  })
}

export const saveUniverTemplate = (data) => {
  return http.post({
    url: '/api/OnlineUniverTemplate/SaveTemplate',
    data,
  })
}
