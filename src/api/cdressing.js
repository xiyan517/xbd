import http from '@/axios'

const UNIVER_TYPE = 'Sheet'

export const NewSaveJsonMode = (data) => {
  const configJson = JSON.stringify({
    jsonStr: data?.JsonStr || '',
    remark: data?.Remark || '',
  })
  return http.post({
    url: '/api/OnlineUniver/SaveSheetModules',
    data: {
      UniverType: UNIVER_TYPE,
      ModulesName: data?.TypeStr || '默认模板',
      ConfigJson: configJson,
    },
  })
}

export const GetNewModeExcel = (typeStr, date) => {
  return http
    .get({
      url: '/api/OnlineUniver/GetAllSheetTypeList',
      params: { univerType: UNIVER_TYPE, modulesName: typeStr },
    })
    .then((res) => {
      const raw = res?.data
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : []
      const first = list.length > 0 ? list[0] : null
      if (!first?.json) {
        return { ...res, data: { data: null } }
      }

      let parsed = null
      try {
        parsed = JSON.parse(first.json)
      } catch (e) {
        parsed = null
      }

      if (parsed && typeof parsed === 'object' && ('jsonStr' in parsed || 'remark' in parsed)) {
        return { ...res, data: { data: parsed } }
      }

      return {
        ...res,
        data: {
          data: {
            jsonStr: first.json,
            remark: '',
          },
        },
      }
    })
    .catch(() => {
      return {
        code: 500,
        data: { data: null },
        msg: '获取模板失败',
      }
    })
}
