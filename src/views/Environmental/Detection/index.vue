<template>
  <div class="page-container">
    <!-- 顶部标题栏 -->
    <div class="header">
      <div class="header-left">
        <div class="time">{{ currentTime }}</div>
      </div>
      <h1 class="title">选煤厂环境检测</h1>
      <div class="header-right">
        <button class="back-btn" @click="handleBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8L10 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>返回</span>
        </button>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content">
      <!-- 左侧列 -->
      <div class="left-column">
        <!-- 设备在线状态 -->
        <div class="box">
          <div class="tit">设备在线</div>
          <div class="device-status">
            <div class="status-item">
              <div class="yq">{{ onlineCount }}</div>
              <span>在线设备</span>
            </div>
            <div class="status-item">
              <div class="yq">{{ offlineCount }}</div>
              <span>离线设备</span>
            </div>
          </div>
        </div>

        <!-- 监控类型 -->
        <div class="box">
          <div class="tit">监控类型</div>
          <div class="boxnav chart-container" ref="chartRef"></div>
        </div>

        <!-- 超声检测 -->
        <div class="box">
          <div class="tit">超声检测</div>
          <div class="boxnav chart-container" ref="chartRef2"></div>
        </div>
      </div>

      <!-- 中间列 - 环境总览 -->
      <div class="middle-column">
        <div class="box">
          <div class="tit">厂区环境总览</div>
          <div class="boxnav mapc">
            <div class="env-overview">
              <div class="env-row">
                <div class="env-card good">
                  <div class="env-title">主厂房</div>
                  <div class="env-score">92</div>
                  <div class="env-tags">
                    <span>空气优</span>
                    <span>噪声达标</span>
                  </div>
                </div>
                <div class="env-card normal">
                  <div class="env-title">压滤车间</div>
                  <div class="env-score">78</div>
                  <div class="env-tags">
                    <span>粉尘偏高</span>
                    <span>需巡检</span>
                  </div>
                </div>
                <div class="env-card good">
                  <div class="env-title">筛分车间</div>
                  <div class="env-score">86</div>
                  <div class="env-tags">
                    <span>通风良好</span>
                    <span>指标正常</span>
                  </div>
                </div>
              </div>
              <div class="env-row">
                <div class="env-card warning">
                  <div class="env-title">矸石仓下</div>
                  <div class="env-score">65</div>
                  <div class="env-tags">
                    <span>粉尘较高</span>
                    <span>加强喷淋</span>
                  </div>
                </div>
                <div class="env-card good">
                  <div class="env-title">精煤仓下</div>
                  <div class="env-score">88</div>
                  <div class="env-tags">
                    <span>环境良好</span>
                    <span>监测正常</span>
                  </div>
                </div>
                <div class="env-card normal">
                  <div class="env-title">办公楼</div>
                  <div class="env-score">80</div>
                  <div class="env-tags">
                    <span>舒适</span>
                    <span>空气优</span>
                  </div>
                </div>
              </div>
              <div class="env-summary">
                <div class="summary-item">
                  <span class="label">设备在线率</span>
                  <span class="value">{{ ((onlineCount / (onlineCount + offlineCount)) * 100).toFixed(1) }}%</span>
                </div>
                <div class="summary-item">
                  <span class="label">环境综合指数</span>
                  <span class="value">84</span>
                </div>
                <div class="summary-item">
                  <span class="label">当前告警</span>
                  <span class="value warning-text">2 条</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 空气质量检测 -->
        <div class="box">
          <div class="tit">空气质量检测</div>
          <div class="boxnav chart-container" ref="chartRef4"></div>
        </div>
      </div>

      <!-- 右侧列 -->
      <div class="right-column">
        <!-- PM2.5仪表盘 -->
        <div class="box">
          <div class="tit">厂区空气质量PM2.5</div>
          <div class="boxnav chart-container" ref="chartRef3"></div>
        </div>

        <!-- 天气情况 -->
        <div class="box">
          <div class="tit">天气情况</div>
          <div class="boxnav weather-container">
            <div class="transparent-block">
              <div class="sunny-icon">
                <span>🌞</span>
              </div>
              <div class="weather-block">
                <div class="weather-item">晴</div>
                <div class="weather-item">温度: 6°C</div>
                <div class="weather-item">湿度: 30%</div>
              </div>
              <div class="weather-block">
                <div class="weather-item">西风: 3m/s</div>
                <div class="weather-item">PM2.5: 45</div>
                <div class="weather-item">气压: 1012hPa</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 水质检测 -->
        <div class="box">
          <div class="tit">水质检测</div>
          <div class="boxnav water-container">
            <div class="water-quality-grid">
              <div class="water-quality-item odd"></div>
              <div class="water-quality-item odd">污水站</div>
              <div class="water-quality-item even">PH:</div>
              <div class="water-quality-item even">7.56</div>
              <div class="water-quality-item odd">温度:</div>
              <div class="water-quality-item odd">13.1</div>
              <div class="water-quality-item even">浊度:</div>
              <div class="water-quality-item even">12.1</div>
              <div class="water-quality-item odd">电导率:</div>
              <div class="water-quality-item odd">880</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import '../Source/css/style.css';
