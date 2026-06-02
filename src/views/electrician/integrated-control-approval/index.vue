<template>
  <div class="approval-page">
    <div class="approval-stats">
      <div
        v-for="card in statCards"
        :key="card.key"
        class="approval-stat-card"
        :class="`approval-stat-card--${card.theme}`"
      >
        <div class="approval-stat-card__main">
          <div class="approval-stat-card__label">{{ card.label }}</div>
          <div class="approval-stat-card__value">{{ card.value }}</div>
          <div class="approval-stat-card__sub">{{ card.subText }}</div>
        </div>
        <div class="approval-stat-card__icon">
          <el-icon><component :is="card.icon" /></el-icon>
        </div>
      </div>
    </div>

    <div class="approval-body">
      <el-card shadow="never" class="page-card approval-main">
        <div class="approval-header">
          <SearchBox class="approval-header__search" :search-list="SearchList" @search="search" />
        </div>
        <TablePage
          ref="tablepage"
          class="page-card__table"
          :tableParams="tableParams"
          @button-handle="handleButtonEvent"
        />
      </el-card>

      <aside class="approval-messages">
        <div class="approval-messages__head">
          <div class="approval-messages__title-wrap">
            <span class="approval-messages__title-icon">
              <el-icon><Bell /></el-icon>
            </span>
            <span class="approval-messages__title">消息记录</span>
          </div>
          <span v-if="unreadCount > 0" class="approval-messages__count">{{ unreadCount }}</span>
        </div>
        <div v-loading="messagesLoading" class="approval-messages__list">
          <div v-if="!messagesLoading && !messageList.length" class="approval-messages__empty">
            今日暂无消息
          </div>
          <div
            v-for="item in messageList"
            :key="item.id"
            class="approval-message-item"
            :class="[
              `approval-message-item--${item.messageKind}`,
              {
                'approval-message-item--outage':
                  item.ApplySign === '停电申请' || item.ApplySign === APPLY_SIGN_UNIFIED,
                'approval-message-item--energize': item.ApplySign === '送电申请',
                'approval-message-item--unread': item.unread,
              },
            ]"
            @click="openMessageDetail(item)"
          >
            <div class="approval-message-item__top">
              <span class="approval-message-item__tag">{{ item.ApplySign }}</span>
              <span class="approval-message-item__kind">{{ item.messageKindLabel }}</span>
              <span class="approval-message-item__code">{{ item.ApplyCode }}</span>
            </div>
            <div class="approval-message-item__bottom">
              <span class="approval-message-item__desc">{{ item.desc }}</span>
              <span class="approval-message-item__time">{{ item.time }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <ElectricityApplyDetailDialog ref="applyDetailRef" />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import moment from 'moment'
import {
  User,
  Avatar,
  Connection,
  SetUp,
  Bell,
  CircleClose,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  GetTodaySafeMessageReminders,
  MarkSafeMessageReminderReadPc,
  GetIntegratedControlApprovalStats,
  IntegratedControlDispatchApproval,
} from '@/api/electrician'
import ElectricityApplyDetailDialog from '../components/ElectricityApplyDetailDialog.vue'
import {
  APPLY_SIGN_UNIFIED,
  formatApplySignHtml,
  isEnergizeWorkflowState,
  getListReasonText,
  getListApplyTime,
} from '../utils/electricityApply'

const tablepage = ref()
const applyDetailRef = ref()

const STAT_CARD_DEFS = [
  { key: 'dispatch', label: '待调度审批', theme: 'blue', icon: User },
  { key: 'electrician', label: '电工审批中', theme: 'green', icon: Avatar },
  { key: 'work', label: '停送电中', theme: 'orange', icon: Connection },
  { key: 'confirm', label: '待现场确认', theme: 'cyan', icon: User },
  { key: 'waitPower', label: '待送电', theme: 'purple', icon: SetUp },
  { key: 'voided', label: '作废/驳回', theme: 'red', icon: CircleClose },
]

const statCards = ref(
  STAT_CARD_DEFS.map((item) => ({
    ...item,
    value: 0,
    subValue: 0,
    subText: buildStatSubText(item, { done: 0, reject: 0, voidCount: 0 }),
  }))
)

/** 统计卡片副指标：统一为「处理数量」（含 0） */
function buildStatSubText(def, bucket) {
  if (def.key === 'voided') {
    const reject = bucket.reject ?? 0
    const voidCount = bucket.voidCount ?? 0
    const total = reject + voidCount
    return `处理数量 ${total}（驳回 ${reject} · 作废 ${voidCount}）`
  }
  const done = bucket.done ?? 0
  return `处理数量 ${done}`
}

function parseStatsPayload(raw) {
  if (raw == null || raw === '') return {}
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return {}
    }
  }
  return raw
}

