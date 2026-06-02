<template>
  <div class="outage-apply-panel electrician-apply-form">
    <div class="electrician-apply-form__section">
      <div class="electrician-apply-form__section-title">申请信息</div>
      <el-form
        ref="formRef"
        class="electrician-apply-form__form"
        :model="form"
        :rules="formRules"
        :validate-on-rule-change="false"
        label-width="calc(108 * 100vw / var(--design-w))"
      >
        <el-form-item label="申请标识">
          <span class="electrician-apply-form__readonly">{{ form.ApplySign }}</span>
        </el-form-item>
        <el-form-item label="申请编码">
          <span class="electrician-apply-form__readonly">{{ form.ApplyCode || '保存后自动生成' }}</span>
        </el-form-item>
        <el-form-item label="停送电设备" prop="EquBaseInfoId">
          <el-select
            v-model="form.EquBaseInfoId"
            class="electrician-apply-form__control"
            placeholder="请选择设备"
            filterable
            clearable
            :loading="optionsLoading"
            @change="onEquipmentChange"
          >
            <el-option
              v-for="item in equipmentOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="停电申请日期" prop="ApplyDate">
          <el-date-picker
            v-model="form.ApplyDate"
            class="electrician-apply-form__control"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="请选择申请日期"
          />
        </el-form-item>
        <el-form-item label="是否甩线" prop="IsDisconnect">
          <el-radio-group v-model="form.IsDisconnect" class="electrician-apply-form__radio">
            <el-radio :value="true">是</el-radio>
            <el-radio :value="false">否</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="停电事由" prop="ApplyContent">
          <el-input
            v-model="form.ApplyContent"
            class="electrician-apply-form__control"
            type="textarea"
            :rows="2"
            maxlength="255"
            show-word-limit
            placeholder="请填写停电事由（最多255字）"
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
          提交申请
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
      <p v-else class="electrician-apply-form__hint">请先选择停电设备，将自动加载并展示基本信息</p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, nextTick } from 'vue'
import moment from 'moment'
import { ElMessage, ElDescriptions, ElDescriptionsItem } from 'element-plus'
import { GetAllElectricityEquipment, SaveElectricityApply } from '@/api/electrician'
import { GetEquipmentDetail } from '@/api/equipment'
import { useUserStore } from '@/store/modules/user'

import { APPLY_SIGN_UNIFIED } from '../../utils/electricityApply'

const APPLY_SIGN = APPLY_SIGN_UNIFIED
/** 与 prod_electricity_apply.State 一致；新建停送电单默认「停电审批中」，完整流转见 electricityApply.js */
const DEFAULT_STATE = '停电审批中'

const userStore = useUserStore()
const formRef = ref()
const equipmentOptions = ref([])
const optionsLoading = ref(false)
const submitting = ref(false)
/** 提交成功后锁定，防止重复提交；重置表单后解除 */
const submitLocked = ref(false)
const detailLoading = ref(false)
const equipmentInfo = ref(null)

function createFormState() {
  return {
    Id: null,
    ApplySign: APPLY_SIGN,
    ApplyCode: '',
    ApplyDate: moment().format('YYYY-MM-DD'),
    EquBaseInfoId: null,
    State: DEFAULT_STATE,
    ApplyContent: '',
    AttributionUserId: null,
    IsDisconnect: false,
  }
}

const form = reactive(createFormState())

const formRules = {
  EquBaseInfoId: [{ required: true, message: '请选择停电设备' }],
  ApplyDate: [{ required: true, message: '请选择申请日期' }],
  IsDisconnect: [{ required: true, message: '请选择是否甩线' }],
  ApplyContent: [{ required: true, message: '请填写事由'}],
}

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

function toEquipmentOption(row) {
  const id = row?.Id ?? row?.id ?? row?.value ?? row?.Value
  const name = row?.Name ?? row?.name ?? row?.label ?? row?.Label ?? ''
  const code = row?.Code ?? row?.code ?? ''
  const label = code ? `${name} (${code})` : name || String(id ?? '')
  return { label, value: id, raw: row }
}


function loadEquipmentOptions() {
  optionsLoading.value = true
  return GetAllElectricityEquipment()
    .then((res) => {
      if (res.code !== 200) {
        ElMessage.error(res.msg || '获取设备列表失败')
        equipmentOptions.value = []
        return
      }
      equipmentOptions.value = parseListPayload(res.data)
        .map(toEquipmentOption)
        .filter((item) => item.value != null && item.value !== '')
    })
    .finally(() => {
      optionsLoading.value = false
    })
}