import * as echarts from 'echarts';
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'

// 路由
const router = useRouter()

// 返回处理
const handleBack = () => {
  router.back()
}

// 实时时间
const currentTime = ref('')
const onlineCount = ref(12)
const offlineCount = ref(1)

// 更新时间
const updateTime = () => {
  currentTime.value = dayjs().format('YYYY/MM/DD HH:mm:ss')
}

// 图表引用
const chartRef = ref<HTMLDivElement | null>(null)
const chartRef2 = ref<HTMLDivElement | null>(null)
const chartRef3 = ref<HTMLDivElement | null>(null)
const chartRef4 = ref<HTMLDivElement | null>(null)

// 监控类型图表 - 伪3D效果
const initeChart = () => {
  if (!chartRef.value) return
  
  const dataList_1 = [
    { 
      value: 3, 
      name: '水质检测',
      itemStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#4FC3F7' }, // 浅蓝色顶部
            { offset: 0.5, color: '#29B6F6' }, // 中蓝色
            { offset: 1, color: '#0288D1' } // 深蓝色底部
          ]
        },
        shadowBlur: 20,
        shadowColor: 'rgba(41, 182, 246, 0.5)',
        shadowOffsetY: 5
      }
    },
    { 
      value: 7, 
      name: '空气检测',
      itemStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#66BB6A' }, // 浅绿色顶部
            { offset: 0.5, color: '#43A047' }, // 中绿色
            { offset: 1, color: '#2E7D32' } // 深绿色底部
          ]
        },
        shadowBlur: 20,
        shadowColor: 'rgba(67, 160, 71, 0.5)',
        shadowOffsetY: 5
      }
    },
    { 
      value: 5, 
      name: '噪声检测',
      itemStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: '#FFA726' }, // 浅橙色顶部
            { offset: 0.5, color: '#FB8C00' }, // 中橙色
            { offset: 1, color: '#F57C00' } // 深橙色底部
          ]
        },
        shadowBlur: 20,
        shadowColor: 'rgba(251, 140, 0, 0.5)',
        shadowOffsetY: 5
      }
    }
  ]

  const myChart = echarts.init(chartRef.value as HTMLElement)

  const option = {
    backgroundColor: 'transparent',
    grid: {
      left: '10%',
      right: '10%',
      top: '10%',
      bottom: '10%',
      containLabel: true
    },
    tooltip: {
      trigger: 'item',
      formatter: '{b}<br/>数量: {c}',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      borderColor: 'rgba(135, 206, 250, 0.5)',
      borderWidth: 1,
      textStyle: {
        color: '#fff',
        fontSize: 14
      },
      padding: [8, 12]
    },
    legend: {
      show: false
    },
    series: [
      {
        name: '监控类型',
        type: 'pie',
        radius: ['30%', '65%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        roseType: 'area',
        itemStyle: {
          borderRadius: 10,
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 2
        },
        label: {
          show: true,
          position: 'outside',
          formatter: (params: any) => {
            return `{name|${params.name}}\n{value|${params.value}}`
          },
          rich: {
            name: {
              fontSize: 12,
              fontWeight: 'bold',
              color: '#FFFFFF',
              padding: [2, 0]
            },
            value: {
              fontSize: 14,
              fontWeight: 'bold',
              color: '#87CEEB',
              padding: [2, 0]
            }
          }
        },
        labelLine: {
          show: true,
          length: 10,
          length2: 15,
          lineStyle: {
            color: 'rgba(255, 255, 255, 0.6)',
            width: 1.5,
            type: 'solid'
          },
          smooth: 0.2
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 30,
            shadowOffsetX: 0,
            shadowOffsetY: 10,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          },
          label: {
            fontSize: 14,
            fontWeight: 'bold'
          }
        },
        animationType: 'scale',
        animationEasing: 'elasticOut',
        animationDelay: (idx: number) => {
          return Math.random() * 200
        },
        data: dataList_1
      }
    ],
    textStyle: {
      color: '#FFFFFF',
      fontFamily: 'Microsoft YaHei'
    }
  }

  myChart.setOption(option)
  
  // 窗口大小变化时重新调整
  window.addEventListener('resize', () => {
    myChart.resize()
  })
}