async function loadApprovalStats() {
  try {
    const res = await GetIntegratedControlApprovalStats()
    if (res.code !== 200) {
      ElMessage.error(res.msg || '获取统计数据失败')
      return
    }
    const data = parseStatsPayload(res.data)
    statCards.value = STAT_CARD_DEFS.map((def) => {
      const bucket = data[def.key] ?? {}
      const subValue = bucket.done ?? 0
      return {
        ...def,
        value: bucket.pending ?? 0,
        subValue,
        subText: buildStatSubText(def, bucket),
      }
    })
  } catch {
    ElMessage.error('获取统计数据失败')
  }
}

/** 调度待审批状态 */
const DISPATCH_PENDING_STATES = ['停电审批中', '送电审批中']
/** 集控可作废：仅停电审批中（送电审批中不可作废） */
const DISPATCH_VOID_STATES = ['停电审批中']

const messageList = ref([])
const messagesLoading = ref(false)
const unreadCount = computed(() => messageList.value.filter((item) => item.unread).length)

const MESSAGE_KIND_META = {
  submit: { label: '新申请', tone: 'submit' },
  pass: { label: '已通过', tone: 'pass' },
  reject: { label: '已驳回', tone: 'reject' },
  void: { label: '已作废', tone: 'void' },
  progress: { label: '流转中', tone: 'progress' },
}

