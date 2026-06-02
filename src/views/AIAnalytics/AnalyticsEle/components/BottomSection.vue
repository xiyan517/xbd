<template>
  <div class="bottom-section">
    <div ref="scatterPlot" class="scatter-chart"></div>
    <div class="error-values">
      <h3>误差值</h3>
      <ul>
        <li v-for="(error, index) in errors" :key="index">
          <strong>时间段 {{ index + 1 }}:</strong> {{ error }} kWh
        </li>
      </ul>
    </div>
    <div class="data-source">
      <h3>模型数据源</h3>
      <ul>
        <li v-for="(item, index) in modelDataSource" :key="index">
          {{ item }}
        </li>
      </ul>
      <button @click="adjustDataSource">手动调整数据源</button>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts';

export default {
  data() {
    return {
      actualValues: [140, 155, 165],
      predictedValues: [150, 160, 170],
      errors: [10, 5, 5],
      modelDataSource: ['数据源1: ...', '数据源2: ...', '数据源3: ...'],
    };
  },
  mounted() {
    this.initScatterPlot();
  },
  methods: {
    initScatterPlot() {
      const chart = echarts.init(this.$refs.scatterPlot);
      chart.setOption({
        title: { text: '实际值与预测值散点图' },
        xAxis: {
          type: 'category',
          data: ['早班', '中班', '晚班'],
        },
        yAxis: {
          type: 'value',
          name: '用电量 (kWh)',
        },
        series: [
          {
            name: '实际值',
            data: this.actualValues,
            type: 'scatter',
            itemStyle: { color: '#ff7f0e' },
            label: {
              show: true,
              position: 'top',
              color: '#ff7f0e',
              fontSize: 12,
            },
          },
          {
            name: '预测值',
            data: this.predictedValues,
            type: 'scatter',
            itemStyle: { color: '#2ca02c' },
            label: {
              show: true,
              position: 'top',
              color: '#2ca02c',
              fontSize: 12,
            },
          },
        ],
        grid: {
          left: '5%',
          right: '5%',
          bottom: '10%',
          containLabel: true,
        },
      });
    },
    adjustDataSource() {
      // 实现数据源调整逻辑
    },
  },
};
</script>

<style scoped>
.bottom-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.scatter-chart {
  height: 400px;
  border-radius: 8px;
  background-color: #f9f9f9;
}

.error-values {
  margin-bottom: 20px;
}

.error-values h3 {
  margin-bottom: 10px;
}

.error-values ul {
  list-style-type: none;
  padding: 0;
}

.error-values li {
  font-size: 14px;
}

.data-source {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.data-source h3 {
  margin-bottom: 10px;
}

.data-source ul {
  list-style-type: none;
  padding: 0;
}

.data-source li {
  font-size: 14px;
}

.data-source button {
  padding: 10px 20px;
  border-radius: 4px;
  border: none;
  background-color: #007bff;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.data-source button:hover {
  background-color: #0056b3;
}
</style>