// 超声检测图表
const initeChart2 = () => {
  if (!chartRef2.value) return
  
  const myChart = echarts.init(chartRef2.value as HTMLElement)

  const option = {
    backgroundColor: 'transparent',
    xAxis: {
      type: 'category',
      data: ['主厂房', '压滤车间', '浓缩车间'],
      axisLine: {
        lineStyle: {
          color: '#FFFFFF'
        }
      },
      axisLabel: {
        color: '#FFFFFF'
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: '#FFFFFF'
        }
      },
      axisLabel: {
        color: '#FFFFFF'
      },
      splitLine: {
        show: false
      }
    },
    series: [
      {
        data: [30, 30, 30],
        type: 'bar',
        barWidth: '30%',
        itemStyle: {
          color: '#87CEEB', // 改为浅蓝色
          borderRadius: [10, 10, 0, 0]
        },
        label: {
          show: true,
          position: 'top',
          color: '#FFFFFF',
          fontWeight: 'bold',
          fontSize: 12,
          formatter: (params: any) => `${params.value}dB`
        }
      }
    ]
  }

  myChart.setOption(option)
  
  window.addEventListener('resize', () => {
    myChart.resize()
  })
}

// PM2.5仪表盘
const initeChart3 = () => {
  if (!chartRef3.value) return
  
  const myChart = echarts.init(chartRef3.value as HTMLElement)

  // 设置颜色等级
  const getColorByValue = (value: number) => {
    if (value <= 35) {
      return '#87CEEB' // 优 - 浅蓝色
    } else if (value <= 75) {
      return '#FFEC40' // 良 - 黄色
    } else if (value <= 115) {
      return '#FF7E00' // 轻度污染 - 橙色
    } else if (value <= 150) {
      return '#FF3E00' // 中度污染 - 红色
    } else if (value <= 250) {
      return '#E50000' // 重度污染 - 深红色
    } else {
      return '#B70000' // 严重污染 - 深紫色
    }
  }

  const option = {
    series: [
      {
        type: 'gauge',
        center: ['50%', '70%'],
        radius: '80%',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 500,
        splitNumber: 5,
        itemStyle: {
          color: '#FFAB91'
        },
        progress: {
          show: true,
          width: 15
        },
        pointer: {
          show: false
        },
        axisLine: {
          lineStyle: {
            width: 15
          }
        },
        axisTick: {
          distance: -30,
          splitNumber: 5,
          lineStyle: {
            width: 1.5,
            color: '#999'
          }
        },
        splitLine: {
          distance: -35,
          length: 10,
          lineStyle: {
            width: 2,
            color: '#999'
          }
        },
        axisLabel: {
          distance: -15,
          color: '#999',
          fontSize: 10
        },
        anchor: {
          show: false
        },
        title: {
          show: false
        },
        detail: {
          valueAnimation: true,
          width: '60%',
          lineHeight: 30,
          borderRadius: 8,
          offsetCenter: [0, '-20%'],
          fontSize: 20,
          fontWeight: 'bolder',
          formatter: '{value}',
          color: 'inherit'
        },
        data: [
          {
            value: 20
          }
        ]
      },
      {
        type: 'gauge',
        center: ['50%', '70%'],
        radius: '80%',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 500,
        itemStyle: {
          color: '#FD7347'
        },
        progress: {
          show: true,
          width: 5
        },
        pointer: {
          show: false
        },
        axisLine: {
          show: false
        },
        axisTick: {
          show: false
        },
        splitLine: {
          show: false
        },
        axisLabel: {
          show: false
        },
        detail: {
          show: false
        },
        data: [
          {
            value: 20
          }
        ]
      }
    ]
  }

  myChart.setOption(option)
  
  window.addEventListener('resize', () => {
    myChart.resize()
  })
  
  // 返回清理函数（目前仅用于避免未来扩展时遗留资源）
  return () => {}
}