function resolveMessageKind(desc) {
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

function mapReminderItem(row) {
  const reminderDate = row.ReminderDate ?? row.reminderDate
  const statePc = row.StatePc ?? row.statePc ?? ''
  const desc = row.MessageContent ?? row.messageContent ?? ''
  const messageKind = resolveMessageKind(desc)
  const kindMeta = MESSAGE_KIND_META[messageKind] ?? MESSAGE_KIND_META.submit
  return {
    id: row.Id ?? row.id,
    ApplyId: row.ApplyId ?? row.applyId,
    ApplySign: row.MessageType ?? row.messageType ?? '',
    ApplyCode: row.Batchno ?? row.batchno ?? '',
    desc,
    time: reminderDate ? moment(reminderDate).format('HH:mm') : '',
    unread: statePc === '未提醒' || statePc === '',
    messageKind: kindMeta.tone,
    messageKindLabel: kindMeta.label,
  }
}

async function loadMessageList() {
  messagesLoading.value = true
  try {
    const res = await GetTodaySafeMessageReminders()
    if (res.code === 200) {
      const raw = res.data == null || res.data === '' ? [] : typeof res.data === 'string' ? JSON.parse(res.data) : res.data
      messageList.value = Array.isArray(raw) ? raw.map(mapReminderItem) : []
    } else {
      messageList.value = []
      ElMessage.error(res.msg || '获取消息记录失败')
    }
  } catch {
    messageList.value = []
    ElMessage.error('获取消息记录失败')
  } finally {
    messagesLoading.value = false
  }
}

onMounted(() => {
  loadApprovalStats()
  loadMessageList()
})

const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入申请编号',
      label: '编号',
      key: 'ApplyCode',
    },
    {
      type: 'input',
      placeholder: '请输入设备名称',
      label: '设备',
      key: 'Equipment',
    },
    {
      type: 'select',
      placeholder: '请选择申请类型',
      label: '类型',
      key: 'ApplySign',
      isclarable: true,
      options: [
        { label: '全部', value: '' },
        { label: '停送电申请', value: APPLY_SIGN_UNIFIED },
        { label: '停电申请（历史）', value: '停电申请' },
        { label: '送电申请（历史）', value: '送电申请' },
      ],
    },
    {
      type: 'select',
      placeholder: '请选择状态',
      label: '状态',
      key: 'State',
      isclarable: true,
      options: [
        { label: '全部', value: '' },
        { label: '停电审批中', value: '停电审批中' },
        { label: '送电审批中', value: '送电审批中' },
        { label: '电工停电-审批中', value: '电工停电-审批中' },
        { label: '电工送电-审批中', value: '电工送电-审批中' },
        { label: '停电挂牌中', value: '停电挂牌中' },
        { label: '电工停电-甩线中', value: '电工停电-甩线中' },
        { label: '电工停电-确认甩线中', value: '电工停电-确认甩线中' },
        { label: '电工送电-接线中', value: '电工送电-接线中' },
        { label: '电工送电-确认接线中', value: '电工送电-确认接线中' },
        { label: '送电摘牌中', value: '送电摘牌中' },
        { label: '电工送电-确认送电中', value: '电工送电-确认送电中' },
        { label: '现场确认中', value: '现场确认中' },
        { label: '待送电', value: '待送电' },
        { label: '已送电', value: '已送电' },
        { label: '驳回', value: '驳回' },
        { label: '作废', value: '作废' },
      ],
    },
  ],
}

const STATUS_DOT_COLOR = {
  停电审批中: '#1890ff',
  送电审批中: '#1890ff',
  驳回: '#ff4d4f',
  作废: '#ff4d4f',
  已送电: '#52c41a',
  已完成: '#52c41a',
}

function formatStatus(row) {
  const color = STATUS_DOT_COLOR[row.State] || '#909399'
  return `<span class="ea-status"><i class="ea-status__dot" style="background:${color}"></i>${row.State || '—'}</span>`
}

const formatApplySign = formatApplySignHtml

function formatYesNo(val) {
  if (val === true || val === 'true' || val === 1 || val === '1') return '是'
  if (val === false || val === 'false' || val === 0 || val === '0') return '否'
  return '—'
}

function formatIsDisconnect(row) {
  if (isEnergizeWorkflowState(row.State)) return '—'
  return formatYesNo(row.IsDisconnect)
}

function formatApplyContent(row) {
  const text = getListReasonText(row)
  if (!text || text === '—') return '—'
  if (text.length <= 24) return text
  return `${text.slice(0, 24)}…`
}

function formatApplyDateText(val) {
  if (val == null || val === '') return '—'
  return moment(val).format('YYYY-MM-DD HH:mm')
}

function formatApplyTime(row) {
  return formatApplyDateText(getListApplyTime(row))
}

