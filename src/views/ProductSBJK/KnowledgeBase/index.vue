<template>
  <div class="knowledge-base-page" v-loading="loading">

    <div class="kb-head">
      <SearchBox
        class="kb-head__search"
        :search-list="kbSearchList"
        :show-reset="true"
        :reset-search="true"
        @search="onKbSearch"
        @reset="onKbReset"
      />
      <div class="kb-head__actions">
        <el-button type="primary" class="kb-head__upload" @click="showUploadDialog">上传附件</el-button>
      </div>
    </div>

    <div class="sit-panel kb-table-panel">
      <div class="kb-table-panel__body">
        <TablePage
          ref="kbTableRef"
          class="kb-table-panel__page"
          :table-height="0"
          :table-params="kbTableParams"
          @button-handle="onKbTableAction"
        />
      </div>
    </div>

    <Dialog
      v-model="uploadVisible"
      title="上传专家文档"
      class="kb-upload-dialog"
      :width="uploadDialogWidth"
      align-center
      destroy-on-close
      append-to-body
      @closed="resetUpload"
    >
      <el-form
        class="kb-upload-dialog-form"
        :model="uploadForm"
        :label-width="uploadFormLabelWidth"
      >
        <el-form-item label="文档名称">
          <el-input v-model="uploadForm.docName" placeholder="不填则使用上传文件名" />
        </el-form-item>
        <el-form-item label="分类" required>
          <el-select
            v-model="uploadForm.category"
            class="kb-upload-dialog-form__control"
            :popper-class="uploadSelectPopperClass"
            placeholder="请选择分类"
          >
            <el-option v-for="opt in categoryOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="附件" required class="kb-upload-dialog-form__item--upload">
          <el-upload
            ref="uploadRef"
            class="kb-upload-dialog-form__upload"
            drag
            :action="uploadAction"
            name="file"
            :headers="uploadHeaders"
            :limit="1"
            :auto-upload="false"
            :on-change="onFileChange"
            :on-success="onUploadSuccess"
            :on-error="onUploadError"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt,.png,.jpg,.jpeg"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">拖拽文件到此处，或 <em>点击选择</em></div>
            <template #tip>
              <div class="el-upload__tip">单文件 ≤ 50MB；上传后自动登记到专家知识库</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="kb-upload-dialog__footer">
          <el-button @click="uploadVisible = false">取消</el-button>
          <el-button type="primary" :loading="uploading" @click="submitUpload">上传并保存</el-button>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/modules/user'
import { resolveImageUrl } from '@/views/Safe/_shared'
import {
  fetchDocuments,
  createDocument,
  removeDocument,
  categoryLabel,
} from '../healthDataService'

const uploadDialogWidth = 'calc(560 * 100vw / var(--design-w))'
const uploadDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'
const uploadDialogBodyMaxHeight = 'calc(600 * 100vh / var(--design-h))'
const uploadFormLabelWidth = 'calc(88 * 100vw / var(--design-w))'
const uploadSelectPopperClass = 'kb-upload-dialog-select-popper'

const loading = ref(false)
const uploading = ref(false)
const kbFilters = ref({ category: '', keyword: '' })
const docList = ref([])
const uploadVisible = ref(false)
const uploadRef = ref(null)
const kbTableRef = ref(null)
const pendingFile = ref(null)
const uploadForm = ref({ docName: '', category: 'manual' })

const categoryOptions = [
  { label: '操作手册', value: 'manual' },
  { label: '维修手册', value: 'repair' },
  { label: '典型故障分析报告', value: 'report' },
  { label: '技术改造方案', value: 'tech' },
]

const kbSearchList = {
  quck: [
    {
      label: '文档分类',
      key: 'category',
      type: 'select',
      default: '',
      isclarable: true,
      placeholder: '请选择文档分类',
      options: categoryOptions,
    },
    {
      label: '文档名称',
      key: 'keyword',
      type: 'input',
      default: '',
      isclarable: true,
      placeholder: '请输入文档名称关键词',
    },
  ],
}

const baseUrl = import.meta.env.VITE_API_BASE_PATH
const uploadAction = `${baseUrl}/api/Upload/Upload`
const userStore = useUserStore()
const uploadHeaders = computed(() => {
  const token = userStore.getToken
  const key = userStore.getTokenKey || 'Authorization'
  if (!token) return {}
  return { [key]: `Bearer ${token}` }
})

const displayDocs = computed(() => {
  let rows = docList.value
  const { category, keyword } = kbFilters.value
  if (category) rows = rows.filter((d) => d.category === category)
  const kw = (keyword || '').trim().toLowerCase()
  if (kw) rows = rows.filter((d) => (d.name || '').toLowerCase().includes(kw))
  return rows
})

