import http from '@/axios'

/** 顶栏预警消息数量（非首页工作台专用） */
export const GetWarningMessageNumber = () => {
  return http.get({
    url: `api/Safety/GetWarningMessageNumber`
  })
}
