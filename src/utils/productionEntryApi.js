import http from '@/axios'

export function createProductionEntryApi(base) {
  return {
    get: (id) => http.get({ url: `${base}/record/${id}` }),
    create: (data) => http.post({ url: `${base}/record`, data }),
    update: (id, data) => http.put({ url: `${base}/record/${id}`, data }),
  }
}
