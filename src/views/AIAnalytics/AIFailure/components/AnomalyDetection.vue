<template>
    <div id="chart" style="width: 100%; height: 600px;"></div>
  </template>
  
  <script>
  import * as echarts from 'echarts';
  
  export default {
    name: 'AnomalyDetection',
    mounted() {
      this.drawChart();
    },
    methods: {
      drawChart() {
        const chart = echarts.init(document.getElementById('chart'));
  
        // Data preparation
        const normalData = [
          // Normal data points here, e.g.,
          // [x1, y1], [x2, y2], ...
        ];
        const outliers = [
          // Outlier data points here, e.g.,
          // [x1, y1], [x2, y2], ...
        ];
  
        // Example data - Replace with your actual data
        const normalDataPoints = [
          [0.5, 0.5], [-0.5, -0.5], [1.0, -1.0], // etc.
        ];
        const outlierPoints = [
          [3.0, 3.0], [-3.0, -3.0], [4.0, -4.0], // etc.
        ];
  
        const option = {
          title: {
            text: 'One-Class SVM for Anomaly Detection'
          },
          tooltip: {},
          legend: {
            data: ['Normal Data', 'Outliers']
          },
          xAxis: {
            type: 'value',
            name: 'Feature 1'
          },
          yAxis: {
            type: 'value',
            name: 'Feature 2'
          },
          series: [
            {
              name: 'Normal Data',
              type: 'scatter',
              data: normalDataPoints,
              symbolSize: 10,
              itemStyle: {
                color: 'blue'
              }
            },
            {
              name: 'Outliers',
              type: 'scatter',
              data: outlierPoints,
              symbolSize: 10,
              itemStyle: {
                color: 'red'
              }
            },
            {
              name: 'Decision Boundary',
              type: 'line',
              data: [], // To be replaced with actual boundary data
              lineStyle: {
                color: 'black',
                type: 'dashed'
              },
              markLine: {
                data: [
                  {
                    type: 'average',
                    name: 'Decision Boundary'
                  }
                ]
              }
            }
          ]
        };
  
        chart.setOption(option);
      }
    }
  }
  </script>
  
  <style scoped>
  /* Add styles if necessary */
  </style>
  