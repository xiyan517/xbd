import http from '@/axios'

/** GET /api/app/AppCameraStream/GetGroupedList */
export const appCameraStreamGetGroupedList = () =>
  http.get({
    url: '/api/app/AppCameraStream/GetGroupedList'
  })

/** GET /api/app/AppCameraStream/Play?cameraId= */
export const appCameraStreamPlay = (cameraId) =>
  http.get({
    url: '/api/app/AppCameraStream/Play',
    params: { cameraId }
  })