function onKbSearch(data) {
  kbFilters.value = {
    category: data?.category ?? '',
    keyword: data?.keyword ?? '',
  }
  reloadKbTable()
}

function onKbReset() {
  kbFilters.value = { category: '', keyword: '' }
}

function escapeAttr(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}

function formatDocNameCell(row) {
  const full = row.name || '—'
  if (full === '—') return full
  return `<span class="cell-abbrev" title="${escapeAttr(full)}">${full}</span>`
}

const kbTableParams = computed(() => ({
  rowNumber: true,
  rows: displayDocs.value,
  toolbar: [
    {
      methods: 'download',
      name: '下载',
      type: 'primary',
      visible: (row) => !!row.filePath,
    },
    {
      methods: 'delete',
      name: '删除',
      type: 'danger',
      iconame: 'svg-icon:jurs-delete',
    },
  ],
  columns: [
    { name: '文档名称', key: 'name', align: 'left', formatter: (row) => formatDocNameCell(row) },
    {
      name: '分类',
      key: 'category',
      width: '150',
      formatter: (row) => categoryLabel(row.category),
    },
    {
      name: '大小',
      key: 'fileSize',
      width: '100',
      align: 'right',
      formatter: (row) => formatSize(row.fileSize),
    },
    { name: '上传时间', key: 'uploadTime', width: '160' },
  ],
}))

function formatSize(bytes) {
  const n = Number(bytes)
  if (!n || n <= 0) return '—'
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

function reloadKbTable() {
  nextTick(() => kbTableRef.value?.reloadTable())
}

function onKbTableAction(row, methods) {
  if (methods === 'download') openFile(row.filePath)
  if (methods === 'delete') onDelete(row, true)
}

function openFile(filePath) {
  const url = resolveImageUrl(filePath)
  if (!url) {
    ElMessage.warning('无附件路径')
    return
  }
  window.open(url, '_blank')
}

async function loadDocs() {
  loading.value = true
  try {
    docList.value = await fetchDocuments()
    reloadKbTable()
  } catch (e) {
    ElMessage.error(e?.message || '文档加载失败')
    docList.value = []
    reloadKbTable()
  } finally {
    loading.value = false
  }
}

function showUploadDialog() {
  uploadForm.value = { docName: '', category: 'manual' }
  pendingFile.value = null
  uploadVisible.value = true
}

function resetUpload() {
  uploadRef.value?.clearFiles()
  pendingFile.value = null
  uploading.value = false
}

function onFileChange(file) {
  pendingFile.value = file
  if (!uploadForm.value.docName?.trim() && file?.name) {
    uploadForm.value.docName = file.name.replace(/\.[^.]+$/, '')
  }
}

function parseUploadResponse(response) {
  const r = response?.response ?? response
  const data = r?.data ?? r
  const fileUrl = data?.fileUrl ?? data?.FileUrl ?? r?.fileUrl
  const fileName = data?.fileName ?? data?.FileName
  const size = data?.size != null ? Math.round(Number(data.size) * 1024) : null
  return { fileUrl, fileName, size }
}

async function onUploadSuccess(response, file) {
  const { fileUrl, fileName, size } = parseUploadResponse({ response })
  if (!fileUrl) {
    ElMessage.error('上传成功但未返回文件路径')
    uploading.value = false
    return
  }
  try {
    await createDocument({
      docName: uploadForm.value.docName?.trim() || fileName || '未命名文档',
      category: uploadForm.value.category,
      filePath: fileUrl,
      fileSize: size ?? file?.size ?? null,
    })
    ElMessage.success('已上传并登记')
    uploadVisible.value = false
    loadDocs()
  } catch (e) {
    ElMessage.error(e?.message || '登记失败')
  } finally {
    uploading.value = false
  }
}

function onUploadError() {
  uploading.value = false
  ElMessage.error('文件上传失败')
}

function submitUpload() {
  if (!pendingFile.value) {
    ElMessage.warning('请先选择文件')
    return
  }
  uploading.value = true
  uploadRef.value?.submit()
}

async function onDelete(row, skipConfirm = false) {
  try {
    if (!skipConfirm) {
      await ElMessageBox.confirm(`确定删除「${row.name}」？`, '提示', { type: 'warning' })
    }
    await removeDocument(row.id)
    ElMessage.success('已删除')
    loadDocs()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e?.message || '删除失败')
  }
}

watch(displayDocs, () => {
  reloadKbTable()
})

onMounted(() => {
  loadDocs()
})
</script>

<style scoped lang="less">
@import '../sbjk-scroll.less';

