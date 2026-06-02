<template>
  <div class="pjfx-page">
    <el-card shadow="never" class="page-card">
      <div class="process-effect-eval">
        <div class="pjfx__head">
          <h2 class="pjfx-title">工艺效果评价</h2>
          <div class="pjfx__head-actions">
            <el-button plain type="success" class="pjfx__ref-btn" @click="downloadReferenceDoc">参考标准</el-button>
            <el-button
              v-show="activeTab === 'analysis'"
              type="primary"
              plain
              @click="onCreateTask"
            >
              新增评价任务
            </el-button>
          </div>
        </div>
        <p class="pjfx-desc">
          基于离线检测与在线监测数据的破碎、筛分工艺性能评价与优化分析
        </p>
        <div class="pjfx__nav">
          <div class="db-tabs db-tabs--sub">
            <button
              v-for="item in mainTabs"
              :key="item.name"
              type="button"
              class="db-tab"
              :class="{ 'db-tab--active': activeTab === item.name }"
              :title="item.label"
              @click="activeTab = item.name"
            >
              <span class="db-tab__label">
                <el-icon><component :is="item.icon" /></el-icon>
                {{ item.label }}
              </span>
            </button>
          </div>
        </div>

        <div class="pjfx__body">
          <section v-show="activeTab === 'analysis'" class="pjfx__panel">
            <ProcessEffectAnalysis ref="analysisRef" :tab-visible="activeTab === 'analysis'" />
          </section>
          <section v-show="activeTab === 'standard'" class="pjfx__panel">
            <StandardIndicator v-if="activeTab === 'standard'" />
          </section>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DataAnalysis, List } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import ProcessEffectAnalysis from './ProcessEffectAnalysis.vue'
import StandardIndicator from './StandardIndicator.vue'

const mainTabs = [
  { name: 'analysis', label: '工艺效果评价分析', icon: DataAnalysis },
  { name: 'standard', label: '标准指标与评价', icon: List },
]

const activeTab = ref('analysis')
const analysisRef = ref()

function onCreateTask() {
  analysisRef.value?.createTask?.()
}

const baseUrl = (import.meta.env.VITE_API_BASE_PATH || '').replace(/\/$/, '')
  || (import.meta.env.DEV ? 'http://127.0.0.1:7290' : '')
const REF_DOC_PATH = `${baseUrl}${encodeURI('/model/mpa/煤用工艺性能评定方法.zip')}`
const REF_DOC_NAME = '煤用工艺性能评定方法.zip'

async function downloadReferenceDoc() {
  try {
    const res = await fetch(REF_DOC_PATH)
    if (!res.ok) {
      ElMessage.error('参考文档不存在，请确认文件已上传至服务器')
      return
    }
    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = REF_DOC_NAME
    link.click()
    URL.revokeObjectURL(blobUrl)
  } catch {
    ElMessage.error('参考文档下载失败')
  }
}
</script>

<style scoped lang="less">
@import '../ProductSBJK/sbjk-scroll.less';
@import '../ProductSBJK/sbjk-db-tabs.less';

.pjfx-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
}

.page-card {
  flex: 1;
  min-height: 0;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.process-effect-eval {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 0;
  gap: calc(10 * 100vh / var(--design-h));
}

.pjfx__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  flex-wrap: wrap;
  min-width: 0;
}

.pjfx-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
  line-height: 1.3;
}

.pjfx-desc {
  margin: 0;
  flex-shrink: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.pjfx__nav {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-start;
}

.pjfx__head-actions {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.pjfx__ref-btn {
  flex-shrink: 0;
}

.pjfx__body {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.pjfx__panel {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
}
</style>