const tableParams = ref({
  url: '/api/Electrician/GetIntegratedControlApprovalList',
  listQuery: {
    ApplyCode: '',
    Equipment: '',
    ApplySign: '',
    State: '',
  },
  rowNumber: true,
  toolbarFold: false,
  toolbarFoldThreshold: 99,
  toolbar: [
    { methods: 'handleInfo', name: '查看详情', key: 4, type: 'primary' },
    {
      methods: 'handlePass',
      name: '通过',
      key: 1,
      type: 'success',
      visible: (row) => DISPATCH_PENDING_STATES.includes(row.State),
    },
    {
      methods: 'handleReject',
      name: '驳回',
      key: 2,
      type: 'danger',
      visible: (row) => DISPATCH_PENDING_STATES.includes(row.State),
    },
    {
      methods: 'handleVoid',
      name: '作废',
      key: 3,
      type: 'warning',
      visible: (row) => DISPATCH_VOID_STATES.includes(row.State),
    },
  ],
  columns: [
    {
      name: '阶段',
      key: 'ApplySign',
      width: '110',
      formatter: formatApplySign,
    },
    { name: '申请编号', key: 'ApplyCode', width: '120' },
    { name: '设备名称', key: 'Equipment', width: '' },
    { name: '配电室', key: 'ElectricityRoom', width: '100' },
    {
      name: '是否甩线',
      key: 'IsDisconnect',
      width: '88',
      formatter: formatIsDisconnect,
    },
    {
      name: '事由',
      key: 'ApplyContent',
      width: '',
      formatter: formatApplyContent,
    },
    {
      name: '申请时间',
      key: 'CreateDate',
      width: '150',
      formatter: formatApplyTime,
    },
    {
      name: '状态',
      key: 'State',
      width: '140',
      formatter: formatStatus,
    },
    { name: '申请人', key: 'CreateName', width: '90' },
    { name: '岗位', key: 'PostName', width: '100' },
  ],
})

function search(data = {}) {
  tableParams.value.listQuery = {
    ApplyCode: (data.ApplyCode || '').trim(),
    Equipment: (data.Equipment || '').trim(),
    ApplySign: data.ApplySign || '',
    State: data.State || '',
  }
  reloadTable()
}

function reloadTable() {
  nextTick(() => {
    tablepage.value?.reloadTable()
  })
}

function handleButtonEvent(row, methods) {
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row)
  }
}

function refreshAfterAction() {
  loadApprovalStats()
  loadMessageList()
  reloadTable()
}

async function submitDispatchApproval(row, action, remark = '') {
  try {
    const res = await IntegratedControlDispatchApproval({
      Id: row.Id,
      Action: action,
      Remark: remark?.trim() || undefined,
    })
    if (res.code !== 200) {
      ElMessage.error(res.msg || '操作失败')
      return false
    }
    ElMessage.success(res.msg || '操作成功')
    return true
  } catch {
    ElMessage.error('操作失败')
    return false
  }
}

const myMethods = {
  handleInfo(row) {
    applyDetailRef.value?.open(row)
  },
  handlePass(row) {
    ElMessageBox.confirm(`确定通过申请【${row.ApplyCode}】吗？`, '审批确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'success',
    })
      .then(async () => {
        if (await submitDispatchApproval(row, 'pass')) refreshAfterAction()
      })
      .catch(() => {})
  },
  handleReject(row) {
    ElMessageBox.prompt('请填写驳回理由', `驳回申请【${row.ApplyCode}】`, {
      confirmButtonText: '确定驳回',
      cancelButtonText: '取消',
      inputType: 'textarea',
      inputPlaceholder: '请输入驳回理由（必填）',
      inputValidator: (value) => {
        if (!value?.trim()) return '请填写驳回理由'
        return true
      },
    })
      .then(async ({ value }) => {
        if (await submitDispatchApproval(row, 'reject', value)) refreshAfterAction()
      })
      .catch(() => {})
  },
  handleVoid(row) {
    ElMessageBox.confirm(`确定作废申请【${row.ApplyCode}】吗？`, '作废确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(async () => {
        if (await submitDispatchApproval(row, 'void')) refreshAfterAction()
      })
      .catch(() => {})
  },
}

function openMessageDetail(item) {
  if (item.unread && item.id) {
    MarkSafeMessageReminderReadPc(item.id).then((res) => {
      if (res.code === 200) item.unread = false
    }).catch(() => {})
  } else {
    item.unread = false
  }

  openApplyDetail(item.ApplyId, {
    ApplyCode: item.ApplyCode,
    ApplySign: item.ApplySign,
    State: '—',
    EquCode: '—',
    Equipment: item.desc || '—',
    CreateName: '—',
    ApplyContent: item.desc || '—',
  })
}
</script>