.knowledge-base-page {
  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 0;
  box-sizing: border-box;
}

.page-tip {
  flex-shrink: 0;
  margin: 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8f4ff;
  background: linear-gradient(90deg, #f8fbff 0%, #fff 100%);

  :deep(.el-alert__title) {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    line-height: 1.5;
  }
}

.kb-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  flex-shrink: 0;
  gap: var(--app-filter-bar-item-gap, calc(12 * 100vw / var(--design-w)));
  min-width: 0;
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));
}

.kb-head__search {
  flex: 1;
  min-width: calc(320 * 100vw / var(--design-w));

  :deep(.v-searchbox) {
    width: 100%;
    flex-wrap: nowrap;
  }

  :deep(.v-searchbox__fields) {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  :deep(.v-searchbox__actions) {
    flex-shrink: 0;
  }
}

.kb-head__actions {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--app-control-btn-gap);
}

.kb-head__upload {
  --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  height: auto !important;
  padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
  font-size: var(--app-control-btn-font-size);
  line-height: 1.4;
}

.sit-panel {
  box-sizing: border-box;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
}

.kb-table-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}

.kb-table-panel__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));

  .kb-table-panel__page,
  :deep(.v-tablepage) {
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100% !important;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #f0f7ff;
  }

  :deep(.v-tablepage__table .el-table__header-wrapper .el-table__cell) {
    color: #606266 !important;
    font-weight: 600;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }

  :deep(.v-tablepage__table .el-table__body .el-table__cell) {
    color: #303133;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }

  :deep(.cell-abbrev) {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
  }
}
</style>

<style lang="less">
.kb-upload-dialog.el-dialog {
  --kb-upload-dialog-max-height: v-bind(uploadDialogMaxHeight);
  --kb-upload-dialog-body-max-height: v-bind(uploadDialogBodyMaxHeight);

  display: flex;
  flex-direction: column;
  max-height: min(var(--kb-upload-dialog-max-height), 90vh);
  margin: auto !important;
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;

  .el-dialog__header {
    flex-shrink: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }

  .el-dialog__title {
    font-size: calc(16 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1.4;
    color: #000;
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow-x: hidden;
    overflow-y: auto;
    max-height: min(var(--kb-upload-dialog-body-max-height), calc(90vh - 120px));
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .kb-upload-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --kb-upload-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --kb-upload-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--kb-upload-dialog-btn-h));
      min-height: max(26px, var(--kb-upload-dialog-btn-h)) !important;
      height: max(26px, var(--kb-upload-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--kb-upload-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

.kb-upload-dialog-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__item {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }
}
</style>

<style scoped lang="less">
.kb-upload-dialog-form {
  --kb-upload-form-control-width: calc(320 * 100vw / var(--design-w));
  --kb-upload-form-font-size: calc(13 * 100vw / var(--design-w));
  --kb-upload-form-control-height: calc(32 * 100vh / var(--design-h));
  --kb-upload-form-control-min-h: 28px;
  --kb-upload-form-input-px: calc(10 * 100vw / var(--design-w));
  --kb-upload-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--kb-upload-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--kb-upload-form-control-width);
    max-width: 100%;
  }

  :deep(.kb-upload-dialog-form__control),
  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--kb-upload-form-control-min-h), var(--kb-upload-form-control-height));
    padding: var(--kb-upload-form-input-py) var(--kb-upload-form-input-px);
    font-size: var(--kb-upload-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--kb-upload-form-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.kb-upload-dialog-form__item--upload.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  :deep(.kb-upload-dialog-form__upload) {
    width: 100%;

    .el-upload {
      width: 100%;
    }

    .el-upload-dragger {
      width: 100%;
      padding: calc(16 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
      border-radius: var(--app-filter-bar-radius);
      border-color: var(--el-border-color);
      background: #fafbfc;
      box-sizing: border-box;
    }

    .el-upload-dragger:hover {
      border-color: var(--el-color-primary);
    }

    .el-icon--upload {
      font-size: calc(40 * 100vw / var(--design-w));
      color: var(--el-color-primary);
      margin-bottom: calc(8 * 100vh / var(--design-h));
    }

    .el-upload__text {
      font-size: var(--kb-upload-form-font-size);
      line-height: 1.5;
      color: #606266;

      em {
        color: var(--el-color-primary);
        font-style: normal;
      }
    }

    .el-upload__tip {
      margin-top: calc(8 * 100vh / var(--design-h));
      font-size: max(11px, calc(12 * 100vw / var(--design-w)));
      line-height: 1.5;
      color: #909399;
    }
  }
}
</style>
