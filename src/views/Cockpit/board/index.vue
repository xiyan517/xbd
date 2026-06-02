<template>
  <component :is="boardComponent" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AlarmBoard from './AlarmBoard.vue'
import YieldBoard from './YieldBoard.vue'
import FineCoalBoard from './FineCoalBoard.vue'
import EquipmentBoard from './EquipmentBoard.vue'
import EnergyBoard from './EnergyBoard.vue'

const route = useRoute()

const MAP = {
  alarm: AlarmBoard,
  yield: YieldBoard,
  'fine-coal': FineCoalBoard,
  equipment: EquipmentBoard,
  energy: EnergyBoard
}

const boardComponent = computed(() => MAP[route.params.code] || AlarmBoard)
</script>
