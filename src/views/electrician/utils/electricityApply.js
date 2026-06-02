import moment from 'moment'

/** 停送电统一申请标识（一单到底，编号 TSD） */
export const APPLY_SIGN_UNIFIED = '停送电申请'

/** 申请编号前缀 */
export const APPLY_CODE_PREFIX = 'TSD'

/**
 * 停送电状态流转（prod_electricity_apply.State）：
 * 停电：停电审批中 → 电工停电-审批中 → 停电挂牌中 → [甩线] 甩线中/确认甩线中 → 现场确认中 → 待送电
 * 送电：送电审批中 → 电工送电-审批中 → 接线中/确认接线中 → 送电摘牌中 → 确认送电中 → 已送电
 * 终态：驳回、作废
 */

/** 停电流程末态（仍属停电阶段，可申请送电） */
export const OUTAGE_TAIL_STATES = ['待送电']

/** 送电阶段状态（用于展示「送电」标签） */
export const ENERGIZE_WORKFLOW_STATES = [
  '送电审批中',
  '电工送电-审批中',
  '电工送电-接线中',
  '电工送电-确认接线中',
  '送电摘牌中',
  '电工送电-确认送电中',
  '已送电',
  '已完成',
]

export function isEnergizeWorkflowState(state) {
  return ENERGIZE_WORKFLOW_STATES.includes(state)
}

export function isOutageWorkflowState(state) {
  if (!state) return true
  if (OUTAGE_TAIL_STATES.includes(state)) return true
  return !isEnergizeWorkflowState(state)
}

/** 列表/详情展示：按状态区分停送电阶段 */
export function formatApplySignHtml(row) {
  const state = row?.State ?? row?.state ?? ''
  if (isEnergizeWorkflowState(state)) {
    return '<span class="ea-sign ea-sign--energize">送电</span>'
  }
  return '<span class="ea-sign ea-sign--outage">停电</span>'
}

/** @param {string} [base] 样式前缀，如 ea-detail、approval-detail */
export function getApplySignDetailClass(row, base = 'ea-detail') {
  const state = row?.State ?? row?.state ?? ''
  const mod = isEnergizeWorkflowState(state) ? 'energize' : 'outage'
  return `${base}__sign--${mod}`
}

export function getApplySignDetailText(row) {
  const sign = row?.ApplySign ?? row?.applySign ?? APPLY_SIGN_UNIFIED
  const state = row?.State ?? row?.state ?? ''
  if (state === '待送电') return '停电（待送电）'
  if (isEnergizeWorkflowState(state)) return '送电（停送电单）'
  return sign === APPLY_SIGN_UNIFIED ? '停电（停送电单）' : sign
}

const DISCONNECT_WIRE_DONE_STATES = [
  '现场确认中',
  '待送电',
  ...ENERGIZE_WORKFLOW_STATES,
]

/** 甩线进度展示（申请页只读） */
export function getDisconnectWireStatusText(state, isDisconnect) {
  if (!isDisconnect) return '无需甩线'
  if (state === '电工停电-甩线中') return '甩线中'
  if (state === '电工停电-确认甩线中') return '确认甩线中'
  if (DISCONNECT_WIRE_DONE_STATES.includes(state)) return '已完成'
  return '待执行'
}

/** 接线进度展示（申请页只读；接线完成后含摘牌、确认送电阶段） */
export function getConnectWireStatusText(state) {
  if (!state || isOutageWorkflowState(state)) return '待执行'
  if (state === '电工送电-接线中') return '接线中'
  if (state === '电工送电-确认接线中') return '确认接线中'
  if (state === '送电摘牌中') return '待摘牌'
  if (state === '电工送电-确认送电中') return '待确认送电'
  if (state === '已送电' || state === '已完成') return '已完成'
  if (state === '送电审批中' || state === '电工送电-审批中') return '待接线'
  return '—'
}

export function formatYesNoFlag(val) {
  if (val === true || val === 'true' || val === 1 || val === '1') return '是'
  if (val === false || val === 'false' || val === 0 || val === '0') return '否'
  return '—'
}

