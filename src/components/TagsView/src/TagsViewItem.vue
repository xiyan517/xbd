<script setup lang="ts">
import type { RouteLocationNormalizedLoaded } from 'vue-router'

defineProps<{
  item: RouteLocationNormalizedLoaded
  active: boolean
  affix: boolean
  title: string
  prefixCls: string
}>()

const emit = defineEmits<{
  close: [item: RouteLocationNormalizedLoaded]
  contextmenu: [event: MouseEvent, item: RouteLocationNormalizedLoaded]
}>()
</script>

<template>
  <div
    :class="[
      `${prefixCls}__item`,
      affix ? `${prefixCls}__item--affix` : '',
      { 'is-active': active }
    ]"
    @contextmenu="emit('contextmenu', $event, item)"
  >
    <router-link :to="{ ...item }" custom v-slot="{ navigate }">
      <div
        @click="navigate"
        class="h-full flex items-center justify-center min-w-0 px-6px"
        :class="affix ? 'pr-6px' : 'pr-18px'"
      >
        <span class="block w-full truncate text-center">{{ title }}</span>
        <Icon
          v-if="!affix"
          :class="`${prefixCls}__item--close`"
          icon="ant-design:close-outlined"
          @click.prevent.stop="emit('close', item)"
        />
      </div>
    </router-link>
  </div>
</template>
