<template>
  <div class="top-section">
    <div class="inputs">
      <div class="input-group">
        <label for="date">日期:</label>
        <input id="date" v-model="date" type="date" />
      </div>
      <div class="input-group" style="max-width: 900px">
        <label for="timeRange">选择启车时间:</label>
        <TimeRangeSelector id="timeRange" @update:time-segment-values="handleTimeSegmentValues" />
      </div>
      <div class="actions">
        <button @click="getPrediction" class="query-button">预测</button>
      </div>
    </div>

    <div ref="predictionChart" class="chart" id="main"></div>

    <table class="power-table">
      <thead>
        <tr>
          <th>时间</th>
          <th>用电量 (kWh)</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, index) in data" :key="index">
          <td>{{ item.hour }}</td>
          <td>{{ item.value }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
import * as echarts from 'echarts';
import axios from 'axios';
import TimeRangeSelector from './TimeRangeSelector.vue';
// import { predictAnalytics } from '@/api/aIAnalytics'
export default {
  components: { TimeRangeSelector },
  data() {
    return {
      date: '',
      timeSegmentValues: '',
      data: [], // 用于存储数据
      numInput: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      temInput: [20, 20, 20, 20, 20, 25, 25, 25, 28, 28, 28, 30, 30, 30, 27, 27, 28, 26, 26, 26, 25, 20, 20, 20],
      coalInput: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      predictions: [], //预测值
      chartInstance: null,
    };
  },
  watch: {
    timeSegmentValues(newValues) {
      this.initPredictionChart(); // 当 timeSegmentValues 变化时更新图表
    },
  },
  mounted() {
    this.initPredictionChart(); // 组件挂载时初始化图表
  },
  methods: {
    handleTimeSegmentValues(newValues) {
      this.timeSegmentValues = newValues;
    },
    calculatePrediction() {
      return this.predictions; // 示例值，根据实际需求调整
    },
    async getPrediction() {
      try {
        console.log('查询按钮被点击');
        console.log(this.timeSegmentValues);
        console.log(this.date);
        //请求预测模型
        this.numInput = this.timeSegmentValues.split(',').map(Number);
        //211.149.141.110:22518  ;192.168.0.61:5000
        const response = await axios.post('http://211.149.141.110:5000/api/predict', {
          num: this.numInput,
          tem: this.temInput,
          coal: this.coalInput,
        });

        this.predictions = response.data.predictions;
        console.log(this.predictions);
      } catch (error) {
        console.error('Error getting prediction:', error);
      }
      this.initPredictionChart(); // 查询数据并更新图表
    },
    initPredictionChart() {
      const chart = echarts.init(this.$refs.predictionChart);
      const hours = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`);
      const numbers = this.predictions;
      const doubled = numbers.map((num) => num * 2);
      this.data = numbers.map((num, index) => {
        console.log(`Index: ${index}, Value: ${num}`);
        const hour = `${String(index).padStart(2, '0')}:00`;
        //const hour = '01:00';
        return {
          hour,
          value: num,
          color: hour === '01:00' || hour === '02:00' ? '#e74c3c' : hour === '12:00' ? '#f1c40f' : '#3498db',
        };
      });
      console.log(doubled); // [2, 4, 6, 8, 10]
      // this.data = hours.map((hour) => {
      //   const hourNumber = Number(hour.split(':')[0]);
      //   return {
      //     hour,
      //     value: this.calculatePrediction(),
      //     color: hour === '01:00' || hour === '02:00' ? '#e74c3c' : hour === '12:00' ? '#f1c40f' : '#3498db',
      //   };
      // });
      console.log(this.data);
      chart.setOption({
        title: { text: '用电量预测' },
        xAxis: { type: 'category', data: hours },
        yAxis: { type: 'value', name: '用电量 (kWh)' },
        series: [
          {
            name: '用电量',
            type: 'bar',
            data: this.data.map((d) => ({
              value: d.value,
              itemStyle: { color: d.color },
            })),

            label: { show: true, position: 'top' },
          },
          {
            name: '趋势线',
            type: 'line',
            data: this.data.map((d) => d.value),

            smooth: true,
            lineStyle: { width: 2, color: '#2ecc71' },
            itemStyle: { color: '#2ecc71' },
          },
        ],
        grid: { left: '5%', right: '5%', bottom: '10%', containLabel: true },
        legend: { data: ['用电量', '趋势线'] },
      });
    },
  },
};
</script>

<style scoped>
.top-section {
  padding: 20px;
  background: #f0f4f8;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.inputs {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 20px;
}

.input-group {
  display: flex;
  flex-direction: column;
  max-width: 300px;
}

.input-group label {
  font-weight: bold;
  margin-bottom: 5px;
}

.input-group input {
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #ddd;
  font-size: 14px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  /* Aligns the button to the right */
  /* margin-bottom: 20px; */
}

.query-button {
  padding: 0px 20px;
  background-color: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
  height: 45px;
  margin-top: 30px;
}

.query-button:hover {
  background-color: #0056b3;
}

.chart {
  height: 400px;
  border-radius: 8px;
  background-color: #fff;
  margin-bottom: 20px;
}

.power-table {
  width: 100%;
  border-collapse: collapse;
}

.power-table th,
.power-table td {
  border: 1px solid #ddd;
  padding: 8px;
  text-align: center;
}

.power-table th {
  background-color: #f2f2f2;
  font-weight: bold;
}
</style>
