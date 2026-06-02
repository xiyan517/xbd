<template>
  <div class="energize-apply-panel electrician-apply-form">
    <div class="electrician-apply-form__section">
      <div class="electrician-apply-form__section-title">送电申请</div>
      <p class="electrician-apply-form__hint electrician-apply-form__hint--top">
        在本人已完成的停电流程（待送电）。
      </p>
      <el-form
        ref="formRef"
        class="electrician-apply-form__form"
        :model="form"
        :rules="formRules"
        :validate-on-rule-change="false"
        label-width="calc(120 * 100vw / var(--design-w))"
      >
        <el-form-item label="申请标识">
          <span class="electrician-apply-form__readonly">{{ APPLY_SIGN_UNIFIED }}</span>
        </el-form-item>
        <el-form-item label="选择待送电单" prop="ApplyId">
          <el-select
            v-model="form.ApplyId"
            class="electrician-apply-form__control"
            placeholder="请选择本人待送电的申请单"
            filterable
            clearable
            :loading="outageOptionsLoading"
            @change="onApplyChange"
          >
            <el-option
              v-for="item in eligibleApplyOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="selectedApply" label="申请编号">
          <span class="electrician-apply-form__readonly">{{ selectedApply.ApplyCode || '—' }}</span>
        </el-form-item>
        <el-form-item v-if="selectedApply" label="送电设备">
          <span class="electrician-apply-form__readonly">
            {{ formatEquipmentLabel(selectedApply) }}
          </span>
        </el-form-item>
        <el-form-item v-if="selectedApply" label="是否甩线">
          <span class="electrician-apply-form__readonly">
            {{ formatYesNoFlag(selectedApply.IsDisconnect ?? selectedApply.isDisconnect) }}
          </span>
        </el-form-item>
        <el-form-item label="送电事由" prop="EnergizeApplyContent">
          <el-input
            v-model="form.EnergizeApplyContent"
            class="electrician-apply-form__control"
            type="textarea"
            :rows="2"
            maxlength="255"
            show-word-limit
            placeholder="默认：停电事由+「已完成」，可续写说明（最多255字）"
          />
        </el-form-item>
      </el-form>
      <div class="electrician-apply-form__actions">
        <el-button :disabled="submitting" @click="handleReset">重置</el-button>
        <el-button
          type="primary"
          :loading="submitting"
          :disabled="submitting || submitLocked"
          @click="submitForm"
        >
          提交送电
        </el-button>
      </div>
    </div>

    <div v-loading="detailLoading" class="electrician-apply-form__section">
      <div class="electrician-apply-form__section-title">设备基本信息</div>
      <el-descriptions
        v-if="equipmentInfo"
        class="electrician-apply-form__desc"
        :column="2"
        border
      >
        <el-descriptions-item label="设备编号">{{ displayVal(equipmentInfo.Code) }}</el-descriptions-item>
        <el-descriptions-item label="设备名称">{{ displayVal(equipmentInfo.Name) }}</el-descriptions-item>
        <el-descriptions-item label="设备状态">{{ displayVal(equipmentInfo.State) }}</el-descriptions-item>
        <el-descriptions-item label="设备位置">{{ displayVal(equipmentInfo.LocalAddress) }}</el-descriptions-item>
        <el-descriptions-item label="负责人">{{ displayVal(equipmentInfo.PrincipalUser) }}</el-descriptions-item>
        <el-descriptions-item label="配电室">{{ displayVal(equipmentInfo.ElectricityRoom) }}</el-descriptions-item>
        <el-descriptions-item label="是否停送电">
          {{ formatIsElectricity(equipmentInfo.IsElectricity) }}
        </el-descriptions-item>
        <el-descriptions-item label="详情信息">{{ displayVal(equipmentInfo.JsonStr) }}</el-descriptions-item>
        <el-descriptions-item label="设备备注" :span="2">
          {{ displayVal(equipmentInfo.Remark) }}
        </el-descriptions-item>
      </el-descriptions>
      <p v-else-if="form.EquBaseInfoId" class="electrician-apply-form__empty">
        未获取到设备详情
      </p>
      <p v-else class="electrician-apply-form__hint">请先选择待送电单，将自动加载设备基本信息</p>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, onMounted, nextTick } from 'vue'
import moment from 'moment'
import { ElMessage, ElDescriptions, ElDescriptionsItem } from 'element-plus'
import {
  GetMyEnergizeEligibleOutageApplies,
  SubmitEnergizeApply,
} from '@/api/electrician'
import { GetEquipmentDetail } from '@/api/equipment'
import { APPLY_SIGN_UNIFIED, formatYesNoFlag } from '../../utils/electricityApply'