// 空气质量检测图表
const initeChart4 = () => {
  if (!chartRef4.value) return
  
  const myChart = echarts.init(chartRef4.value as HTMLElement)

  const option = {
    grid: {
      top: '10%',
      left: '5%',
      right: '2%',
      bottom: '10%',
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: ['办公楼', '压滤车间', '筛分车间', '触媒棚', '矸石仓下', '精煤苍下', '主厂房'],
      axisLine: {
        show: true,
        lineStyle: {
          color: 'rgba(255, 255, 255, 0.5)'
        }
      },
      axisLabel: {
        color: 'rgba(255, 255, 255, 0.7)'
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        show: true,
        lineStyle: {
          color: 'rgba(255, 255, 255, 0.5)'
        }
      },
      axisLabel: {
        color: 'rgba(255, 255, 255, 0.7)'
      },
      splitLine: {
        show: true,
        lineStyle: {
          type: 'dashed',
          color: 'rgba(255, 255, 255, 0.2)'
        }
      }
    },
    series: [
      {
        data: [28, 15, 55, 28, 14, 15, 23],
        type: 'line',
        areaStyle: {
          opacity: 0.3
        },
        lineStyle: {
          width: 4,
          color: '#00B5E2'
        },
        smooth: true,
      }
    ]
  }

  myChart.setOption(option)
  
  window.addEventListener('resize', () => {
    myChart.resize()
  })
}

// 初始化3D场景
const initThreeScene = () => {
  const container = containerRef.value
  if (!container) return

  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.style.display = 'block'

  // 更新渲染器大小
  handleResize = () => {
    if (!container || !renderer) return
    const width = container.clientWidth
    const height = container.clientHeight
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  // 初始设置
  handleResize()

  // 将渲染器添加到容器
  container.appendChild(renderer.domElement)

  // 窗口大小变化时更新
  window.addEventListener('resize', handleResize)

  // 初始化 OrbitControls
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.25
  controls.autoRotate = false
  controls.update()

  // 渲染循环
  const animate = () => {
    requestAnimationFrame(animate)
    controls.update()

    if (isRotating) {
      scene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) (child as THREE.Mesh).rotation.z += 0.01
      })
    }

    renderer.render(scene, camera)
  }
  animate()
}

// 组件挂载
let timeInterval: NodeJS.Timeout | null = null
let pm25Interval: (() => void) | null = null

onMounted(() => {
  // 初始化时间
  updateTime()
  timeInterval = setInterval(updateTime, 1000)

  // 初始化图表
  initeChart()
  initeChart2()
  const cleanup = initeChart3()
  if (cleanup) {
    pm25Interval = cleanup
  }
  initeChart4()
})

