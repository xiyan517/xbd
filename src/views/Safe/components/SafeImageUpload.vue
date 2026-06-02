<template>
  <div class="safe-image-upload">
    <div
      v-if="displayUrls.length || (!readonly && urls.length < limit)"
      class="safe-image-upload__list"
    >
      <div v-for="(url, idx) in displayUrls" :key="`${idx}-${url}`" class="safe-image-upload__item">
        <el-image
          :src="url"
          :preview-src-list="displayUrls"
          :initial-index="idx"
          fit="cover"
          class="safe-image-upload__thumb"
        />
        <button
          v-if="!readonly"
          type="button"
          class="safe-image-upload__remove"
          aria-label="删除"
          @click="removeAt(idx)"
        >
          ×
        </button>
      </div>
      <el-upload
        v-if="!readonly && urls.length < limit"
        :key="uploadKey"
        class="safe-image-upload__uploader"
        :action="uploadAction"
        name="file"
        :headers="uploadHeaders"
        list-type="picture-card"
        :show-file-list="false"
        :on-success="onSuccess"
        :on-error="onError"
        accept="image/*"
      >
        <el-icon><Plus /></el-icon>
      </el-upload>
    </div>
    <span v-else-if="readonly" class="safe-image-upload__empty">—</span>
    <div v-if="tip && !readonly" class="safe-image-upload__tip">{{ tip }}</div>
  </div>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'
import { ElMessage,ElImage } from 'element-plus'
import { useUserStore } from '@/store/modules/user'
import { resolveImageUrl } from '../_shared'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  readonly: { type: Boolean, default: false },
  tip: { type: String, default: '支持 jpg/png，可多图上传' },
  limit: { type: Number, default: 9 }
})

const emit = defineEmits(['update:modelValue'])

const baseUrl = import.meta.env.VITE_API_BASE_PATH
const uploadAction = `${baseUrl}/api/Upload/Upload`
const uploadKey = ref(0)
const urls = ref([])

const userStore = useUserStore()
const uploadHeaders = computed(() => {
  const token = userStore.getToken
  const key = userStore.getTokenKey || 'Authorization'
  if (!token) return {}
  return { [key]: `Bearer ${token}` }
})

const displayUrls = computed(() => urls.value.map((u) => resolveImageUrl(u)).filter(Boolean))

function normalizeUrls(val) {
  if (!val) return []
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === 'string') return item.trim()
        if (item && typeof item === 'object') return item.url || item.fileUrl || item.FileUrl || ''
        return ''
      })
      .filter(Boolean)
  }
  if (typeof val === 'string') {
    const s = val.trim()
    if (!s) return []
    if (s.startsWith('[')) {
      try {
        const arr = JSON.parse(s)
        return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string' && x.trim()) : []
      } catch {
        return [s]
      }
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean)
  }
  return []
}

watch(
  () => props.modelValue,
  (val) => {
    urls.value = normalizeUrls(val)
  },
  { immediate: true, deep: true }
)

function parseUploadResponse(response) {
  if (!response) return undefined
  let r = response
  if (typeof r === 'string') {
    try {
      r = JSON.parse(r)
    } catch {
      return undefined
    }
  }
  const data = r.data ?? r.Data ?? r
  const url =
    data?.fileUrl ??
    data?.FileUrl ??
    r.fileUrl ??
    r.FileUrl ??
    (r.code === 200 ? data?.fileUrl ?? data?.FileUrl : undefined)
  return typeof url === 'string' && url.trim() ? url.trim() : undefined
}

function emitUrls() {
  emit('update:modelValue', [...urls.value])
}

function onSuccess(response) {
  const url = parseUploadResponse(response)
  if (url) {
    if (!urls.value.includes(url)) {
      urls.value.push(url)
      emitUrls()
    }
    return
  }
  ElMessage.error(response?.msg || response?.message || '上传失败，未获取到图片地址')
}

function onError() {
  ElMessage.error('上传失败，请检查网络或登录是否过期')
}

function removeAt(index) {
  urls.value.splice(index, 1)
  emitUrls()
}

function reset() {
  urls.value = []
  uploadKey.value += 1
  emitUrls()
}

defineExpose({ reset })
</script>

<style scoped lang="less">
.safe-image-upload__list {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: calc(8 * 100vw / var(--design-w));
}

.safe-image-upload__item {
  position: relative;
  flex-shrink: 0;
  width: calc(88 * 100vw / var(--design-w));
  height: calc(88 * 100vw / var(--design-w));
  max-width: 88px;
  max-height: 88px;
}

.safe-image-upload__thumb {
  width: 100%;
  height: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid var(--el-border-color-lighter);
}

.safe-image-upload__remove {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  padding: 0;
}

.safe-image-upload__uploader {
  flex-shrink: 0;
}

.safe-image-upload__uploader :deep(.el-upload--picture-card) {
  width: calc(88 * 100vw / var(--design-w));
  height: calc(88 * 100vw / var(--design-w));
  max-width: 88px;
  max-height: 88px;
  margin: 0;
}

.safe-image-upload__tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 6px;
}

.safe-image-upload__empty {
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}
</style>
