import http from '@/axios'

/** 首页工作台聚合（座舱 + 趋势 + 设备 + 待办） */
export const workplaceDashboard = () =>
  http.get({ url: '/api/dashboard/workplace' })
