import http from '@/axios'
import service from '@/axios/service'
import { useUserStoreWithOut } from '@/store/modules/user'
import { downloadCoalBlob } from '@/utils/coalExcel'

export function createProductionImportApi(base) {
  async function upload(file, path) {
    const fd = new FormData()
    fd.append('file', file)
    const userStore = useUserStoreWithOut()
    const res = await service.request({
      method: 'post',
      url: `${base}${path}`,
      data: fd,
      headers: {
        [userStore.getTokenKey ?? 'Authorization']: `Bearer ${userStore.getToken || ''}`
      }
    })
    if (res && typeof res === 'object' && res.data != null && res.data.code != null) return res.data
    return res
  }

  return {
    downloadTemplate: (filename) => downloadCoalBlob(`${base}/import/template`, {}, filename),
    importPreview: (file) => upload(file, '/import/preview'),
    importCommit: (records) => http.post({ url: `${base}/import/commit`, data: { records } }),
    importFile: (file) => upload(file, '/import')
  }
}