// 组件卸载时清理
onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
  if (pm25Interval) {
    pm25Interval()
  }
})
</script>

<style scoped>
.page-container {
  width: 100%;
  height: 100vh;
  color: #fff;
  font-size: 16px;
  background: #033c76 url(../images/bg.png) no-repeat;
  background-size: 100% 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 顶部标题栏 */
.header {
  position: relative;
  height: 90px;
  margin: 0 15px;
  padding: 0 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-left,
.header-right {
  display: flex;
  align-items: center;
  flex: 1;
}

.header-right {
  justify-content: flex-end;
}

.title {
  font-size: 30px;
  letter-spacing: -2px;
  text-align: center;
  color: #daf9ff;
  margin: 0;
  flex: 1;
}

.time {
  font-size: 18px;
  color: #fff;
  font-family: 'electronicFont', monospace;
  display: flex;
  align-items: center;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(1, 202, 217, 0.1);
  border: 1px solid rgba(1, 202, 217, 0.3);
  border-radius: 4px;
  color: #00f2fe;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.back-btn svg {
  width: 16px;
  height: 16px;
}

.back-btn:hover {
  background: rgba(1, 202, 217, 0.2);
  border-color: rgba(1, 202, 217, 0.6);
  box-shadow: 0 4px 15px rgba(0, 242, 254, 0.4);
  transform: translateY(-2px);
}

.back-btn:active {
  transform: translateY(0);
}

/* 主要内容区域 */
.main-content {
  flex: 1;
  display: flex;
  gap: 12px;
  padding: 0 10px 10px;
  overflow: hidden;
  box-sizing: border-box;
}

/* 列布局，使三列在全屏时高度一致 */
.left-column,
.right-column,
.middle-column {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.left-column,
.right-column {
  width: 22%;
}

.middle-column {
  flex: 1;
  min-width: 0;
}

/* 让每一列内的 box 参与高度分配 */
.left-column .box,
.right-column .box,
.middle-column .box {
  display: flex;
  flex-direction: column;
}

/* 左列：3 个 box 等比分配高度 */
.left-column .box {
  flex: 1 1 0;
}

/* 中列：上 2 份，下 1 份，总高度与左右一致（2+1=3） */
.middle-column .box:first-child {
  flex: 2 1 0;
}

.middle-column .box:last-child {
  flex: 1 1 0;
}

/* 右列：3 个 box 等比分配高度 */
.right-column .box {
  flex: 1 1 0;
}

/* 通用盒子样式 */
.box {
  border: 1px solid rgba(7, 118, 181, 0.5);
  box-shadow: inset 0 0 10px rgba(7, 118, 181, 0.4);
  position: relative;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
  overflow: hidden;
}

.box:before {
  width: 100%;
  height: 1px;
  content: "";
  position: absolute;
  left: 0;
  top: -1px;
  background: linear-gradient(to right, #076ead, #4ba6e0, #076ead);
  box-shadow: 0 0 5px rgba(131, 189, 227, 1);
  opacity: 0.6;
}

.tit {
  padding: 10px 10px 10px 25px;
  border-bottom: 1px solid rgba(7, 118, 181, 0.7);
  font-size: 16px;
  font-weight: 500;
  position: relative;
}

.tit:before {
  position: absolute;
  content: "";
  width: 6px;
  height: 6px;
  background: rgba(22, 214, 255, 0.9);
  box-shadow: 0 0 5px rgba(22, 214, 255, 0.9);
  border-radius: 10px;
  left: 10px;
  top: 18px;
}

.tit:after {
  width: 100%;
  height: 1px;
  content: "";
  position: absolute;
  left: 0;
  bottom: -1px;
  background: linear-gradient(to right, #076ead, #4ba6e0, #076ead);
  box-shadow: 0 0 5px rgba(131, 189, 227, 1);
  opacity: 0.6;
}

.boxnav {
  padding: 10px;
  overflow: visible;
}

.chart-container {
  flex: 1;
  overflow: visible;
  position: relative;
}

/* 设备在线状态 */
.device-status {
  flex: 1;
  display: flex;
  justify-content: space-between;
  padding: 10px;
  box-sizing: border-box;
}

.status-item {
  width: 49%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 10px;
  box-sizing: border-box;
}

.yq {
  width: 100px;
  height: 100px;
  margin: 0 auto 5px auto;
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 30px;
  font-family: 'electronicFont', monospace;
  color: #fff32b;
}

.yq:before {
  position: absolute;
  width: 100%;
  height: 100%;
  content: "";
  background: url(../images/img1.png) center center;
  border-radius: 100px;
  background-size: 100% 100%;
  opacity: 0.3;
  left: 0;
  top: 0;
  animation: rotate 15s infinite linear;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.status-item span {
  opacity: 0.6;
  font-size: 14px;
}

.mapc {
  flex: 1;
  position: relative;
  overflow: hidden;
  padding: 0;
}

.env-overview {
  width: 100%;
  height: 100%;
  padding: 10px 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.env-row {
  display: flex;
  gap: 10px;
  flex: 1;
}

.env-card {
  flex: 1;
  border-radius: 6px;
  padding: 10px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: radial-gradient(circle at top left, rgba(0, 242, 254, 0.18), transparent 55%),
              radial-gradient(circle at bottom right, rgba(0, 201, 87, 0.22), transparent 55%);
  border: 1px solid rgba(7, 118, 181, 0.6);
  box-shadow: 0 0 12px rgba(0, 0, 0, 0.35) inset;
}

.env-card.good {
  border-color: rgba(0, 201, 87, 0.9);
}

.env-card.normal {
  border-color: rgba(255, 193, 7, 0.9);
}

.env-card.warning {
  border-color: rgba(255, 82, 82, 0.9);
}

.env-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 6px;
}

.env-score {
  font-size: 26px;
  font-weight: 700;
  color: #00f2fe;
  text-shadow: 0 0 8px rgba(0, 242, 254, 0.7);
}

.env-tags {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.env-tags span {
  font-size: 11px;
  padding: 3px 6px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(135, 206, 250, 0.6);
}

.env-summary {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(7, 118, 181, 0.6);
  font-size: 12px;
}

.summary-item .label {
  opacity: 0.7;
  margin-right: 4px;
}

.summary-item .value {
  font-weight: 600;
  color: #00f2fe;
}

.warning-text {
  color: #ff5252;
}

/* 天气容器 */
.weather-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}

.transparent-block {
  width: 300px;
  height: 180px;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  justify-content: center;
}

.sunny-icon {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  font-size: 30px;
}

.weather-block {
  display: flex;
  justify-content: space-between;
}

.weather-item {
  background-color: rgba(255, 255, 255, 0.2);
  padding: 5px;
  border-radius: 5px;
  font-size: 12px;
  color: white;
  font-weight: bold;
  flex: 1;
  text-align: center;
}

/* 水质检测容器 */
.water-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}

.water-quality-grid {
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  max-width: 300px;
  gap: 5px;
}

.water-quality-item {
  padding: 8px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: bold;
  color: white;
  text-align: center;
  width: 48%;
  box-sizing: border-box;
}

.water-quality-item.odd {
  background-color: rgba(255, 255, 255, 0.2);
}

.water-quality-item.even {
  background-color: rgba(255, 255, 255, 0.1);
}

/* 响应式设计 */
@media (max-width: 1600px) {
  .left-column,
  .right-column {
    width: 24%;
  }
}

@media (max-width: 1400px) {
  .left-column,
  .right-column {
    width: 26%;
  }
}

@media (max-width: 1200px) {
  .main-content {
    flex-direction: column;
  }

  .left-column,
  .middle-column,
  .right-column {
    width: 100%;
  }

  .mapc {
    height: 400px;
  }
}
</style>
