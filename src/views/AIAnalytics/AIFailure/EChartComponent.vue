<template>
    <div ref="chart" style="height: 400px; width: 100%;"></div>
  </template>
  
  <script setup>
  import { ref, onMounted, watch } from 'vue';
  import * as echarts from 'echarts';
  
  const chart = ref(null);
  const chartData = ref({}); // 用于存储图表数据

  chartData.value = {
    xAxis: ['2024-09-01', '2024-09-02', '2024-09-03'],
    series: [10, 20, 30],
  };
  
  onMounted(() => {
    const myChart = echarts.init(chart.value);
    myChart.setOption({
      title: {
        text: '趋势图'
      },
      tooltip: {},
      xAxis: {
        type: 'category',
        data: chartData.value.xAxis
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '值',
          type: 'line',
          data: chartData.value.series
        }
      ]
    });
  
    watch(chartData, (newData) => {
      myChart.setOption({
        xAxis: {
          data: newData.xAxis
        },
        series: [{
          data: newData.series
        }]
      });
    });
  });
  
  </script>
  