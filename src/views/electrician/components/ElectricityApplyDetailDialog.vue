<template>
  <el-drawer
    v-model="visible"
    title="申请详情"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="electricity-apply-detail-drawer"
  >
    <div v-loading="loading" class="electricity-apply-detail-drawer__body">
      <div v-if="detailRow" class="electricity-apply-detail">
        <div class="electricity-apply-detail__hero">
          <div class="electricity-apply-detail__hero-top">
            <span class="electricity-apply-detail__code">
              {{ displayElectricityDetail(detailRow.ApplyCode) }}
            </span>
            <span
              class="electricity-apply-detail__sign"
              :class="getApplySignDetailClass(detailRow, 'electricity-apply-detail')"
            >
              {{ getApplySignDetailText(detailRow) }}
            </span>
            <el-tag
              class="electricity-apply-detail__state"
              :type="getElectricityDetailStateTagType(detailRow.State)"
              effect="light"
              round
            >
              {{ displayElectricityDetail(detailRow.State) }}
            </el-tag>
          </div>
          <div class="electricity-apply-detail__hero-meta">
            <span class="electricity-apply-detail__meta-item">
              <span class="electricity-apply-detail__meta-label">停电申请日期</span>
              <span class="electricity-apply-detail__meta-value">
                {{ formatElectricityApplyDateTime(detailRow.ApplyDate) }}
              </span>
            </span>
            <span class="electricity-apply-detail__meta-item">
              <span class="electricity-apply-detail__meta-label">送电申请时间</span>
              <span class="electricity-apply-detail__meta-value">
                {{ formatElectricityApplyDateTime(detailRow.EnergizeApplyDate) }}
              </span>
            </span>
            <span class="electricity-apply-detail__meta-item">
              <span class="electricity-apply-detail__meta-label">创建时间</span>
              <span class="electricity-apply-detail__meta-value">
                {{ formatElectricityApplyDateTime(detailRow.CreateDate) }}
              </span>
            </span>
          </div>
        </div>

        <section class="electricity-apply-detail__block">
          <div class="electricity-apply-detail__section-title">设备信息</div>
          <el-descriptions class="electricity-apply-detail__desc" :column="2" border>
            <el-descriptions-item label="设备编号">
              {{ displayElectricityDetail(detailRow.EquCode) }}
            </el-descriptions-item>
            <el-descriptions-item label="设备名称">
              {{ displayElectricityDetail(detailRow.Equipment) }}
            </el-descriptions-item>
            <el-descriptions-item label="配电室" :span="2">
              {{ displayElectricityDetail(detailRow.ElectricityRoom) }}
            </el-descriptions-item>
          </el-descriptions>
        </section>

        <section class="electricity-apply-detail__block">
          <div class="electricity-apply-detail__section-title">人员信息</div>
          <el-descriptions class="electricity-apply-detail__desc" :column="2" border>
            <el-descriptions-item label="申请人">
              {{ displayElectricityDetail(detailRow.CreateName) }}
            </el-descriptions-item>
            <el-descriptions-item label="归属人">
              {{ displayElectricityDetail(detailRow.AttributionName) }}
            </el-descriptions-item>
            <el-descriptions-item label="角色名称">
              {{ displayElectricityDetail(detailRow.RoleName) }}
            </el-descriptions-item>
            <el-descriptions-item label="岗位">
              {{ displayElectricityDetail(detailRow.PostName) }}
            </el-descriptions-item>
            <el-descriptions-item label="职位" :span="2">
              {{ displayElectricityDetail(detailRow.OfficeName) }}
            </el-descriptions-item>
          </el-descriptions>
        </section>

        <section class="electricity-apply-detail__block">
          <div class="electricity-apply-detail__section-title">申请内容</div>
          <el-descriptions class="electricity-apply-detail__desc" :column="2" border>
            <el-descriptions-item label="停电事由" :span="2">
              <span class="electricity-apply-detail__text">
                {{ displayElectricityDetail(detailRow.ApplyContent) }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item label="送电事由" :span="2">
              <span class="electricity-apply-detail__text">
                {{ displayElectricityDetail(detailRow.EnergizeApplyContent) }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item label="备注" :span="2">
              <span class="electricity-apply-detail__text electricity-apply-detail__text--muted">
                {{ displayElectricityDetail(detailRow.Remark) }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item
              v-if="!isEnergizeWorkflowState(detailRow.State)"
              label="是否甩线"
            >
              {{ formatYesNoFlag(detailRow.IsDisconnect) }}
            </el-descriptions-item>
            <el-descriptions-item
              v-if="!isEnergizeWorkflowState(detailRow.State)"
              label="甩线人"
            >
              {{ displayElectricityDetail(detailRow.DisconnectUserName) }}
            </el-descriptions-item>
            <el-descriptions-item label="接线人">
              {{ displayElectricityDetail(detailRow.ConnectUserName) }}
            </el-descriptions-item>
          </el-descriptions>
        </section>

        <section class="electricity-apply-detail__block electricity-apply-detail__messages">
          <div class="electricity-apply-detail__section-title">消息记录</div>
          <div v-loading="messagesLoading" class="electricity-apply-detail__message-list">
            <div
              v-if="!messagesLoading && !messageReminders.length"
              class="electricity-apply-detail__message-empty"
            >
              暂无消息记录
            </div>
            <div
              v-for="item in messageReminders"
              :key="item.id"
              class="electricity-apply-detail__message-item"
              :class="[
                `electricity-apply-detail__message-item--${item.messageKind}`,
                { 'electricity-apply-detail__message-item--unread': item.unreadPc },
              ]"
            >
              <div class="electricity-apply-detail__message-head">
                <span class="electricity-apply-detail__message-kind">{{ item.messageKindLabel }}</span>
                <span class="electricity-apply-detail__message-time">{{ item.timeText }}</span>
              </div>
              <div class="electricity-apply-detail__message-content">{{ item.desc }}</div>
              <div class="electricity-apply-detail__message-meta">
                <span>PC：{{ item.statePc }}</span>
                <span>APP：{{ item.stateApp }}</span>
                <span v-if="item.reminderUserName || item.reminderUserId">
                  提醒人：{{ item.reminderUserName || item.reminderUserId }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section class="electricity-apply-detail__block electricity-apply-detail__path">
          <div class="electricity-apply-detail__section-title">流程路径</div>
          <div class="electricity-apply-detail__timeline">
            <div
              v-for="group in workflowGroups"
              :key="group.key"
              class="electricity-apply-detail__phase"
              :class="`electricity-apply-detail__phase--${group.theme}`"
            >
              <div class="electricity-apply-detail__phase-head">
                <span class="electricity-apply-detail__phase-badge">{{ group.label }}</span>
              </div>
              <div class="electricity-apply-detail__phase-list">
                <div
                  v-for="(step, stepIndex) in group.steps"
                  :key="step.key"
                  class="electricity-apply-detail__node"
                  :class="[
                    `electricity-apply-detail__node--${step.status}`,
                    { 'electricity-apply-detail__node--last': stepIndex === group.steps.length - 1 },
                  ]"
                >
                  <div class="electricity-apply-detail__node-rail">
                    <span class="electricity-apply-detail__node-dot"></span>
                    <span
                      v-if="stepIndex !== group.steps.length - 1"
                      class="electricity-apply-detail__node-line"
                    ></span>
                  </div>
                  <div class="electricity-apply-detail__node-body">
                    <span class="electricity-apply-detail__node-title">{{ step.label }}</span>
                    <span v-if="step.status === 'process'" class="electricity-apply-detail__node-tag">
                      当前
                    </span>
                    <span v-else-if="step.status === 'error'" class="electricity-apply-detail__node-tag is-error">
                      已终止
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </el-drawer>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage, ElDescriptions, ElDescriptionsItem, ElTag, ElDrawer } from 'element-plus'
import { GetElectricityApplyById, GetElectricityApplyMessageReminders } from '@/api/electrician'
import {
  displayElectricityDetail,
  formatElectricityApplyDateTime,
  formatYesNoFlag,
  getApplySignDetailClass,
  getApplySignDetailText,
  getElectricityDetailStateTagType,
  isEnergizeWorkflowState,
  parseElectricityApplyDetailPayload,
  buildElectricityApplyWorkflowGroups,
  mapSafeMessageReminderItem,
  parseSafeMessageReminderList,
} from '../utils/electricityApply'

const drawerSize = 'calc(800 * 100vw / var(--design-w))'

const visible = ref(false)
const loading = ref(false)
const messagesLoading = ref(false)
const detailRow = ref(null)
const messageReminders = ref([])

const workflowGroups = computed(() =>
  detailRow.value ? buildElectricityApplyWorkflowGroups(detailRow.value) : [],
)

async function loadMessageReminders(applyId) {
  if (applyId <= 0) {
    messageReminders.value = []
    return
  }

  messagesLoading.value = true
  try {
    const res = await GetElectricityApplyMessageReminders(applyId)
    if (res.code === 200) {
      const raw = parseSafeMessageReminderList(res.data)
      messageReminders.value = raw.map(mapSafeMessageReminderItem)
    } else {
      messageReminders.value = []
    }
  } catch {
    messageReminders.value = []
  } finally {
    messagesLoading.value = false
  }
}

async function open(rowOrId) {
  const fallbackRow = typeof rowOrId === 'object' && rowOrId != null ? { ...rowOrId } : null
  const applyId = Number(
    typeof rowOrId === 'object' ? (rowOrId.Id ?? rowOrId.id) : rowOrId,
  )

  visible.value = true
  loading.value = true
  detailRow.value = fallbackRow
  messageReminders.value = []

  try {
    if (applyId > 0) {
      const [detailRes] = await Promise.all([
        GetElectricityApplyById(applyId),
        loadMessageReminders(applyId),
      ])
      if (detailRes.code === 200) {
        const data = parseElectricityApplyDetailPayload(detailRes.data)
        detailRow.value = data || fallbackRow
        if (!detailRow.value) {
          ElMessage.error('获取详情失败')
          visible.value = false
        }
      } else {
        ElMessage.error(detailRes.msg || '获取详情失败')
        if (!detailRow.value) visible.value = false
      }
    } else if (!fallbackRow) {
      ElMessage.error('无效的申请单')
      visible.value = false
    }
  } catch {
    ElMessage.error('获取详情失败')
    if (!detailRow.value) visible.value = false
  } finally {
    loading.value = false
  }
}

defineExpose({ open })
</script>

<style lang="less">
.electricity-apply-detail-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.electricity-apply-detail-drawer.el-drawer {
  .el-drawer__header,
  .el-drawer__body {
    background: transparent;
  }

  .el-drawer__header {
    margin-bottom: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(12 * 100vh / var(--design-h));
  }

  .el-drawer__title {
    font-size: calc(18 * 100vw / var(--design-w));
    font-weight: 600;
    line-height: 1.4;
    color: #000000;
  }

  .el-drawer__body {
    display: flex;
    flex-direction: column;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow: hidden;
  }
}
</style>

<style scoped lang="less">
.electricity-apply-detail-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.electricity-apply-detail {
  display: flex;
  flex-direction: column;
  gap: calc(20 * 100vh / var(--design-h));

  &__hero {
    padding: calc(14 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: calc(8 * 100vw / var(--design-w));
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(219, 237, 247, 0.9);
    box-sizing: border-box;
  }

  &__hero-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: calc(10 * 100vw / var(--design-w));
  }

  &__code {
    font-size: max(16px, calc(17 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #000000;
    letter-spacing: 0.02em;
  }

  &__sign {
    display: inline-flex;
    align-items: center;
    padding: calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    font-weight: 500;
    line-height: 1.4;

    &--outage {
      color: #1890ff;
      background: rgba(24, 144, 255, 0.1);
      border: 1px solid rgba(24, 144, 255, 0.2);
    }

    &--energize {
      color: #52c41a;
      background: rgba(82, 196, 26, 0.1);
      border: 1px solid rgba(82, 196, 26, 0.2);
    }
  }

  &__state {
    font-weight: 500;
  }

  &__hero-meta {
    display: flex;
    flex-wrap: wrap;
    gap: calc(16 * 100vw / var(--design-w));
    margin-top: calc(12 * 100vh / var(--design-h));
    padding-top: calc(12 * 100vh / var(--design-h));
    border-top: 1px dashed rgba(24, 144, 255, 0.15);
  }

  &__meta-item {
    display: inline-flex;
    align-items: baseline;
    gap: calc(8 * 100vw / var(--design-w));
  }

  &__meta-label {
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: #666666;
  }

  &__meta-value {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 500;
    color: #000000;
  }

  &__block {
    padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    background: rgba(255, 255, 255, 0.72);
    border-radius: calc(8 * 100vw / var(--design-w));
    box-sizing: border-box;
  }

  &__section-title {
    position: relative;
    display: inline-block;
    padding-left: calc(12 * 100vw / var(--design-w));
    margin-bottom: calc(10 * 100vh / var(--design-h));
    font-size: calc(12 * 100vw / var(--design-w));
    font-weight: var(--app-section-title-font-weight, 600);
    line-height: 1.4;
    color: var(--app-section-title-color, #333333);

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      width: var(--app-section-title-accent-width, calc(3 * 100vw / var(--design-w)));
      height: 1em;
      transform: translateY(-50%);
      background-color: var(--el-color-primary);
      border-radius: calc(2 * 100vw / var(--design-w));
    }
  }

  &__desc {
    :deep(.el-descriptions__label) {
      width: calc(108 * 100vw / var(--design-w));
      font-size: var(--app-filter-control-font-size, 13px);
      font-weight: 500;
      color: #666666;
      background-color: var(--app-list-table-header-bg, #f5f8fc) !important;
    }

    :deep(.el-descriptions__content) {
      font-size: var(--app-filter-control-font-size, 13px);
      color: #000000;
      line-height: 1.55;
      word-break: break-word;
    }

    :deep(.el-descriptions__cell) {
      padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    }
  }

  &__text {
    display: block;
    white-space: pre-wrap;
    line-height: 1.6;

    &--muted {
      color: #666666;
    }
  }

  &__path {
    margin-bottom: calc(4 * 100vh / var(--design-h));
    background: rgba(255, 255, 255, 0.88);
  }

  &__messages {
    background: rgba(255, 255, 255, 0.88);
  }

  &__message-list {
    display: flex;
    flex-direction: column;
    gap: calc(10 * 100vh / var(--design-h));
    min-height: calc(48 * 100vh / var(--design-h));
  }

  &__message-empty {
    padding: calc(20 * 100vh / var(--design-h)) 0;
    text-align: center;
    font-size: calc(13 * 100vw / var(--design-w));
    color: #909399;
  }

  &__message-item {
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    border-radius: calc(8 * 100vw / var(--design-w));
    border: 1px solid rgba(219, 237, 247, 0.9);
    background: rgba(245, 248, 252, 0.72);
    box-sizing: border-box;

    &--unread {
      border-color: rgba(24, 144, 255, 0.28);
      background: rgba(24, 144, 255, 0.04);
    }

    &--pass {
      border-left: calc(3 * 100vw / var(--design-w)) solid #52c41a;
    }

    &--reject,
    &--void {
      border-left: calc(3 * 100vw / var(--design-w)) solid #ff4d4f;
    }

    &--progress {
      border-left: calc(3 * 100vw / var(--design-w)) solid #1890ff;
    }

    &--submit {
      border-left: calc(3 * 100vw / var(--design-w)) solid #909399;
    }
  }

  &__message-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(8 * 100vw / var(--design-w));
    margin-bottom: calc(6 * 100vh / var(--design-h));
  }

  &__message-kind {
    display: inline-flex;
    align-items: center;
    padding: 0 calc(8 * 100vw / var(--design-w));
    height: calc(20 * 100vh / var(--design-h));
    min-height: 18px;
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: calc(11 * 100vw / var(--design-w));
    font-weight: 500;
    color: #1890ff;
    background: rgba(24, 144, 255, 0.1);
  }

  &__message-time {
    flex-shrink: 0;
    font-size: calc(12 * 100vw / var(--design-w));
    color: #909399;
  }

  &__message-content {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.55;
    color: #333333;
    word-break: break-word;
    white-space: pre-wrap;
  }

  &__message-meta {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vw / var(--design-w)) calc(16 * 100vw / var(--design-w));
    margin-top: calc(8 * 100vh / var(--design-h));
    font-size: calc(12 * 100vw / var(--design-w));
    color: #666666;
  }

  &__timeline {
    display: flex;
    flex-direction: column;
    gap: calc(18 * 100vh / var(--design-h));
  }

  &__phase {
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    border-radius: calc(8 * 100vw / var(--design-w));
    background: rgba(245, 248, 252, 0.72);
    border: 1px solid rgba(219, 237, 247, 0.65);
    box-sizing: border-box;

    &--outage {
      .electricity-apply-detail__phase-badge {
        color: #1890ff;
        background: rgba(24, 144, 255, 0.1);
        border-color: rgba(24, 144, 255, 0.18);
      }
    }

    &--energize {
      .electricity-apply-detail__phase-badge {
        color: #52c41a;
        background: rgba(82, 196, 26, 0.1);
        border-color: rgba(82, 196, 26, 0.18);
      }
    }

    &--error {
      background: rgba(255, 245, 245, 0.72);
      border-color: rgba(255, 77, 79, 0.15);

      .electricity-apply-detail__phase-badge {
        color: #ff4d4f;
        background: rgba(255, 77, 79, 0.08);
        border-color: rgba(255, 77, 79, 0.18);
      }
    }
  }

  &__phase-head {
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__phase-badge {
    display: inline-flex;
    align-items: center;
    padding: calc(3 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: 999px;
    border: 1px solid transparent;
    font-size: calc(12 * 100vw / var(--design-w));
    font-weight: 600;
    line-height: 1.4;
  }

  &__phase-list {
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  &__node {
    display: flex;
    align-items: stretch;
    gap: calc(12 * 100vw / var(--design-w));
    min-height: calc(36 * 100vh / var(--design-h));

    &--last {
      min-height: auto;
    }
  }

  &__node-rail {
    position: relative;
    flex-shrink: 0;
    width: calc(18 * 100vw / var(--design-w));
    display: flex;
    justify-content: center;
  }

  &__node-dot {
    position: relative;
    z-index: 1;
    width: calc(10 * 100vw / var(--design-w));
    height: calc(10 * 100vw / var(--design-w));
    margin-top: calc(6 * 100vh / var(--design-h));
    border-radius: 50%;
    background: #dcdfe6;
    box-shadow: 0 0 0 calc(3 * 100vw / var(--design-w)) #fff;
    box-sizing: border-box;
  }

  &__node-line {
    position: absolute;
    top: calc(16 * 100vh / var(--design-h));
    bottom: calc(-4 * 100vh / var(--design-h));
    left: 50%;
    width: calc(2 * 100vw / var(--design-w));
    transform: translateX(-50%);
    background: #e4e7ed;
    border-radius: calc(2 * 100vw / var(--design-w));
  }

  &__node-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
    padding: calc(2 * 100vh / var(--design-h)) 0 calc(14 * 100vh / var(--design-h));
  }

  &__node-title {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    color: #909399;
    word-break: break-all;
  }

  &__node-tag {
    display: inline-flex;
    align-items: center;
    padding: 0 calc(8 * 100vw / var(--design-w));
    height: calc(20 * 100vh / var(--design-h));
    min-height: 18px;
    border-radius: calc(4 * 100vw / var(--design-w));
    font-size: calc(11 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1;
    color: var(--el-color-primary);
    background: rgba(24, 144, 255, 0.1);

    &.is-done {
      color: #52c41a;
      background: rgba(82, 196, 26, 0.1);
    }

    &.is-error {
      color: #ff4d4f;
      background: rgba(255, 77, 79, 0.1);
    }
  }

  &__node--finish {
    .electricity-apply-detail__node-dot {
      background: #52c41a;
    }

    .electricity-apply-detail__node-line {
      background: rgba(82, 196, 26, 0.35);
    }

    .electricity-apply-detail__node-title {
      color: #333333;
    }
  }

  &__node--process {
    .electricity-apply-detail__node-dot {
      width: calc(12 * 100vw / var(--design-w));
      height: calc(12 * 100vw / var(--design-w));
      margin-top: calc(5 * 100vh / var(--design-h));
      background: #1890ff;
      box-shadow:
        0 0 0 calc(3 * 100vw / var(--design-w)) #fff,
        0 0 0 calc(5 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.18);
    }

    .electricity-apply-detail__node-line {
      background: linear-gradient(180deg, rgba(24, 144, 255, 0.45) 0%, #e4e7ed 100%);
    }

    .electricity-apply-detail__node-title {
      color: #1890ff;
      font-weight: 600;
    }
  }

  &__node--error {
    .electricity-apply-detail__node-dot {
      background: #ff4d4f;
      box-shadow:
        0 0 0 calc(3 * 100vw / var(--design-w)) #fff,
        0 0 0 calc(5 * 100vw / var(--design-w)) rgba(255, 77, 79, 0.16);
    }

    .electricity-apply-detail__node-title {
      color: #ff4d4f;
      font-weight: 600;
    }
  }
}
</style>
