<!-- 后端菜单 Level=2 且非末级时使用 component ##，须嵌套 router-view 才能渲染子页面 -->
<script lang="ts" setup>
defineOptions({
  name: 'ParentLayout'
})
</script>

<template>
  <router-view />
</template>