/** 列表申请时间：送电阶段优先送电申请时间 */
export function getListApplyTime(row) {
  const state = row?.State ?? row?.state ?? ''
  const energizeDate = row?.EnergizeApplyDate ?? row?.energizeApplyDate
  if (isEnergizeWorkflowState(state) && energizeDate) return energizeDate
  return row?.ApplyDate ?? row?.applyDate ?? row?.CreateDate ?? row?.createDate
}

/** 列表事由列：送电阶段优先展示送电事由 */
export function getListReasonText(row) {
  const state = row?.State ?? row?.state ?? ''
  const energize = (row?.EnergizeApplyContent ?? row?.energizeApplyContent ?? '').trim()
  const outage = (row?.ApplyContent ?? row?.applyContent ?? '').trim()
  if (isEnergizeWorkflowState(state) && energize) return energize
  return outage || energize || '—'
}

/** 详情弹窗：空值占位 */
export function displayElectricityDetail(val) {
  if (val == null || val === '') return '—'
  return String(val)
}

/** 详情弹窗：时间格式化 */
export function formatElectricityApplyDateTime(val) {
  if (val == null || val === '') return '—'
  return moment(val).format('YYYY-MM-DD HH:mm:ss')
}

/** 详情弹窗：状态 Tag 类型 */
export function getElectricityDetailStateTagType(state) {
  if (state === '驳回' || state === '作废') return 'danger'
  if (state === '已送电' || state === '已完成') return 'success'
  if (state === '停电审批中' || state === '送电审批中') return 'primary'
  return 'info'
}

/** 列表状态圆点颜色 */
export const ELECTRICITY_STATE_DOT_COLOR = {
  停电审批中: '#1890ff',
  送电审批中: '#1890ff',
  驳回: '#ff4d4f',
  作废: '#ff4d4f',
  已送电: '#52c41a',
  已完成: '#52c41a',
}

/** 列表状态 HTML（带圆点） */
export function formatElectricityApplyStatusHtml(row) {
  const state = row?.State ?? row?.state ?? ''
  const color = ELECTRICITY_STATE_DOT_COLOR[state] || '#909399'
  return `<span class="ea-status"><i class="ea-status__dot" style="background:${color}"></i>${state || '—'}</span>`
}

/** 列表事由截断展示 */
export function truncateElectricityReasonText(text, maxLen = 28) {
  const val = String(text || '').trim()
  if (!val || val === '—') return '—'
  if (val.length <= maxLen) return val
  return `${val.slice(0, maxLen)}…`
}

/** 列表事由列（按阶段取停/送电事由） */
export function formatListReasonCell(row, maxLen = 28) {
  return truncateElectricityReasonText(getListReasonText(row), maxLen)
}

/** 列表申请时间列 */
export function formatListApplyTimeCell(row) {
  const val = getListApplyTime(row)
  if (val == null || val === '') return '—'
  return moment(val).format('YYYY-MM-DD HH:mm')
}

export function parseElectricityApplyDetailPayload(raw) {
  if (raw == null || raw === '') return null
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }
  return raw
}

function isDisconnectApply(row) {
  const val = row?.IsDisconnect ?? row?.isDisconnect
  return val === true || val === 'true' || val === 1 || val === '1'
}

