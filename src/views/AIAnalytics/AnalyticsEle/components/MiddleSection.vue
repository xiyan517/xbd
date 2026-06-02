<template>
  <div class="top-section">
    <div class="inputs">
      <div class="input-group">
        <label for="date">日期:</label>
        <input id="date" v-model="date" type="date" />
      </div>
      <div class="input-group">
        <label for="system">系统选择:</label>
        <select id="system" v-model="selectedSystem">
          <option value="rawCoal">原煤系统</option>
          <option value="mainWashing">主洗系统</option>
        </select>
      </div>
      <div class="input-group">
        <label for="morningPeriod">早班时间段:</label>
        <input id="morningPeriod" v-model="morningPeriod" type="time" /> 至
        <input v-model="morningPeriodEnd" type="time" />
      </div>
      <div class="input-group">
        <label for="noonPeriod">中班时间段:</label>
        <input id="noonPeriod" v-model="noonPeriod" type="time" /> 至
        <input v-model="noonPeriodEnd" type="time" />
      </div>
      <div class="input-group">
        <label for="eveningPeriod">晚班时间段:</label>
        <input id="eveningPeriod" v-model="eveningPeriod" type="time" /> 至
        <input v-model="eveningPeriodEnd" type="time" />
      </div>
    </div>
    <div ref="predictionChart" class="chart" id="main"></div>

    <!-- 表格显示部分 -->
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

export default {
  data() {
    return {
      date: '',
      selectedSystem: 'rawCoal',
      morningPeriod: '08:00',
      morningPeriodEnd: '12:00',
      noonPeriod: '12:00',
      noonPeriodEnd: '16:00',
      eveningPeriod: '16:00',
      eveningPeriodEnd: '20:00',
      data: [], // 添加data数组
    };
  },
  watch: {
    selectedSystem: 'initPredictionChart',
    morningPeriod: 'initPredictionChart',
    morningPeriodEnd: 'initPredictionChart',
    noonPeriod: 'initPredictionChart',
    noonPeriodEnd: 'initPredictionChart',
    eveningPeriod: 'initPredictionChart',
    eveningPeriodEnd: 'initPredictionChart',
  },
  mounted() {
    this.initPredictionChart(); // 组件挂载时初始化图表
  },
  methods: {
    // 根据小时计算预测值
    calculatePrediction(hour) {
      return hour % 2 === 0 ? 120 : 110; // 示例值，根据实际需求调整
    },
    // 初始化预测图表
    initPredictionChart() {
      const chart = echarts.init(this.$refs.predictionChart);
      const hours = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`);
      this.data = hours.map((hour) => {
        const hourNumber = Number(hour.split(':')[0]);
        return {
          hour,
          value: this.calculatePrediction(hourNumber),
          color: hour === '01:00' || hour === '02:00' ? '#e74c3c' : hour === '12:00' ? '#f1c40f' : '#3498db', // 设置特定时间的颜色
        };
      });

      // 设置图表的选项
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
              itemStyle: {
                color: d.color, // 设置每个柱子的颜色
              },
            })),
            label: {
              show: true,
              position: 'top',
            },
          },
          {
            name: '趋势线',
            type: 'line',
            data: this.data.map((d) => d.value),
            smooth: true,
            lineStyle: {
              width: 2,
              color: '#2ecc71',
            },
            itemStyle: {
              color: '#2ecc71',
            },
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
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
  background: #f0f4f8;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.inputs {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 15px;
}

.input-group {
  display: flex;
  flex-direction: column;
  width: 200px;
}

.input-group label {
  font-weight: bold;
  margin-bottom: 5px;
}

.input-group input,
.input-group select {
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #ddd;
  font-size: 14px;
}

.chart {
  height: 400px;
  border-radius: 8px;
  background-color: #fff;
}

.power-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
  height: 300px;
  /* 或者其他你需要的高度 */
  overflow-y: auto;
  /* 如果内容超出则显示滚动条 */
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
