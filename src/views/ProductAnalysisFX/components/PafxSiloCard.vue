<template>
  <div class="pafx-silo" :class="'pafx-silo--' + typeClass">
    <div class="pafx-silo__name">{{ silo.name }}</div>
    <div class="pafx-silo__tank" :title="silo.fillPercent + '%'">
      <SiloTankVisual :fill-percent="silo.fillPercent" :variant="typeClass" />
      <span class="pafx-silo__percent">{{ silo.fillPercent }}%</span>
    </div>
    <div class="pafx-silo__stats">
      <div class="pafx-silo__stat">
        <span class="pafx-silo__stat-label">度(米)</span>
        <span class="pafx-silo__stat-value">{{ silo.level }}</span>
      </div>
      <div class="pafx-silo__stat pafx-silo__stat--qty">
        <span class="pafx-silo__stat-label">数(吨)</span>
        <span class="pafx-silo__stat-value">{{ silo.quantity }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import SiloTankVisual from './SiloTankVisual.vue'

const props = defineProps({
  silo: {
    type: Object,
    required: true
  }
})

const getSiloTypeClass = (name) => {
  const n = name || ''
  if (n.includes('精煤')) return 'product'
  if (n.includes('原煤')) return 'raw'
  if (n.includes('矸')) return 'gangue'
  return 'default'
}

const typeClass = computed(() => getSiloTypeClass(props.silo?.name))
</script>

<style lang="less" scoped>
.pafx-silo {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: calc(14 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(10 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.12);
  background: linear-gradient(180deg, #fafcff 0%, #fff 100%);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;

  &:hover {
    transform: translateY(calc(-2 * 100vh / var(--design-h)));
    border-color: rgba(24, 144, 255, 0.28);
    box-shadow: 0 calc(6 * 100vh / var(--design-h)) calc(18 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.12);
  }

  &__name {
    margin-bottom: calc(10 * 100vh / var(--design-h));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    font-weight: 600;
    color: var(--app-section-title-color);
    text-align: center;
    line-height: 1.4;
  }

  &__tank {
    position: relative;
    width: max(120px, calc(132 * 100vw / var(--design-w)));
    height: max(132px, calc(148 * 100vh / var(--design-h)));
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__percent {
    position: absolute;
    left: 58%;
    top: 48%;
    transform: translate(-50%, -50%);
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: #0056b3;
    text-shadow: 0 0 calc(4 * 100vw / var(--design-w)) #fff, 0 0 calc(3 * 100vw / var(--design-w)) #fff;
    pointer-events: none;
  }

  &__stats {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: calc(6 * 100vh / var(--design-h));
  }

  &__stat {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: calc(6 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
    background: rgba(24, 144, 255, 0.04);
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  }

  &__stat-label {
    color: #909399;
  }

  &__stat-value {
    font-weight: 600;
    color: #303133;
  }

  &__stat--qty .pafx-silo__stat-value {
    color: #1890ff;
  }

  &--product .pafx-silo__percent {
    color: #389e0d;
  }

  &--gangue .pafx-silo__percent {
    color: #595959;
  }
}
</style>