/** 详情抽屉：停送电流程路径（按阶段分组，含当前节点高亮） */
export function buildElectricityApplyWorkflowGroups(row) {
  const state = row?.State ?? row?.state ?? ''
  const outageLabels = ['停电审批中', '电工停电-审批中', '停电挂牌中']
  if (isDisconnectApply(row)) {
    outageLabels.push('电工停电-甩线中', '电工停电-确认甩线中')
  }
  outageLabels.push('现场确认中', '待送电')

  const energizeLabels = [
    '送电审批中',
    '电工送电-审批中',
    '电工送电-接线中',
    '电工送电-确认接线中',
    '送电摘牌中',
    '电工送电-确认送电中',
    '已送电',
  ]

  const allLabels = [...outageLabels, ...energizeLabels]

  const resolveStatus = (label, index) => {
    const normalizedState = state === '已完成' ? '已送电' : state

    if (normalizedState === '驳回' || normalizedState === '作废') {
      return 'wait'
    }

    const currentIndex = allLabels.indexOf(normalizedState)
    if (currentIndex === -1) return 'wait'
    if (index < currentIndex) return 'finish'
    if (index === currentIndex) return normalizedState === '已送电' ? 'finish' : 'process'
    return 'wait'
  }

  const toSteps = (labels, phase) =>
    labels.map((label) => {
      const index = allLabels.indexOf(label)
      return {
        label,
        key: `${phase}-${label}`,
        phase,
        status: resolveStatus(label, index),
      }
    })

  const groups = [
    {
      key: 'outage',
      label: '停电阶段',
      theme: 'outage',
      steps: toSteps(outageLabels, 'outage'),
    },
    {
      key: 'energize',
      label: '送电阶段',
      theme: 'energize',
      steps: toSteps(energizeLabels, 'energize'),
    },
  ]

  if (state === '驳回' || state === '作废') {
    groups.push({
      key: 'terminal',
      label: '流程结果',
      theme: 'error',
      steps: [{ label: state, key: `terminal-${state}`, phase: 'terminal', status: 'error' }],
    })
  }

  return groups
}

/** @deprecated 使用 buildElectricityApplyWorkflowGroups */
export function buildElectricityApplyWorkflowPath(row) {
  return buildElectricityApplyWorkflowGroups(row).flatMap((group) => group.steps)
}

/** 消息提醒类型展示 */
export const SAFE_MESSAGE_KIND_META = {
  submit: { label: '新申请', tone: 'submit' },
  pass: { label: '已通过', tone: 'pass' },
  reject: { label: '已驳回', tone: 'reject' },
  void: { label: '已作废', tone: 'void' },
  progress: { label: '流转中', tone: 'progress' },
}

/** 根据消息内容推断提醒类型 */
export function resolveSafeMessageKind(desc) {
  const text = String(desc || '')
  if (text.includes('集控审批通过')) return 'pass'
  if (text.includes('集控审批驳回')) return 'reject'
  if (text.includes('申请作废')) return 'void'
  if (
    text.includes('电工停电') ||
    text.includes('电工送电') ||
    text.includes('挂牌') ||
    text.includes('摘牌') ||
    text.includes('现场确认') ||
    text.includes('待送电')
  ) {
    return 'progress'
  }
  return 'submit'
}

/** 解析消息提醒列表接口 payload */
export function parseSafeMessageReminderList(raw) {
  if (raw == null || raw === '') return []
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

/** 映射 prod_safe_message_reminder 单条记录（详情/列表通用） */
export function mapSafeMessageReminderItem(row) {
  const reminderDate = row.ReminderDate ?? row.reminderDate
  const statePc = row.StatePc ?? row.statePc ?? ''
  const stateApp = row.StateApp ?? row.stateApp ?? ''
  const desc = row.MessageContent ?? row.messageContent ?? ''
  const messageKind = resolveSafeMessageKind(desc)
  const kindMeta = SAFE_MESSAGE_KIND_META[messageKind] ?? SAFE_MESSAGE_KIND_META.submit
  return {
    id: row.Id ?? row.id,
    applyId: row.ApplyId ?? row.applyId,
    messageType: row.MessageType ?? row.messageType ?? '',
    batchno: row.Batchno ?? row.batchno ?? '',
    desc,
    reminderDate,
    timeText: reminderDate ? moment(reminderDate).format('YYYY-MM-DD HH:mm:ss') : '—',
    statePc: statePc || '—',
    stateApp: stateApp || '—',
    reminderUserId: row.Reminder ?? row.reminder ?? '',
    reminderUserName: row.ReminderUserName ?? row.reminderUserName ?? '',
    unreadPc: statePc === '未提醒' || statePc === '',
    messageKind: kindMeta.tone,
    messageKindLabel: kindMeta.label,
  }
}
