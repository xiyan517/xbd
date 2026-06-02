import dayjs from 'dayjs'
import {
  ehGetConfig,
  ehPutConfig,
  ehGetDashboard,
  ehListScores,
  ehListFaultCases,
  ehListDocuments,
  ehAddDocument,
  ehDeleteDocument,
  ehAddFaultCase,
  ehGetEquipmentOptions
} from '@/api/equipmentHealth'
import { plantMaintList } from '@/api/plantMaintenance'
import { eqOpRuntimeStatistics } from '@/api/equipmentOperation'
import { unwrapApi } from '../ProductSBFX/eqOpShared'
import {
  DEFAULT_CONFIG_BUNDLE,
  deserializeConfigFromStorage,
  serializeConfigBundle,
  dedupeEquipmentAssignments,
  normalizeConfigBundle
} from './healthScoreEngine'

function unwrap(res) {
  if (res == null) return null
  if (res.code !== undefined && res.code !== 200) {
    throw new Error(res.msg || res.message || '请求失败')
  }
  return res.data !== undefined ? res.data : res
}

export async function fetchHealthConfig() {
  const body = unwrap(await ehGetConfig())
  const cfg = body?.config ?? body
  const bundle = deserializeConfigFromStorage(cfg)
  if (body?.storage) bundle._storage = body.storage
  return bundle
}

export async function saveHealthConfig(configBundle) {
  const payload = serializeConfigBundle(dedupeEquipmentAssignments(configBundle))
  const n = payload.profiles?.length ?? 0
  if (n < 1) throw new Error('至少保留一套评分方案')
  const saved = unwrap(await ehPutConfig(payload))
  const cfg = saved?.config ?? saved
  const bundle = deserializeConfigFromStorage(cfg)
  if (saved?.storage) bundle._storage = saved.storage
  const cnt = saved?.profileCount ?? bundle.profiles?.length ?? 0
  if (cnt < n) {
    throw new Error(`保存不完整：提交了 ${n} 套方案，服务端仅保留 ${cnt} 套，请重启 API 后重试`)
  }
  return bundle
}

export async function fetchEquipmentOptions() {
  const body = unwrap(await ehGetEquipmentOptions())
  const list = Array.isArray(body) ? body : body?.records || body?.list || []
  return list.map((e) => ({
    id: Number(e.id),
    code: e.code || '',
    name: e.name || '',
    label: (e.label || `${e.code || ''} ${e.name || ''}`).trim()
  }))
}

export async function fetchHealthDevices() {
  const dr = [
    dayjs().startOf('month').format('YYYY-MM-DD'),
    dayjs().endOf('month').format('YYYY-MM-DD')
  ]
  const body = unwrap(
    await ehListScores({ startDate: dr[0], endDate: dr[1] })
  )
  return body?.records || []
}

export async function fetchHealthDashboard(startDate, endDate) {
  return unwrap(
    await ehGetDashboard({
      startDate: startDate || dayjs().startOf('month').format('YYYY-MM-DD'),
      endDate: endDate || dayjs().endOf('month').format('YYYY-MM-DD')
    })
  )
}

export async function fetchFaultCases(pageSize = 200) {
  const body = unwrap(await ehListFaultCases({ pageNo: 1, pageSize }))
  return body?.records || []
}

export async function createFaultCase(row) {
  return unwrap(await ehAddFaultCase(row))
}

export async function fetchDocuments(category) {
  const body = unwrap(await ehListDocuments({ category: category || undefined }))
  return (body?.records || []).map((d) => ({
    id: d.id,
    name: d.name,
    category: d.category,
    uploadTime: d.uploadTime,
    filePath: d.filePath,
    fileSize: d.fileSize
  }))
}

export async function createDocument(row) {
  return unwrap(await ehAddDocument(row))
}

export async function removeDocument(id) {
  return unwrap(await ehDeleteDocument(id))
}

const CATEGORY_LABELS = {
  manual: '操作手册',
  repair: '维修手册',
  report: '典型故障分析报告',
  tech: '技术改造方案'
}

export function categoryLabel(code) {
  return CATEGORY_LABELS[code] || code || '未分类'
}

export async function fetchMaintenancePlans(pageSize = 80) {
  const dr = [
    dayjs().startOf('month').format('YYYY-MM-DD'),
    dayjs().endOf('month').format('YYYY-MM-DD')
  ]
  try {
    const body =
      unwrap(
        await plantMaintList({
          startDate: dr[0],
          endDate: dr[1],
          pageNo: 1,
          pageSize
        })
      ) || {}
    const records = body.records || body.items || body.list || []
    return records.map((r) => ({
      id: r.id,
      planDate: r.planDate ?? r.scheduledDate ?? '-',
      workshop: r.workshop ?? '-',
      content: r.content ?? r.remark ?? '',
      personnel: r.personnel ?? r.assignee ?? '-',
      status: r.completionStatus ?? r.status ?? '-',
      actualDuration: r.actualDuration ?? '',
      shift: r.shift ?? '',
      verifier: r.verifier ?? ''
    }))
  } catch {
    return []
  }
}

export async function fetchRuntimeUsageRows() {
  const dr = [
    dayjs().startOf('month').format('YYYY-MM-DD'),
    dayjs().endOf('month').format('YYYY-MM-DD')
  ]
  try {
    const d =
      unwrap(
        await eqOpRuntimeStatistics({
          startDate: dr[0],
          endDate: dr[1],
          reportType: 'equipment'
        })
      ) || {}
    const rows = d.rows || d.byEquipment || []
    return rows.map((r) => {
      const minutes = Number(r.runningMinutes ?? r.totalRunningMinutes ?? 0)
      const days = Math.max(1, dayjs(dr[1]).diff(dayjs(dr[0]), 'day') + 1)
      const maxMinutes = days * 24 * 60
      const rate = maxMinutes > 0 ? Math.round((minutes / maxMinutes) * 1000) / 10 : 0
      return {
        name: r.equipmentName || r.equipment || '-',
        runningHours: Math.round((minutes / 60) * 10) / 10,
        usageRate: Math.min(100, rate)
      }
    })
  } catch {
    return []
  }
}