<style scoped lang="less">
.approval-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-height: 0;
}

.approval-stats {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  width: 100%;
}

.approval-stat-card {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
  min-height: calc(88 * 100vh / var(--design-h));
  padding: calc(14 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid transparent;
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__label {
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: #64748b;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__value {
    margin-top: calc(4 * 100vh / var(--design-h));
    font-size: max(18px, calc(20 * 100vw / var(--design-w)));
    font-weight: 600;
    line-height: 1.2;
  }

  &__sub {
    margin-top: calc(4 * 100vh / var(--design-h));
    font-size: max(11px, calc(11 * 100vw / var(--design-w)));
    color: #94a3b8;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: calc(40 * 100vw / var(--design-w));
    height: calc(40 * 100vw / var(--design-w));
    min-width: 36px;
    min-height: 36px;
    border-radius: 50%;
    color: #fff;
    font-size: max(18px, calc(18 * 100vw / var(--design-w)));
  }

  &--blue {
    background: linear-gradient(135deg, #edf6ff 0%, #f8fbff 55%, #fff 100%);
    border-color: rgba(24, 144, 255, 0.16);

    .approval-stat-card__value {
      color: #096dd9;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    }
  }

  &--green {
    background: linear-gradient(135deg, #f0faeb 0%, #f9fff5 55%, #fff 100%);
    border-color: rgba(82, 196, 26, 0.16);

    .approval-stat-card__value {
      color: #389e0d;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #95de64 0%, #52c41a 100%);
    }
  }

  &--orange {
    background: linear-gradient(135deg, #fff7e6 0%, #fffdf5 55%, #fff 100%);
    border-color: rgba(250, 140, 22, 0.18);

    .approval-stat-card__value {
      color: #d46b08;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #ffc069 0%, #fa8c16 100%);
    }
  }

  &--cyan {
    background: linear-gradient(135deg, #e6fffb 0%, #f6fffd 55%, #fff 100%);
    border-color: rgba(19, 194, 194, 0.16);

    .approval-stat-card__value {
      color: #08979c;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #5cdbd3 0%, #13c2c2 100%);
    }
  }

  &--pink {
    background: linear-gradient(135deg, #fff0f6 0%, #fff5fa 55%, #fff 100%);
    border-color: rgba(235, 47, 150, 0.14);

    .approval-stat-card__value {
      color: #c41d7f;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #ff85c0 0%, #eb2f96 100%);
    }
  }

  &--purple {
    background: linear-gradient(135deg, #f6f0ff 0%, #fbf8ff 55%, #fff 100%);
    border-color: rgba(114, 46, 209, 0.16);

    .approval-stat-card__value {
      color: #531dab;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #b37feb 0%, #722ed1 100%);
    }
  }

  &--red {
    background: linear-gradient(135deg, #fff1f0 0%, #fff7f6 55%, #fff 100%);
    border-color: rgba(255, 77, 79, 0.18);

    .approval-stat-card__value {
      color: #cf1322;
    }

    .approval-stat-card__icon {
      background: linear-gradient(180deg, #ff7875 0%, #ff4d4f 100%);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
        rgba(255, 77, 79, 0.32);
    }
  }
}

.approval-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) calc(300 * 100vw / var(--design-w));
  gap: calc(16 * 100vw / var(--design-w));

  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
}

.approval-main {
  min-height: 0;
  height: 100%;
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    border-radius: inherit;
  }
}

.page-card {
  box-sizing: border-box;
  overflow: hidden;

  .approval-header__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #e8f4ff;
    --app-list-table-row-hover-bg: #f0f7ff;
  }
}

.approval-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.approval-messages {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  border-radius: calc(10 * 100vw / var(--design-w));
  background: #fff;
  border: 1px solid #e3edf5;
  box-shadow:
    0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.05),
    0 calc(8 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w)) rgba(15, 23, 42, 0.04);
  overflow: hidden;

  @media (max-width: 1200px) {
    max-height: calc(300 * 100vh / var(--design-h));
  }

  &__head {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(8 * 100vw / var(--design-w));
    padding: calc(16 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-bottom: 1px solid #eef2f6;
    background: linear-gradient(180deg, #f8fbff 0%, #fff 100%);
  }

  &__title-wrap {
    display: flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    min-width: 0;
  }

  &__title-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: calc(28 * 100vw / var(--design-w));
    height: calc(28 * 100vw / var(--design-w));
    min-width: 24px;
    min-height: 24px;
    border-radius: calc(6 * 100vw / var(--design-w));
    color: #1890ff;
    background: rgba(24, 144, 255, 0.1);
    font-size: max(14px, calc(14 * 100vw / var(--design-w)));
  }

  &__title {
    font-size: max(15px, calc(15 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #303133;
    line-height: 1.4;
  }

  &__count {
    flex-shrink: 0;
    min-width: calc(20 * 100vw / var(--design-w));
    padding: 0 calc(8 * 100vw / var(--design-w));
    height: calc(22 * 100vh / var(--design-h));
    min-height: 20px;
    border-radius: calc(11 * 100vh / var(--design-h));
    background: #ff4d4f;
    color: #fff;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    font-weight: 600;
    line-height: calc(22 * 100vh / var(--design-h));
    text-align: center;
  }

  &__list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: calc(12 * 100vh / var(--design-h));
    padding: calc(14 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    background: linear-gradient(180deg, #f7fafc 0%, #f3f7fb 100%);

    &::-webkit-scrollbar {
      width: calc(5 * 100vw / var(--design-w));
    }

    &::-webkit-scrollbar-thumb {
      border-radius: calc(4 * 100vw / var(--design-w));
      background: rgba(24, 144, 255, 0.25);
    }

    &::-webkit-scrollbar-track {
      background: transparent;
    }
  }

  &__empty {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: calc(120 * 100vh / var(--design-h));
    font-size: max(13px, calc(13 * 100vw / var(--design-w)));
    color: #94a3b8;
  }
}

.approval-message-item {
  position: relative;
  box-sizing: border-box;
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  border: 1px solid #e8eef4;
  box-shadow:
    0 calc(1 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) rgba(15, 23, 42, 0.04),
    0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.04);
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    background-color 0.2s ease;

  &:hover {
    transform: translateY(calc(-2 * 100vh / var(--design-h)));
    border-color: #b7daff;
    box-shadow:
      0 calc(4 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.1),
      0 calc(8 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w)) rgba(15, 23, 42, 0.06);
  }

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: calc(10 * 100vh / var(--design-h));
    bottom: calc(10 * 100vh / var(--design-h));
    width: calc(3 * 100vw / var(--design-w));
    min-width: 3px;
    border-radius: 0 calc(2 * 100vw / var(--design-w)) calc(2 * 100vw / var(--design-w)) 0;
    background: var(--msg-accent, #1890ff);
  }

  &--submit {
    --msg-accent: #1890ff;
    border-color: rgba(24, 144, 255, 0.2);
    background: linear-gradient(135deg, #fff 0%, #f7fbff 100%);
  }

  &--pass {
    --msg-accent: #52c41a;
    border-color: rgba(82, 196, 26, 0.22);
    background: linear-gradient(135deg, #fff 0%, #f6ffed 100%);
  }

  &--reject {
    --msg-accent: #fa8c16;
    border-color: rgba(250, 140, 22, 0.24);
    background: linear-gradient(135deg, #fff 0%, #fff7e6 100%);
  }

  &--void {
    --msg-accent: #ff4d4f;
    border-color: rgba(255, 77, 79, 0.22);
    background: linear-gradient(135deg, #fff 0%, #fff1f0 100%);
  }

  &--progress {
    --msg-accent: #722ed1;
    border-color: rgba(114, 46, 209, 0.2);
    background: linear-gradient(135deg, #fff 0%, #f9f0ff 100%);
  }

  &--unread {
    box-shadow:
      0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(15, 23, 42, 0.06),
      0 calc(6 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w)) rgba(15, 23, 42, 0.04);

    .approval-message-item__code {
      font-weight: 600;
    }
  }

  &--unread&--submit .approval-message-item__code {
    color: #096dd9;
  }

  &--unread&--pass .approval-message-item__code {
    color: #389e0d;
  }

  &--unread&--reject .approval-message-item__code {
    color: #d46b08;
  }

  &--unread&--void .approval-message-item__code {
    color: #cf1322;
  }

  &--unread&--progress .approval-message-item__code {
    color: #531dab;
  }

  &__top {
    display: flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    min-width: 0;
  }

  &__tag {
    flex-shrink: 0;
    padding: 0 calc(8 * 100vw / var(--design-w));
    height: calc(22 * 100vh / var(--design-h));
    min-height: 20px;
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    line-height: calc(22 * 100vh / var(--design-h));
    white-space: nowrap;
  }

  &--outage &__tag {
    color: #1890ff;
    background: rgba(24, 144, 255, 0.1);
    border: 1px solid rgba(24, 144, 255, 0.18);
  }

  &--energize &__tag {
    color: #52c41a;
    background: rgba(82, 196, 26, 0.1);
    border: 1px solid rgba(82, 196, 26, 0.18);
  }

  &__kind {
    flex-shrink: 0;
    padding: 0 calc(6 * 100vw / var(--design-w));
    height: calc(20 * 100vh / var(--design-h));
    min-height: 18px;
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: max(11px, calc(11 * 100vw / var(--design-w)));
    font-weight: 500;
    line-height: calc(20 * 100vh / var(--design-h));
    white-space: nowrap;
  }

  &--submit &__kind {
    color: #096dd9;
    background: rgba(24, 144, 255, 0.12);
  }

  &--pass &__kind {
    color: #389e0d;
    background: rgba(82, 196, 26, 0.12);
  }

  &--reject &__kind {
    color: #d46b08;
    background: rgba(250, 140, 22, 0.12);
  }

  &--void &__kind {
    color: #cf1322;
    background: rgba(255, 77, 79, 0.1);
  }

  &--progress &__kind {
    color: #531dab;
    background: rgba(114, 46, 209, 0.1);
  }

  &__code {
    flex: 1;
    min-width: 0;
    font-size: max(14px, calc(14 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #303133;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(10 * 100vw / var(--design-w));
    margin-top: calc(10 * 100vh / var(--design-h));
    padding-top: calc(10 * 100vh / var(--design-h));
    border-top: 1px dashed #eef2f6;
    min-width: 0;
  }

  &__desc {
    flex: 1;
    min-width: 0;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: #606266;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    flex-shrink: 0;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: #909399;
    line-height: 1.4;
  }
}

:deep(.ea-status) {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
}

:deep(.ea-status__dot) {
  display: inline-block;
  width: calc(8 * 100vw / var(--design-w));
  min-width: 6px;
  height: calc(8 * 100vw / var(--design-w));
  min-height: 6px;
  border-radius: 50%;
}

:deep(.ea-sign) {
  display: inline-block;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  font-weight: 500;
  line-height: 1.4;
}

:deep(.ea-sign--outage) {
  color: #1890ff;
  background: rgba(24, 144, 255, 0.12);
  border: 1px solid rgba(24, 144, 255, 0.25);
}

:deep(.ea-sign--energize) {
  color: #52c41a;
  background: rgba(82, 196, 26, 0.12);
  border: 1px solid rgba(82, 196, 26, 0.25);
}
</style>
