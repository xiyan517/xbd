import http from '@/axios'

export const Adds = (data) => {
  const body = { ...(data || {}) }
  delete body.coaltypeId
  return http.post({
    url: '/api/CcoalAm/Adds',
    data: body
  })
}