const COMPLETED_SUFFIX = '已完成'
const APPLY_CONTENT_MAX = 255

const formRef = ref()
const eligibleApplyOptions = ref([])
const outageOptionsLoading = ref(false)
const submitting = ref(false)
const submitLocked = ref(false)
const detailLoading = ref(false)
const equipmentInfo = ref(null)

function createFormState() {
  return {
    ApplyId: null,
    EquBaseInfoId: null,
    EnergizeApplyContent: '',
  }
}

const form = reactive(createFormState())

/** 仅提交时 validate()，不配置 trigger 避免失焦/变更触发 */
const formRules = {
  ApplyId: [{ required: true, message: '请选择待送电单' }],
  EnergizeApplyContent: [{ required: true, message: '请填写送电事由' }],
}

const selectedApply = computed(() => {
  if (form.ApplyId == null) return null
  return eligibleApplyOptions.value.find((item) => item.value === form.ApplyId)?.raw ?? null
})

function parseListPayload(raw) {
  if (raw == null || raw === '') return []
  let obj = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (Array.isArray(obj)) return obj
  const rows = obj?.Data ?? obj?.data ?? obj?.list ?? obj?.records
  return Array.isArray(rows) ? rows : []
}

function trimApplyContent(text) {
  if (!text || text.length <= APPLY_CONTENT_MAX) return text
  return text.slice(0, APPLY_CONTENT_MAX)
}

/** 送电事由 = 停电事由 + 「已完成」 */
function buildEnergizeContentFromOutage(outageContent) {
  const text = (outageContent ?? '').trim()
  if (!text) return COMPLETED_SUFFIX
  if (text.endsWith(COMPLETED_SUFFIX)) return text
  return `${text}${COMPLETED_SUFFIX}`
}

function getOutageContentFromRow(row) {
  if (!row) return ''
  return (row.ApplyContent ?? row.applyContent ?? '').trim()
}

function resolveEnergizeContentForSubmit() {
  const row = selectedApply.value
  const base = buildEnergizeContentFromOutage(getOutageContentFromRow(row))
  const input = form.EnergizeApplyContent?.trim()
  return trimApplyContent(input || base)
}

function formatEquipmentLabel(row) {
  const name = row?.Equipment ?? row?.equipment ?? ''
  const code = row?.EquCode ?? row?.equCode ?? ''
  const room = row?.ElectricityRoom ?? row?.electricityRoom ?? ''
  const parts = [name, code ? `(${code})` : '', room ? `· ${room}` : ''].filter(Boolean)
  return parts.join(' ') || '—'
}

function toApplyOption(row) {
  const id = row?.Id ?? row?.id
  const applyCode = row?.ApplyCode ?? row?.applyCode ?? ''
  const equipment = row?.Equipment ?? row?.equipment ?? ''
  const label = applyCode
    ? `${applyCode} · ${equipment || '设备'}`
    : equipment || String(id ?? '')
  return { label, value: id, raw: row }
}

function loadEligibleApplies() {
  outageOptionsLoading.value = true
  return GetMyEnergizeEligibleOutageApplies()
    .then((res) => {
      if (res.code !== 200) {
        ElMessage.error(res.msg || '获取待送电单失败')
        eligibleApplyOptions.value = []
        return
      }
      eligibleApplyOptions.value = parseListPayload(res.data)
        .map(toApplyOption)
        .filter((item) => item.value != null && item.value !== '')
      if (!eligibleApplyOptions.value.length) {
        ElMessage.info('暂无待送电单，请先完成停电流程至「待送电」')
      }
    })
    .finally(() => {
      outageOptionsLoading.value = false
    })
}

function loadEquipmentDetail(id) {
  if (id == null || id === '') {
    equipmentInfo.value = null
    return Promise.resolve()
  }
  detailLoading.value = true
  return GetEquipmentDetail(id)
    .then((res) => {
      if (res.code === 200) {
        const resData = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
        equipmentInfo.value = resData?.devEquipment ?? null
      } else {
        ElMessage.error(res.msg || '获取设备详情失败')
        equipmentInfo.value = null
      }
    })
    .catch(() => {
      equipmentInfo.value = null
    })
    .finally(() => {
      detailLoading.value = false
    })
}

