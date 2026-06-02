import http from '@/axios'

const base = '/api/product-analysis-fx'

export const pafxQualityTrend = (params) =>
  http.get({ url: `${base}/quality-trend`, params })

export const pafxVolumeTrend = (params) =>
  http.get({ url: `${base}/volume-trend`, params })

export const pafxProcessTrend = (params) =>
  http.get({ url: `${base}/process-trend`, params })

export const pafxStorageSilos = () =>
  http.get({ url: `${base}/storage-silos` })
