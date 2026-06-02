<template>
  <section class="cockpit-panel" :class="[{ 'cockpit-panel--fill': fill }, $attrs.class]">
    <header v-if="title" class="cockpit-panel__head">
      <span class="cockpit-panel__title">{{ title }}</span>
      <slot name="extra"></slot>
    </header>
    <div class="cockpit-panel__body">
      <slot></slot>
    </div>
  </section>
</template>

<script setup>
defineOptions({ inheritAttrs: false })

defineProps({
  title: { type: String, default: '' },
  fill: { type: Boolean, default: false }
})
</script>
