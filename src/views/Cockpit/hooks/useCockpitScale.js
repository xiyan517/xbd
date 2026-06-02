import { computed, onMounted, onUnmounted, ref } from 'vue'

const DESIGN_W = 1920
const DESIGN_H = 1080

/** 固定 16:9 画布，等比缩放并居中铺满视口（无黑边） */
export function useCockpitScale() {
  const scale = ref(1)

  const update = () => {
    scale.value = Math.min(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H)
  }

  onMounted(() => {
    update()
    window.addEventListener('resize', update)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', update)
  })

  const stageStyle = computed(() => ({
    width: `${DESIGN_W}px`,
    height: `${DESIGN_H}px`,
    transform: `scale(${scale.value})`,
    transformOrigin: 'center center',
    flexShrink: 0
  }))

  return { scale, stageStyle, DESIGN_W, DESIGN_H }
}
