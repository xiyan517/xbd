<script setup lang="ts">
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useAppStore } from '@/store/modules/app'
// import { Footer } from '@/components/Footer'
import { computed } from 'vue'

const appStore = useAppStore()

// const footer = computed(() => appStore.getFooter)

const tagsViewStore = useTagsViewStore()

const getCaches = computed((): string[] => {
  return tagsViewStore.getCachedViews
})
</script>

<template>
  <section
    class="flex-1 app-view-content"
    style="width: calc(100% - 6px); padding-left: 3px; padding-right: 3px;"
  >
    <router-view>
      <template #default="{ Component, route }">
        <keep-alive :include="getCaches">
          <component :is="Component" :key="route.fullPath" />
        </keep-alive>
      </template>
    </router-view>
  </section>
  <!-- <Footer v-if="footer" /> -->
</template>

<style scoped>
.app-view-content {
  background: var(--app-view-bg-color);
}
</style>
