/** 首页 / 顶栏「待办消息」与待办中心共用（停送电页在 views/electrician） */

export const TODO_ROUTES = {
  dispatch: '/electrician/integrated-control-approval',
  electrician: '/electrician/electrician-approval',
  defect: '/Electromechanical/Defect',
  danger: '/Safe/danger',
  inspection: '/Electromechanical/EquipmentInspection',
  maintenance: '/Electromechanical/Maintenance'
}

export const TODO_TAB_DEFS = [
  { key: 'dispatch', label: '集控审批' },
  { key: 'electrician', label: '电工处理' },
  { key: 'defect', label: '设备缺陷' },
  { key: 'danger', label: '隐患治理' },
  { key: 'inspection', label: '我的巡检' },
  { key: 'maintenance', label: '定期维护' }
]

export function createEmptyTodoTables() {
  return {
    dispatch: [],
    electrician: [],
    defect: [],
    danger: [],
    inspection: [],
    maintenance: []
  }
}

export function pick(obj, ...keys) {
  if (!obj) return undefined
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k]
  }
  return undefined
}

export function applyTodosFromPayload(todos, target = createEmptyTodoTables()) {
  if (!todos) return target
  target.dispatch =
    todos.dispatch ?? todos.Dispatch ?? todos.electricity ?? todos.Electricity ?? []
  target.electrician = todos.electrician ?? todos.Electrician ?? []
  target.defect = todos.defect ?? todos.Defect ?? []
  target.danger = todos.danger ?? todos.Danger ?? []
  target.inspection = todos.inspection ?? todos.Inspection ?? []
  target.maintenance = todos.maintenance ?? todos.Maintenance ?? []
  return target
}

export function mapTodoRows(todoTables, key) {
  const route = TODO_ROUTES[key]
  const rows = todoTables[key] || []
  if (key === 'dispatch' || key === 'electrician') {
    return rows.map((r) => ({
      key,
      title: `${pick(r, 'applySign', 'ApplySign') || '停送电'} · ${pick(r, 'equipment', 'Equipment') || '-'}`,
      state: pick(r, 'state', 'State') || '待处理',
      route
    }))
  }
  if (key === 'defect') {
    return rows.map((r) => {
      const info = pick(r, 'defectInfo', 'DefectInfo') || ''
      const short = info.length > 24 ? `${info.slice(0, 24)}…` : info
      return {
        key,
        title: `${pick(r, 'equipmentName', 'EquipmentName') || '设备'} · ${short || pick(r, 'code', 'Code') || '-'}`,
        state: pick(r, 'status', 'Status') || '待处理',
        route
      }
    })
  }
  if (key === 'danger') {
    return rows.map((r) => ({
      key,
      title: pick(r, 'name', 'Name') || pick(r, 'dangerNo', 'DangerNo') || '隐患',
      state: pick(r, 'statusText', 'StatusText') || '待处理',
      route
    }))
  }
  if (key === 'inspection') {
    return rows.map((r) => ({
      key,
      title: pick(r, 'routeName', 'RouteName') || '巡检任务',
      state: pick(r, 'status', 'Status') || '待执行',
      route
    }))
  }
  if (key === 'maintenance') {
    return rows.map((r) => ({
      key,
      title: `${pick(r, 'equipmentName', 'EquipmentName') || '设备'} · ${pick(r, 'maintainType', 'MaintainType') || '定期维护'}`,
      state: pick(r, 'status', 'Status') || '进行中',
      route: `${route}?tab=periodicAlarm`
    }))
  }
  return []
}

export function flattenTodoList(todoTables, limit = 20) {
  const list = []
  for (const tab of TODO_TAB_DEFS) {
    for (const row of mapTodoRows(todoTables, tab.key)) {
      list.push({
        ...row,
        category: tab.label
      })
      if (list.length >= limit) return list
    }
  }
  return list
}

export function countTodos(todoTables) {
  return TODO_TAB_DEFS.reduce((sum, tab) => sum + (todoTables[tab.key]?.length || 0), 0)
}
