<template>
  <div class="app-container camera-manage">
    <div class="page-head">
      <h3 class="page-title">摄像头管理</h3>
      <el-button type="primary" @click="openCreate">新增摄像头</el-button>
    </div>

    <div class="search-container" style="padding: 12px 15px">
      <el-form :inline="true" @submit.prevent>
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" clearable placeholder="名称/IP/地点/机型" style="width: 180px" />
        </el-form-item>
        <el-form-item label="分组">
          <el-select v-model="query.groupName" clearable placeholder="全部" style="width: 160px">
            <el-option v-for="g in groupOptions" :key="g" :label="g" :value="g" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="load">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="rows" border stripe style="width: 100%">
        <el-table-column prop="cameraName" label="名称" min-width="120" show-overflow-tooltip />
        <el-table-column prop="cameraModel" label="机型" width="110" show-overflow-tooltip />
        <el-table-column prop="cameraGroup" label="分组" width="100" show-overflow-tooltip />
        <el-table-column prop="location" label="地点" min-width="100" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP" width="130" />
        <el-table-column prop="port" label="端口" width="72" />
        <el-table-column prop="streamKey" label="流标识(StreamKey)" min-width="120" show-overflow-tooltip />
        <el-table-column label="启用" width="72">
          <template #default="{ row }">
            <el-tag :type="row.isEnable ? 'success' : 'info'" size="small">{{
              row.isEnable ? '是' : '否'
            }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pager">
        <el-pagination
          v-model:current-page="query.pageIndex"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="load"
          @size-change="load"
        />
      </div>
    </el-card>

    <Dialog v-model="dlgVisible" :title="dlgTitle" width="560px" destroy-on-close @closed="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="名称" prop="cameraName">
          <el-input v-model="form.cameraName" placeholder="摄像头名称" />
        </el-form-item>
        <el-form-item label="机型" prop="cameraModel">
          <el-input v-model="form.cameraModel" placeholder="厂家/型号，可选" />
        </el-form-item>
        <el-form-item label="分组" prop="cameraGroup">
          <el-input v-model="form.cameraGroup" placeholder="可选" />
        </el-form-item>
        <el-form-item label="地点" prop="location">
          <el-input v-model="form.location" placeholder="可选" />
        </el-form-item>
        <el-form-item label="IP" prop="ip">
          <el-input v-model="form.ip" placeholder="摄像机 IP" />
        </el-form-item>
        <el-form-item label="端口" prop="port">
          <el-input-number v-model="form.port" :min="1" :max="65535" style="width: 100%" />
        </el-form-item>
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" autocomplete="off" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="RTSP Path" prop="rtspPath">
          <el-input v-model="form.rtspPath" placeholder="如 /Streaming/Channels/101" />
        </el-form-item>
        <el-form-item label="流标识" prop="streamKey">
          <el-input v-model="form.streamKey" placeholder="SRS 流名，唯一" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="form.isEnable" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dlgVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { Dialog } from '@/components/Dialog'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage, ElMessageBox, ElPagination, ElSwitch } from 'element-plus'
import {
  cameraManageDelete,
  cameraManageGetDetail,
  cameraManageGetGroupList,
  cameraManageGetPage,
  cameraManageSave,
  type CameraManageListItem,
  type CameraManageSavePayload
} from '@/api/cameraManage'

const loading = ref(false)
const saving = ref(false)
const rows = ref<CameraManageListItem[]>([])
const total = ref(0)
const groupOptions = ref<string[]>([])

const query = reactive({
  pageIndex: 1,
  pageSize: 20,
  keyword: '',
  groupName: ''
})

const dlgVisible = ref(false)
const dlgTitle = ref('新增摄像头')
const formRef = ref<FormInstance>()

const form = reactive<CameraManageSavePayload>({
  id: 0,
  cameraName: '',
  cameraModel: '',
  ip: '',
  port: 554,
  username: '',
  password: '',
  rtspPath: '',
  location: '',
  cameraGroup: '',
  isEnable: true,
  streamKey: ''
})

const rules: FormRules = {
  streamKey: [{ required: true, message: '请输入流标识', trigger: 'blur' }],
  ip: [{ required: true, message: '请输入 IP', trigger: 'blur' }],
  port: [{ required: true, message: '端口', trigger: 'change' }]
}

async function loadGroups() {
  try {
    const r: any = await cameraManageGetGroupList()
    const list = r?.data
    groupOptions.value = Array.isArray(list) ? list : []
  } catch {
    groupOptions.value = []
  }
}

async function load() {
  loading.value = true
  try {
    const r: any = await cameraManageGetPage({
      pageIndex: query.pageIndex,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      groupName: query.groupName || undefined
    })
    const page = r?.data
    rows.value = page?.data ?? []
    total.value = page?.total ?? 0
    if (!rows.value.length && total.value > 0 && query.pageIndex > 1) {
      query.pageIndex = 1
      await load()
    }
  } finally {
    loading.value = false
  }
}

function resetQuery() {
  query.keyword = ''
  query.groupName = ''
  query.pageIndex = 1
  load()
}

function openCreate() {
  dlgTitle.value = '新增摄像头'
  resetForm()
  dlgVisible.value = true
}

async function openEdit(row: CameraManageListItem) {
  dlgTitle.value = '编辑摄像头'
  try {
    const r: any = await cameraManageGetDetail(row.id)
    const detail = r?.data
    Object.assign(form, {
      id: detail.id ?? row.id,
      cameraName: detail.cameraName ?? '',
      cameraModel: detail.cameraModel ?? '',
      ip: detail.ip ?? '',
      port: detail.port ?? 554,
      username: detail.username ?? '',
      password: detail.password ?? '',
      rtspPath: detail.rtspPath ?? '',
      location: detail.location ?? '',
      cameraGroup: detail.cameraGroup ?? '',
      isEnable: detail.isEnable ?? true,
      streamKey: detail.streamKey ?? row.streamKey ?? ''
    })
    dlgVisible.value = true
  } catch (e: any) {
    ElMessage.error(e?.message || '加载详情失败')
  }
}

function resetForm() {
  Object.assign(form, {
    id: 0,
    cameraName: '',
    cameraModel: '',
    ip: '',
    port: 554,
    username: '',
    password: '',
    rtspPath: '',
    location: '',
    cameraGroup: '',
    isEnable: true,
    streamKey: ''
  })
  formRef.value?.clearValidate()
}

async function submit() {
  await formRef.value?.validate().catch(() => Promise.reject())
  saving.value = true
  try {
    const payload = { ...form }
    await cameraManageSave(payload)
    ElMessage.success('保存成功')
    dlgVisible.value = false
    await loadGroups()
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

function remove(row: CameraManageListItem) {
  ElMessageBox.confirm(`确定删除「${row.cameraName || row.id}」？`, '提示', {
    type: 'warning'
  })
    .then(async () => {
      await cameraManageDelete(row.id)
      ElMessage.success('已删除')
      await load()
      await loadGroups()
    })
    .catch(() => {})
}

onMounted(() => {
  loadGroups()
  load()
})
</script>

<style scoped>
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 8px;
}
.page-title {
  margin: 0;
  font-size: 18px;
}
.pager {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
</style>
