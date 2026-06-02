import http from '@/axios'

export interface CameraManagePageQuery {
  pageIndex: number
  pageSize: number
  keyword?: string
  groupName?: string
}

export interface CameraManageListItem {
  id: number
  cameraName?: string | null
  cameraModel?: string | null
  ip?: string | null
  port: number
  location?: string | null
  cameraGroup?: string | null
  isEnable: boolean
  streamKey: string
  streamInfoId: number
}

export interface CameraManageSavePayload {
  id: number
  cameraName?: string | null
  cameraModel?: string | null
  ip?: string | null
  port: number
  username?: string | null
  password?: string | null
  rtspPath?: string | null
  location?: string | null
  cameraGroup?: string | null
  isEnable: boolean
  streamKey: string
}

/** POST /api/CameraManage/GetCameraPage */
export const cameraManageGetPage = (data: CameraManagePageQuery) =>
  http.post<{ total: number; data: CameraManageListItem[] }>({
    url: '/api/CameraManage/GetCameraPage',
    data
  })

export const cameraManageGetDetail = (id: number) =>
  http.get({
    url: `/api/CameraManage/GetCameraDetail?id=${id}`
  })

export const cameraManageGetGroupList = () =>
  http.get<string[]>({
    url: '/api/CameraManage/GetCameraGroupList'
  })

export const cameraManageSave = (data: CameraManageSavePayload) =>
  http.post({
    url: '/api/CameraManage/SaveCamera',
    data
  })

export const cameraManageDelete = (id: number) =>
  http.post({
    url: `/api/CameraManage/DeleteCamera?id=${id}`
  })