function loadEquipmentDetail(id) {
  if (id == null || id === '') {
    equipmentInfo.value = null
    return Promise.resolve()
  }
  // const fallback = findEquipmentOption(id)?.raw
  detailLoading.value = true
  return GetEquipmentDetail(id)
    .then((res) => {
      // console.log("loadEquipmentDetail", res)
      if (res.code == 200) {
        let resData = JSON.parse(res.data)
        equipmentInfo.value = resData.devEquipment
        detailLoading.value = false

      }else{
        ElMessage.error(res.msg || '获取设备详情失败')
        detailLoading.value = false
        return
      }
    })
}

function onEquipmentChange(id) {
  loadEquipmentDetail(id)
}

function buildSubmitPayload() {
  const userId = userStore.getUserInfo?.userInfo?.id ?? userStore.getUserInfo?.userInfo?.Id
  const equId = form.EquBaseInfoId != null && form.EquBaseInfoId !== ''
    ? Number(form.EquBaseInfoId)
    : null
  return {
    id: form.Id ? Number(form.Id) : 0,
    applySign: form.ApplySign,
    applyCode: form.ApplyCode || undefined,
    applyDate: form.ApplyDate ? `${form.ApplyDate}T00:00:00` : undefined,
    equBaseInfoId: equId,
    state: form.State,
    applyContent: form.ApplyContent?.trim() || '',
    attributionUserId: form.AttributionUserId ?? userId ?? undefined,
    isDisconnect: form.IsDisconnect === true,
    isDeleted: false,
  }
}

async function submitForm() {
  if (submitting.value || submitLocked.value) return

  const valid = await formRef.value?.validate?.().catch(() => false)
  if (!valid) return

  submitting.value = true
  let succeeded = false
  try {
    const res = await SaveElectricityApply(buildSubmitPayload())
    if (res.code !== 200) {
      ElMessage.error(res.msg || '保存失败')
      return
    }
    const d = res.data
    const applyCode = d?.ApplyCode ?? d?.applyCode
    const msg =
      typeof d === 'string'
        ? d
        : applyCode
          ? `${res.msg || '保存成功'}，申请编号：${applyCode}`
          : res.msg || '保存成功'
    ElMessage.success(msg)
    succeeded = true
  } catch {
    ElMessage.error('保存失败')
  } finally {
    submitting.value = false
  }
  if (succeeded) {
    await handleReset()
  }
}

/** 与「重置」按钮相同 */
async function handleReset() {
  formRef.value?.clearValidate?.()
  Object.assign(form, createFormState())
  equipmentInfo.value = null
  submitLocked.value = false
  await nextTick()
  formRef.value?.clearValidate?.()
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

/** 编辑时回填（字段与 prod_electricity_apply 一致） */
function initForm(row = {}) {
  handleReset()
  if (!row || !Object.keys(row).length) return
  if (row.Id ?? row.id) submitLocked.value = true
  form.Id = row.Id ?? row.id ?? null
  form.ApplySign = row.ApplySign ?? row.applySign ?? APPLY_SIGN
  form.ApplyCode = row.ApplyCode ?? row.applyCode ?? ''
  form.ApplyDate = row.ApplyDate
    ? moment(row.ApplyDate).format('YYYY-MM-DD')
    : form.ApplyDate
  form.EquBaseInfoId = row.EquBaseInfoId ?? row.equBaseInfoId ?? null
  form.State = row.State ?? row.state ?? DEFAULT_STATE
  form.ApplyContent = row.ApplyContent ?? row.applyContent ?? ''
  form.AttributionUserId = row.AttributionUserId ?? row.attributionUserId ?? null
  const disconnect = row.IsDisconnect ?? row.isDisconnect
  form.IsDisconnect =
    disconnect === true || disconnect === 'true' || disconnect === 1 || disconnect === '1'
  loadEquipmentOptions().then(() => {
    if (form.EquBaseInfoId) loadEquipmentDetail(form.EquBaseInfoId)
  })
}

onMounted(() => {
  loadEquipmentOptions()
})

defineExpose({ initForm, buildSubmitPayload, form })
</script>

<style scoped lang="less">
.outage-apply-panel {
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

  &__radio {
    display: flex;
    flex-wrap: wrap;
    gap: calc(16 * 100vw / var(--design-w));
  }

  &__readonly {
    font-size: var(--app-filter-control-font-size);
    color: #606266;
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

  &__empty {
    color: #e6a23c;
  }
}
</style>
