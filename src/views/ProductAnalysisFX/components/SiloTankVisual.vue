<template>
  <svg
    class="pafx-silo-visual"
    :viewBox="`0 0 ${VB_W} ${VB_H}`"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <!-- left tower (behind silo) -->
    <rect
      :x="towerX"
      :y="topY - 12"
      width="14"
      :height="siloHeight + 14"
      fill="#1a73e8"
      rx="1"
    />
    <g stroke="#fff" stroke-width="0.6" fill="none">
      <line
        v-for="i in 5"
        :key="'stair-' + i"
        :x1="towerX"
        :y1="topY + 8 + (i - 1) * 16"
        :x2="towerX + 14"
        :y2="topY + 16 + (i - 1) * 16"
      />
    </g>

    <!-- rear frame -->
    <g stroke="#1a73e8" stroke-width="1.2" fill="none" stroke-linecap="round">
      <line :x1="cx - siloRadius" :y1="topY" :x2="cx - siloRadius" :y2="bottomY" />
      <line :x1="cx + siloRadius" :y1="topY" :x2="cx + siloRadius" :y2="bottomY" />
    </g>

    <!-- coal fill -->
    <path v-if="coalPath" :d="coalPath" :fill="coalFill" />

    <!-- glass cylinder body -->
    <path :d="bodyPath" fill="rgba(26, 115, 232, 0.1)" stroke="#1a73e8" stroke-width="1.2" />

    <!-- internal horizontal lines -->
    <g stroke="#1a73e8" stroke-width="0.8" fill="none" opacity="0.35">
      <line
        v-for="i in 3"
        :key="'hline-' + i"
        :x1="cx - siloRadius"
        :y1="topY + (siloHeight / 4) * i"
        :x2="cx + siloRadius"
        :y2="topY + (siloHeight / 4) * i"
      />
    </g>

    <!-- bottom discharge cone outline -->
    <path
      :d="`M ${cx - siloRadius} ${bottomY} L ${cx} ${coneTipY} L ${cx + siloRadius} ${bottomY}`"
      fill="none"
      stroke="#1a73e8"
      stroke-width="1.2"
      stroke-linejoin="round"
    />

    <!-- top cap -->
    <ellipse :cx="cx" :cy="topY" :rx="siloRadius" :ry="ellRy" fill="none" stroke="#1a73e8" stroke-width="1.2" />
    <g stroke="#1a73e8" stroke-width="1" fill="none" stroke-linecap="round">
      <line :x1="cx" :y1="topY - 14" :x2="cx - siloRadius" :y2="topY" />
      <line :x1="cx" :y1="topY - 14" :x2="cx + siloRadius" :y2="topY" />
      <line :x1="cx" :y1="topY - 14" :x2="cx" :y2="topY" />
    </g>
    <ellipse :cx="cx" :cy="topY - 14" rx="5" :ry="ellRy * 0.45" fill="none" stroke="#1a73e8" stroke-width="1" />
    <line :x1="cx - 5" :y1="topY - 14" :x2="cx - 5" :y2="topY - 10" stroke="#1a73e8" stroke-width="1" />
    <line :x1="cx + 5" :y1="topY - 14" :x2="cx + 5" :y2="topY - 10" stroke="#1a73e8" stroke-width="1" />

    <!-- railings -->
    <g stroke="#fff" stroke-width="1" fill="none">
      <ellipse :cx="cx" :cy="topY - 4" :rx="siloRadius + 4" :ry="ellRy + 2" />
      <ellipse :cx="cx" :cy="bottomY + 4" :rx="siloRadius + 4" :ry="ellRy + 2" />
      <line
        v-for="(pillar, pi) in railingPillars"
        :key="'pillar-' + pi"
        :x1="pillar.x1"
        :y1="pillar.y1"
        :x2="pillar.x2"
        :y2="pillar.y2"
      />
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  fillPercent: { type: [Number, String], default: 0 },
  variant: { type: String, default: 'default' }
})

const VB_W = 200
const VB_H = 200
const cx = 118
const siloRadius = 40
const siloHeight = 88
const coneHeight = 28
const topY = 26
const bottomY = topY + siloHeight
const coneTipY = bottomY + coneHeight
const ellRy = 6
const towerX = cx - siloRadius - 22

const bodyPath = computed(() => {
  const r = siloRadius
  const ry = ellRy
  return [
    `M ${cx - r} ${topY}`,
    `L ${cx - r} ${bottomY}`,
    `A ${r} ${ry} 0 1 0 ${cx + r} ${bottomY}`,
    `A ${r} ${ry} 0 1 0 ${cx - r} ${bottomY}`,
    `L ${cx + r} ${topY}`,
    `A ${r} ${ry} 0 1 0 ${cx - r} ${topY}`,
    'Z'
  ].join(' ')
})

const coalFill = computed(() => {
  const map = {
    product: '#2d4a22',
    raw: '#2c2c2c',
    gangue: '#4a4a48',
    default: '#2c2c2c'
  }
  return map[props.variant] || map.default
})

const coalPath = computed(() => {
  const p = Math.min(100, Math.max(0, Number(props.fillPercent) || 0)) / 100
  if (p <= 0) return ''

  let coalLevelY = 0
  let isOnCone = false

  if (p <= 0.25) {
    isOnCone = true
    const coneRatio = p / 0.25
    const currentConeH = coneHeight * Math.cbrt(coneRatio)
    coalLevelY = bottomY + (coneHeight - currentConeH)
  } else {
    const cylRatio = (p - 0.25) / 0.75
    const currentCylH = siloHeight * cylRatio
    coalLevelY = topY + (siloHeight - currentCylH)
  }

  if (isOnCone) {
    const widthAtLevel = (siloRadius / coneHeight) * (coneTipY - coalLevelY)
    return `M ${cx - widthAtLevel} ${coalLevelY} L ${cx + widthAtLevel} ${coalLevelY} L ${cx} ${coneTipY} Z`
  }

  let d = `M ${cx - siloRadius} ${bottomY} L ${cx} ${coneTipY} L ${cx + siloRadius} ${bottomY} L ${cx + siloRadius} ${coalLevelY}`
  if (p > 0.9) {
    const pileHeight = (p - 0.9) * 50
    d += ` L ${cx} ${coalLevelY - pileHeight} L ${cx - siloRadius} ${coalLevelY}`
  } else {
    d += ` L ${cx - siloRadius} ${coalLevelY}`
  }
  return d + ' Z'
})

const railingPillars = computed(() => {
  const pillars = []
  const count = 8
  for (let i = 0; i < count; i++) {
    const angle = ((Math.PI * 2) / count) * i
    if (angle > 0.2 && angle < Math.PI - 0.2) {
      const lx = cx + Math.cos(angle) * (siloRadius + 4)
      const ly1 = topY - 4 + Math.sin(angle) * (ellRy + 2)
      const ly2 = bottomY + 4 + Math.sin(angle) * (ellRy + 2)
      pillars.push({ x1: lx, y1: ly1, x2: lx, y2: ly2 })
    }
  }
  return pillars
})
</script>

<style scoped>
.pafx-silo-visual {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
