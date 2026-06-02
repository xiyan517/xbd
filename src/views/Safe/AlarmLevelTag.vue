<template>
  <el-tag v-if="level" size="small" :type="tagType" effect="light">{{ label }}</el-tag>
  <span v-else>—</span>
</template>

<script setup>
import { computed } from 'vue'
import { ALARM_LEVEL, alarmLevelTagType } from './_shared'

const props = defineProps({
  level: { type: [Number, String], default: 0 }
})

const lv = computed(() => Number(props.level) || 0)
const label = computed(() => ALARM_LEVEL[lv.value] || '未知')
const tagType = computed(() => alarmLevelTagType(lv.value))
</script>