function onApplyChange(applyId) {
  const row = eligibleApplyOptions.value.find((item) => item.value === applyId)?.raw
  if (!row) {
    form.EquBaseInfoId = null
    equipmentInfo.value = null
    return
  }
  form.EquBaseInfoId = row.EquBaseInfoId ?? row.equBaseInfoId ?? null
  form.EnergizeApplyContent = buildEnergizeContentFromOutage(getOutageContentFromRow(row))
  loadEquipmentDetail(form.EquBaseInfoId)
}

function buildSubmitPayload() {
  return {
    id: Number(form.ApplyId),
    energizeApplyContent: resolveEnergizeContentForSubmit(),
  }
}

async function submitForm() {
  if (submitting.value || submitLocked.value) return

  const valid = await formRef.value?.validate?.().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const res = await SubmitEnergizeApply(buildSubmitPayload())
    if (res.code !== 200) {
      ElMessage.error(res.msg || '提交失败')
      return
    }
    const d = res.data
    const applyCode = d?.ApplyCode ?? d?.applyCode ?? selectedApply.value?.ApplyCode
    ElMessage.success(
      applyCode
        ? `送电申请已提交，单号仍为 ${applyCode}，状态：送电审批中`
        : res.msg || '提交成功'
    )
    await handleReset()
    loadEligibleApplies()
  } catch {
    ElMessage.error('提交失败')
  } finally {
    submitting.value = false
  }
}

/** 与「重置」按钮相同（提交成功后也会调用） */
async function handleReset() {
  formRef.value?.clearValidate?.()
  Object.assign(form, createFormState())
  equipmentInfo.value = null
  submitLocked.value = false
  await nextTick()
  formRef.value?.clearValidate?.()
  await nextTick()
}

function displayVal(v) {
  if (v == null || v === '') return '—'
  return String(v)
}

function formatIsElectricity(v) {
  if (v === true || v === 'true' || v === 1 || v === '1') return '是'
  if (v === false || v === 'false' || v === 0 || v === '0') return '否'
  return displayVal(v)
}

function initForm(row = {}) {
  handleReset()
  loadEligibleApplies().then(() => {
    if (!row || !Object.keys(row).length) return
    const id = row.Id ?? row.id
    if (id) {
      form.ApplyId = id
      onApplyChange(id)
    }
  })
}

onMounted(() => {
  loadEligibleApplies()
})

defineExpose({ initForm, form })
</script>

<style scoped lang="less">
.energize-apply-panel {
  box-sizing: border-box;
  min-height: 100%;
}

.electrician-apply-form {
  display: flex;
  flex-direction: column;
  gap: calc(20 * 100vh / var(--design-h));
  min-height: 100%;

  &__section {
    box-sizing: border-box;
    padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    border: 1px solid #ebeef5;
    border-radius: calc(6 * 100vw / var(--design-w));
    background: #fff;
  }

  &__section-title {
    position: relative;
    margin-bottom: calc(12 * 100vh / var(--design-h));
    padding-left: calc(10 * 100vw / var(--design-w));
    font-size: max(14px, calc(15 * 100vw / var(--design-w)));
    font-weight: 600;
    line-height: 1.4;
    color: #303133;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      width: calc(3 * 100vw / var(--design-w));
      height: 1em;
      transform: translateY(-50%);
      background-color: var(--el-color-primary);
      border-radius: calc(2 * 100vw / var(--design-w));
    }
  }

  &__form {
    margin-bottom: 0;
  }

  &__control {
    width: 100%;
    max-width: calc(480 * 100vw / var(--design-w));
  }

  &__readonly {
    font-size: var(--app-filter-control-font-size);
    color: #606266;

    &--block {
      max-width: calc(480 * 100vw / var(--design-w));
      line-height: 1.6;
      white-space: pre-wrap;
      word-break: break-word;
    }
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));
    margin-top: calc(12 * 100vh / var(--design-h));
    padding-top: calc(12 * 100vh / var(--design-h));
    border-top: 1px solid #ebeef5;
  }

  &__desc {
    :deep(.el-descriptions__label) {
      width: calc(108 * 100vw / var(--design-w));
      font-size: var(--app-filter-control-font-size);
      background-color: var(--app-list-table-header-bg, #f5f8fc) !important;
    }

    :deep(.el-descriptions__content) {
      font-size: var(--app-filter-control-font-size);
    }
  }

  &__hint,
  &__empty {
    margin: 0;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.5;
    color: #909399;
  }

  &__hint--top {
    margin-bottom: calc(12 * 100vh / var(--design-h));
  }

  &__empty {
    color: #e6a23c;
  }
}
</style>
