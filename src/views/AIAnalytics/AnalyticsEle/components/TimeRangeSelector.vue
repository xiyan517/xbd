<template>
  <div class="time-range-selector">
    <div class="time-slider">
      <div
        v-for="(hour, index) in 24"
        :key="index"
        class="hour-slot"
        :class="{ selected: isSelected(index) }"
        @mousedown="startSelecting(index)"
        @mouseenter="onHover(index)"
        @mouseup="endSelecting"
      >
        <span class="hour-label">{{ formatHour(index) }}</span>
      </div>
      <div class="selection-overlay" :style="selectionOverlayStyle"></div>
    </div>
    <!-- <div class="time-info">
      <p>选择的时间段:</p>
      <p>{{ timeSegmentValues }}</p>
    </div> -->
  </div>
</template>

<script>
export default {
  data() {
    return {
      isSelecting: false,
      startHour: null,
      endHour: null,
      selectedRanges: [],
      selectedHours: new Set(),
    };
  },
  computed: {
    selectionOverlayStyle() {
      if (this.startHour === null || this.endHour === null) return { display: 'none' };
      const start = Math.min(this.startHour, this.endHour);
      const end = Math.max(this.startHour, this.endHour);
      const width = ((end - start + 1) / 24) * 100 + '%';
      const left = (start / 24) * 100 + '%';
      return {
        display: 'block',
        backgroundColor: 'rgba(0, 128, 255, 0.5)',
        position: 'absolute',
        top: 0,
        left: left,
        width: width,
        height: '100%',
        border: '2px solid #007bff',
        borderRadius: '4px',
        transition: 'all 0.3s ease',
        pointerEvents: 'none',
      };
    },
    timeSegmentValues() {
      const values = Array.from({ length: 24 }, (_, index) => (this.isSelected(index) ? '1' : '0'));
      return values.join(',');
    },
  },
  methods: {
    formatHour(index) {
      return `${String(index).padStart(2, '0')}:00`;
    },
    startSelecting(index) {
      this.isSelecting = true;
      this.startHour = index;
      this.endHour = index;
      this.selectedHours.clear();
      this.selectedHours.add(index);
    },
    onHover(index) {
      if (this.isSelecting) {
        this.endHour = index;
        this.selectedHours.add(index);
      }
    },
    endSelecting() {
      if (this.startHour !== null && this.endHour !== null) {
        const start = Math.min(this.startHour, this.endHour);
        const end = Math.max(this.startHour, this.endHour);
        this.selectedRanges.push({ start, end });
        this.startHour = null;
        this.endHour = null;
        this.$emit('update:timeSegmentValues', this.timeSegmentValues);
      }
      this.isSelecting = false;
    },
    isSelected(index) {
      return this.selectedRanges.some((range) => index >= range.start && index <= range.end);
    },
  },
};
</script>

<style scoped>
.time-range-selector {
  position: relative;
  max-width: 900px;
  margin: auto;
  font-family: Arial, sans-serif;
}

.time-slider {
  position: relative;
  height: 40px;
  display: flex;
  flex-direction: row;
  background: linear-gradient(to right, #e0e0e0, #f5f5f5);
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #ccc;
}

.hour-slot {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  border-right: 1px solid #ccc;
  cursor: pointer;
  background-color: #fff;
  box-shadow: inset 0 0 5px rgba(0, 0, 0, 0.1);
  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease;
}

.hour-slot.selected {
  background-color: #007bff;
  color: #fff;
  box-shadow: inset 0 0 5px rgba(0, 0, 0, 0.2);
}

.hour-label {
  font-size: 14px;
  font-weight: bold;
}

.selection-overlay {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background-color: rgba(0, 128, 255, 0.3);
  border: 2px solid #007bff;
  border-radius: 4px;
  pointer-events: none;
}

.time-info {
  margin-top: 20px;
  font-size: 16px;
}

.time-info p {
  font-weight: bold;
  margin: 5px 0;
}
</style>
