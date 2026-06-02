import http from '@/axios'

/** GET /api/inspection/standards?deviceId= */
export const GetInspectionStandards = (deviceId) =>
  http.get({ url: '/api/inspection/standards', params: { deviceId } })

export const SaveInspectionStandard = (data) =>
  http.post({ url: '/api/inspection/standards', data })

export const DeleteInspectionStandard = (id) =>
  http.delete({ url: `/api/inspection/standards/${id}` })

export const GetInspectionRoutes = () => http.get({ url: '/api/inspection/routes' })

export const SaveInspectionRoute = (data) => http.post({ url: '/api/inspection/routes', data })

export const DeleteInspectionRoute = (id) => http.delete({ url: `/api/inspection/routes/${id}` })

export const GetRouteDevices = (routeId) =>
  http.get({ url: `/api/inspection/routes/${routeId}/devices` })

export const SetRouteDeviceOrder = (data) =>
  http.put({ url: '/api/inspection/routes/devices/order', data })

export const AddRouteDevice = (routeId, data) =>
  http.post({ url: `/api/inspection/routes/${routeId}/devices`, data })

export const RemoveRouteDevice = (linkId) =>
  http.delete({ url: `/api/inspection/routes/devices/${linkId}` })

export const CreateInspectionTask = (data) => http.post({ url: '/api/inspection/tasks', data })

export const GetInspectionTasks = (params) =>
  http.get({ url: '/api/inspection/tasks', params })

/** 当前登录用户作为执行人的任务（填报页选用） */
export const GetMyInspectionTasks = (params) =>
  http.get({ url: '/api/inspection/tasks/my', params })

export const GetInspectionFillForm = (taskId) =>
  http.get({ url: `/api/inspection/tasks/${taskId}/fill-form` })

export const SaveInspectionTaskRecords = (taskId, data) =>
  http.post({ url: `/api/inspection/tasks/${taskId}/records`, data })

export const CancelInspectionTask = (id, data) =>
  http.put({ url: `/api/inspection/tasks/${id}/cancel`, data })

export const GetInspectionTaskDetail = (id) =>
  http.get({ url: `/api/inspection/tasks/${id}/detail` })

export const QueryInspectionRecords = (params) =>
  http.get({ url: '/api/inspection/records/query', params })

export const ExportInspectionRecords = (params) =>
  http.get({ url: '/api/inspection/records/export', params })
