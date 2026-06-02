<template>
  <div class="bigscreen-container">
    <!-- 顶部标题和时间 -->
    <div class="header">
      <div class="header-left">
        
        <div class="datetime">
          {{ currentDateTime }}
        </div>
      </div>
      <div class="title-wrapper">
        <div class="title">选煤厂一体化管控平台</div>
      </div>
      <div class="header-right">
        <button class="back-btn" @click="handleBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8L10 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>返回</span>
        </button>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="charts-section">
      <!-- 左侧图表 -->
      <div class="left-charts">
        <div class="chart-box chart-box-left-top">
          <div class="box-bg-top"></div>
          <div class="box-bg-middle"></div>
          <div class="box-bg-bottom"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">吨煤氯化钙消耗(g/t)</div>
          </div>
          <div ref="calciumChartRef" class="chart"></div>
        </div>
        <div class="chart-box chart-box-left-mid">
          <div class="box-bg-top"></div>
          <div class="box-bg-middle"></div>
          <div class="box-bg-bottom"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">上月经营指标分析</div>
          </div>
          <div ref="radarChartRef" class="chart"></div>
        </div>
        <div class="chart-box chart-box-left-bot">
          <div class="box-bg-top"></div>
          <div class="box-bg-middle"></div>
          <div class="box-bg-bottom"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">吨煤药消耗(g/t)</div>
          </div>
          <div ref="whiteMedicineChartRef" class="chart"></div>
        </div>
      </div>

      <!-- 中间摄像头轮播 -->
      <div class="middle-camera">
        <!-- KPI指标卡片 -->
        <div class="kpi-section">
          <div 
            class="kpi-card" 
            v-for="(item, index) in kpiList" 
            :key="index"
            :class="`kpi-card-${index}`"
          >
            <img src="@/assets/imgs/bigscreen/bbox2.png" alt="" class="kpi-bg" />
            <div class="kpi-content">
              <div class="kpi-icon-wrapper">
                <Icon 
                  :icon="getKpiIcon(index)" 
                  :size="56"
                  :class="`kpi-icon-${index}`"
                />
              </div>
              <div class="kpi-text-wrapper">
                <div class="kpi-value">{{ item.value }}<span class="kpi-unit">{{ item.unit }}</span></div>
                <div class="kpi-label">{{ item.label }}</div>
              </div>
            </div>
            <div class="kpi-border-top"></div>
            <div class="kpi-border-bottom"></div>
          </div>
        </div>
        
        <div class="camera-box">
          <div class="box-bg-top-middle"></div>
          <div class="box-bg-middle-middle"></div>
          <div class="box-bg-bottom-middle"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">实时监控</div>
          </div>
          <div class="camera-container">
            <div class="camera-slider" :style="{ transform: `translateX(-${currentCameraIndex * 100}%)` }">
              <div 
                class="camera-item" 
                v-for="(camera, index) in cameraList" 
                :key="index"
              >
                <div class="camera-video-wrapper">
                  <img 
                    v-if="camera.type === 'image'" 
                    :src="camera.url" 
                    :alt="camera.name"
                    class="camera-image"
                  />
                  <!-- 萤石云 EZUIKit 播放容器：只在当前摄像头且类型为 video 时渲染 -->
                  <div
                    v-else-if="camera.type === 'video' && currentCameraIndex === index"
                    id="playWind"
                    class="camera-video"
                  ></div>
                  <div v-else class="camera-placeholder">
                    <img src="@/assets/imgs/bigscreen/camera.png" alt="摄像头" class="camera-icon" />
                    <div class="camera-name">{{ camera.name }}</div>
                  </div>
                </div>
                <div class="camera-info">
                  <div class="camera-label">{{ camera.name }}</div>
                  <div class="camera-status" :class="camera.status">
                    <span class="status-dot"></span>
                    {{ camera.statusText }}
                  </div>
                </div>
              </div>
            </div>
            <!-- 摄像头切换指示器 -->
            <div class="camera-indicators">
              <div 
                class="indicator" 
                v-for="(camera, index) in cameraList" 
                :key="index"
                :class="{ active: currentCameraIndex === index }"
                @click="switchCamera(index)"
              ></div>
            </div>
            <!-- 摄像头列表 -->
            <div class="camera-list-panel">
              <div class="camera-list-title">
                <img src="@/assets/imgs/bigscreen/hot.png" alt="" class="hot-icon" />
                摄像头列表
              </div>
              <div class="camera-list-items">
                <div 
                  class="camera-list-item"
                  v-for="(camera, index) in cameraList"
                  :key="index"
                  :class="{ active: currentCameraIndex === index }"
                  @click="switchCamera(index)"
                >
                  <img src="@/assets/imgs/bigscreen/camera_l.png" alt="" class="list-item-icon" />
                  <span>{{ camera.name }}</span>
                  <img v-if="currentCameraIndex === index" src="@/assets/imgs/bigscreen/red_rico.png" alt="" class="active-icon" />
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 水耗/电耗图表 -->
        <div class="chart-box chart-box-water-electricity">
          <div class="box-bg-top-right"></div>
          <div class="box-bg-middle-right"></div>
          <div class="box-bg-bottom-right"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">水耗/电耗</div>
          </div>
          <div class="dual-chart">
            <div class="sub-chart">
              <div class="sub-title">吨煤水耗(m3/t)</div>
              <div ref="waterChartRef" class="chart-small"></div>
            </div>
            <div class="sub-chart">
              <div class="sub-title">吨煤电耗(kwh/t)</div>
              <div ref="electricityChartRef" class="chart-small"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧图表 -->
      <div class="right-charts">
        <div class="chart-box chart-box-right-top">
          <div class="box-bg-top-right"></div>
          <div class="box-bg-middle-right"></div>
          <div class="box-bg-bottom-right"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">吨煤介耗(kg/t)</div>
          </div>
          <div ref="mediumChartRef" class="chart"></div>
        </div>
        <div class="chart-box chart-box-right-mid">
          <div class="box-bg-top-right"></div>
          <div class="box-bg-middle-right"></div>
          <div class="box-bg-bottom-right"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">物资消耗(万元)</div>
          </div>
          <div ref="materialChartRef" class="chart"></div>
        </div>
        <div class="chart-box chart-box-right-bot">
          <div class="box-bg-top-right"></div>
          <div class="box-bg-middle-right"></div>
          <div class="box-bg-bottom-right"></div>
          <div class="chart-title-wrapper">
            <div class="chart-title">吨煤油耗(kg/t)</div>
          </div>
          <div ref="oilChartRef" class="chart"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import EZUIKit from 'ezuikit-js'
import * as d3 from 'd3'
import dayjs from 'dayjs'
import { Icon } from '@/components/Icon'

const router = useRouter()

// 返回按钮处理
const handleBack = () => {
  router.back()
}

// 当前时间
const currentDateTime = ref('')
let timeInterval = null

// KPI数据
const kpiData = ref({
  plannedRevenue: 16901,
  plannedProfit: 650,
  cost: 4173.83,
  profit: 1894.74
})

const kpiList = computed(() => [
  { label: '本月计划收入', value: kpiData.value.plannedRevenue, unit: '万元' },
  { label: '本月计划利润', value: kpiData.value.plannedProfit, unit: '万元' },
  { label: '本月成本', value: kpiData.value.cost, unit: '万元' },
  { label: '本月利润', value: kpiData.value.profit, unit: '万元' }
])

// 获取KPI图标
const getKpiIcon = (index) => {
  const icons = [
    'svg-icon:bigscreen-kpi-revenue',
    'svg-icon:bigscreen-kpi-profit',
    'svg-icon:bigscreen-kpi-cost',
    'svg-icon:bigscreen-kpi-profit-total'
  ]
  return icons[index] || ''
}

// 萤石云 accessToken（请替换成你自己服务端获取的 token）
const ezAccessToken = ref('at.8l4e5abnaxu07pic6jskpn0g6fa7r94u-1lccfukig1-1rnadit-blxxdph49') // TODO: 在此处写入后端下发的 accessToken

// 摄像头数据（只保留两个摄像头）
const currentCameraIndex = ref(0)
const cameraList = ref([
  { 
    name: '主厂房监控', 
    // 萤石云设备信息（示例），请按实际修改
    // deviceSerial: 'FZ0397628',
    channelNo: 1,
    url: 'ezopen://open.ys7.com/FZ0397628/1.hd.live', 
    type: 'video',
    status: 'online',
    statusText: '在线'
  },
  { 
    name: '选煤车间监控', 
    // deviceSerial: 'FZ0397628',
    channelNo: 1,
    url: 'ezopen://open.ys7.com/FZ0397628/1.hd.live', 
    type: 'video',
    status: 'online',
    statusText: '在线'
  }
])

// EZUIKit 播放实例
let ezPlayer = null

// 初始化 / 切换萤石云播放器
const initEzPlayer = () => {
  const camera = cameraList.value[currentCameraIndex.value]
  if (!camera || camera.type !== 'video') return

  // 未配置 token 时，不初始化，避免报错
  if (!ezAccessToken.value) {
    console.warn('EZUIKit accessToken 未配置，暂不初始化播放')
    return
  }

  // 先销毁旧实例
  if (ezPlayer) {
    try {
      ezPlayer.stop && ezPlayer.stop()
      ezPlayer.destroy && ezPlayer.destroy()
    } catch (e) {
      console.error('销毁 EZUIKit 播放器失败', e)
    }
    ezPlayer = null
  }

  ezPlayer = new EZUIKit.EZUIKitPlayer({
    id: 'playWind',  // 对应模板中的容器 ID
    accessToken: ezAccessToken.value,
    // 标清：ezopen://open.ys7.com/${设备序列号}/{通道号}.live
    // 高清：ezopen://open.ys7.com/${设备序列号}/{通道号}.hd.live
    url: camera.url,
    audio: false,
    height: '100%',
    width: '100%',
    staticPath: '/static/ezuikit_static/',
    template: 'pcLive', // pcLive / mobileLive / pcRec / mobileRec
    decoderPath: '/ezuikit/decoder',
    handleSuccess: () => {
      console.log('---------------- EZUIKit 播放成功 ----------------')
    },
    handleError: (err) => {
      console.error('EZUIKit 播放错误', err)
    },
    seekFrequency: () => {
      return 5000
    },
    quality: 'pp'
  })
}

let cameraTimer = null

// 切换摄像头
const switchCamera = (index) => {
  currentCameraIndex.value = index
}

// 开始摄像头轮播（当前仅使用一个摄像头，可不启用轮播）
const startCameraRotation = () => {
  // 如果后续接入多个摄像头并需要自动轮播，可在此恢复定时器逻辑
  // cameraTimer = setInterval(() => {
  //   currentCameraIndex.value = (currentCameraIndex.value + 1) % cameraList.value.length
  //   // 轮播时同步切换萤石云播放
  //   initEzPlayer()
  // }, 5000) // 每5秒切换一次
}

// 监听手动切换摄像头，同步切换萤石云播放（等待 DOM 更新后再初始化）
watch(currentCameraIndex, async () => {
  await nextTick()
  initEzPlayer()
})

// 图表引用
const calciumChartRef = ref(null)
const radarChartRef = ref(null)
const whiteMedicineChartRef = ref(null)
const mediumChartRef = ref(null)
const materialChartRef = ref(null)
const waterChartRef = ref(null)
const electricityChartRef = ref(null)
const oilChartRef = ref(null)

// 图表实例
let chartInstances = []
let d3ChartInstances = []

// 更新时间
const updateTime = () => {
  currentDateTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
}

// 生成上周的日期标签（格式：M-DD）
const getLastWeekDates = (count, skipWeekend = true) => {
  const dates = []
  const today = dayjs()
  
  // 找到上周一（周一是一周的第一天，day() = 1）
  // 如果今天是周一，上周一是7天前；如果今天是周日，上周一是6天前
  const daysFromMonday = today.day() === 0 ? 6 : today.day() - 1 // 距离本周一的天数
  const lastMonday = today.subtract(7 + daysFromMonday, 'day') // 上周一
  
  let currentDate = lastMonday
  
  // 如果跳过周末，从上周一开始往前推，跳过周末
  for (let i = 0; i < count; i++) {
    dates.push(currentDate.format('M-DD'))
    currentDate = currentDate.add(1, 'day')
    // 如果跳过周末，跳过周六和周日
    if (skipWeekend) {
      while (currentDate.day() === 0 || currentDate.day() === 6) {
        currentDate = currentDate.add(1, 'day')
      }
    }
  }
  
  return dates // 日期从早到晚排列
}

// D3.js 丰富的颜色方案
const colorSchemes = {
  blue: ['#00d4ff', '#0099ff', '#0066ff', '#0033ff', '#0000ff'],
  cyan: ['#00f2fe', '#4facfe', '#00d4ff', '#0099ff', '#0066ff'],
  gold: ['#ffd700', '#ffb347', '#ff8c00', '#ff6347', '#ff4500'],
  purple: ['#a855f7', '#9333ea', '#7e22ce', '#6b21a8', '#581c87'],
  green: ['#00ff88', '#00ff7f', '#32cd32', '#22c55e', '#10b981'],
  rainbow: ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff']
}

// D3.js 柱状图工具函数
const createD3BarChart = (container, data, labels, options = {}) => {
  // 清除容器
  d3.select(container).selectAll('*').remove()
  
  const width = container.clientWidth || 400
  const height = container.clientHeight || 300
  const margin = { top: 20, right: 20, bottom: 40, left: 50 }
  const chartWidth = width - margin.left - margin.right
  const chartHeight = height - margin.top - margin.bottom
  
  const svg = d3.select(container)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
  
  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)
  
  // 颜色渐变
  const colorScheme = options.colorScheme || colorSchemes.cyan
  // 调试：输出使用的颜色方案
  console.log('Chart color scheme:', colorScheme)
  const colorScale = d3.scaleLinear()
    .domain([0, data.length - 1])
    .range([colorScheme[0], colorScheme[colorScheme.length - 1]])
  
  // X轴比例尺
  const xScale = d3.scaleBand()
    .domain(labels)
    .range([0, chartWidth])
    .padding(0.3)
  
  // Y轴比例尺
  const yMax = options.yMax || d3.max(data) * 1.2
  const yScale = d3.scaleLinear()
    .domain([0, yMax])
    .range([chartHeight, 0])
  
  // 添加网格线
  const yTicks = yScale.ticks(5)
  g.selectAll('.grid-line')
    .data(yTicks)
    .enter()
    .append('line')
    .attr('class', 'grid-line')
    .attr('x1', 0)
    .attr('x2', chartWidth)
    .attr('y1', d => yScale(d))
    .attr('y2', d => yScale(d))
    .attr('stroke', 'rgba(10, 74, 122, 0.3)')
    .attr('stroke-dasharray', '3,3')
    .attr('stroke-width', 1)
  
  // 创建渐变定义 - 每个柱子使用同一色系的不同深浅
  // 使用时间戳和随机数生成唯一的ID前缀，避免多个图表之间的ID冲突
  const uniqueId = `gradient-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const defs = svg.append('defs')
  data.forEach((d, i) => {
    const gradient = defs.append('linearGradient')
      .attr('id', `${uniqueId}-${i}`)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%')
    
    // 使用传入的颜色方案，为每个柱子分配同一色系的不同颜色
    const colorIndex = i % colorScheme.length
    const nextColorIndex = (i + 1) % colorScheme.length
    const startColor = colorScheme[colorIndex]
    const endColor = colorScheme[nextColorIndex]
    
    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', startColor)
      .attr('stop-opacity', 1)
    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', endColor)
      .attr('stop-opacity', 0.8)
  })
  
  // 添加柱状图
  const bars = g.selectAll('.bar')
    .data(data)
    .enter()
    .append('rect')
    .attr('class', 'bar')
    .attr('x', (d, i) => xScale(labels[i]))
    .attr('y', chartHeight)
    .attr('width', xScale.bandwidth())
    .attr('height', 0)
    .attr('fill', (d, i) => `url(#${uniqueId}-${i})`)
    .attr('rx', 4)
    .attr('ry', 4)
  
  // 动画效果
  bars.transition()
    .duration(1000)
    .ease(d3.easeElastic)
    .attr('y', d => yScale(d))
    .attr('height', d => chartHeight - yScale(d))
  
  // 添加数值标签
  g.selectAll('.bar-label')
    .data(data)
    .enter()
    .append('text')
    .attr('class', 'bar-label')
    .attr('x', (d, i) => xScale(labels[i]) + xScale.bandwidth() / 2)
    .attr('y', chartHeight)
    .attr('text-anchor', 'middle')
    .attr('fill', '#fff')
    .attr('font-size', '11px')
    .text(d => d.toFixed(2))
    .transition()
    .duration(1000)
    .delay(500)
    .attr('y', d => yScale(d) - 5)
  
  // X轴
  const xAxis = d3.axisBottom(xScale)
    .tickSize(0)
    .tickPadding(10)
  
  g.append('g')
    .attr('class', 'x-axis')
    .attr('transform', `translate(0,${chartHeight})`)
    .call(xAxis)
    .selectAll('text')
    .attr('fill', '#a0cfff')
    .attr('font-size', '12px')
  
  g.selectAll('.x-axis .domain, .x-axis .tick line')
    .attr('stroke', '#0a4a7a')
  
  // Y轴
  const yAxis = d3.axisLeft(yScale)
    .ticks(5)
    .tickSize(0)
    .tickPadding(10)
  
  g.append('g')
    .attr('class', 'y-axis')
    .call(yAxis)
    .selectAll('text')
    .attr('fill', '#a0cfff')
    .attr('font-size', '12px')
  
  g.selectAll('.y-axis .domain, .y-axis .tick line')
    .attr('stroke', '#0a4a7a')
  
  // 添加交互效果
  bars.on('mouseover', function(event, d) {
    d3.select(this)
      .transition()
      .duration(200)
      .attr('opacity', 0.8)
      .attr('filter', 'drop-shadow(0 0 10px rgba(0, 242, 254, 0.8))')
  })
  .on('mouseout', function() {
    d3.select(this)
      .transition()
      .duration(200)
      .attr('opacity', 1)
      .attr('filter', null)
  })
  
  return { svg, g, update: () => {} }
}

// D3.js 分段柱状图工具函数 - 每个柱子分成多节
const createD3SegmentedBarChart = (container, data, labels, options = {}) => {
  // 清除容器
  d3.select(container).selectAll('*').remove()
  
  const width = container.clientWidth || 400
  const height = container.clientHeight || 300
  const margin = { top: 20, right: 20, bottom: 40, left: 50 }
  const chartWidth = width - margin.left - margin.right
  const chartHeight = height - margin.top - margin.bottom
  
  const svg = d3.select(container)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
  
  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)
  
  // 颜色方案
  const colorScheme = options.colorScheme || colorSchemes.cyan
  const segments = options.segments || 4 // 默认分成4节
  
  // X轴比例尺
  const xScale = d3.scaleBand()
    .domain(labels)
    .range([0, chartWidth])
    .padding(0.3)
  
  // Y轴比例尺
  const yMax = options.yMax || d3.max(data) * 1.2
  const yScale = d3.scaleLinear()
    .domain([0, yMax])
    .range([chartHeight, 0])
  
  // 添加网格线
  const yTicks = yScale.ticks(5)
  g.selectAll('.grid-line')
    .data(yTicks)
    .enter()
    .append('line')
    .attr('class', 'grid-line')
    .attr('x1', 0)
    .attr('x2', chartWidth)
    .attr('y1', d => yScale(d))
    .attr('y2', d => yScale(d))
    .attr('stroke', 'rgba(10, 74, 122, 0.3)')
    .attr('stroke-dasharray', '3,3')
    .attr('stroke-width', 1)
  
  // 创建唯一ID前缀
  const uniqueId = `segmented-gradient-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const defs = svg.append('defs')
  
  // 为每个柱子创建分段
  data.forEach((value, barIndex) => {
    const barWidth = xScale.bandwidth()
    const totalHeight = chartHeight - yScale(value) // 柱子的总高度（像素）
    const segmentHeightPx = totalHeight / segments // 每个分段的高度（像素）
    
    // 为每个分段创建矩形，从底部开始堆叠
    for (let segIndex = 0; segIndex < segments; segIndex++) {
      // 计算当前分段的位置（从底部开始）
      const segmentY = chartHeight - (segIndex + 1) * segmentHeightPx
      
      // 创建渐变
      const gradient = defs.append('linearGradient')
        .attr('id', `${uniqueId}-${barIndex}-${segIndex}`)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%')
      
      // 使用颜色方案中的不同颜色
      const colorIndex = segIndex % colorScheme.length
      const nextColorIndex = (segIndex + 1) % colorScheme.length
      const startColor = colorScheme[colorIndex]
      const endColor = colorScheme[nextColorIndex]
      
      gradient.append('stop')
        .attr('offset', '0%')
        .attr('stop-color', startColor)
        .attr('stop-opacity', 1)
      gradient.append('stop')
        .attr('offset', '100%')
        .attr('stop-color', endColor)
        .attr('stop-opacity', 0.8)
      
      // 添加分段矩形
      g.append('rect')
        .attr('class', `segment segment-${barIndex}-${segIndex}`)
        .attr('x', xScale(labels[barIndex]))
        .attr('y', chartHeight)
        .attr('width', barWidth)
        .attr('height', 0)
        .attr('fill', `url(#${uniqueId}-${barIndex}-${segIndex})`)
        .attr('rx', 2)
        .attr('ry', 2)
        .attr('stroke', 'rgba(255, 255, 255, 0.3)')
        .attr('stroke-width', 1)
        .transition()
        .duration(1000)
        .delay(barIndex * 100 + segIndex * 50)
        .ease(d3.easeElastic)
        .attr('y', segmentY)
        .attr('height', segmentHeightPx)
    }
  })
  
  // 添加数值标签
  g.selectAll('.bar-label')
    .data(data)
    .enter()
    .append('text')
    .attr('class', 'bar-label')
    .attr('x', (d, i) => xScale(labels[i]) + xScale.bandwidth() / 2)
    .attr('y', chartHeight)
    .attr('text-anchor', 'middle')
    .attr('fill', '#fff')
    .attr('font-size', '11px')
    .text(d => d.toFixed(2))
    .transition()
    .duration(1000)
    .delay(500)
    .attr('y', d => yScale(d) - 5)
  
  // X轴
  const xAxis = d3.axisBottom(xScale)
    .tickSize(0)
    .tickPadding(10)
  
  g.append('g')
    .attr('class', 'x-axis')
    .attr('transform', `translate(0,${chartHeight})`)
    .call(xAxis)
    .selectAll('text')
    .attr('fill', '#a0cfff')
    .attr('font-size', '12px')
  
  g.selectAll('.x-axis .domain, .x-axis .tick line')
    .attr('stroke', '#0a4a7a')
  
  // Y轴
  const yAxis = d3.axisLeft(yScale)
    .ticks(5)
    .tickSize(0)
    .tickPadding(10)
  
  g.append('g')
    .attr('class', 'y-axis')
    .call(yAxis)
    .selectAll('text')
    .attr('fill', '#a0cfff')
    .attr('font-size', '12px')
  
  g.selectAll('.y-axis .domain, .y-axis .tick line')
    .attr('stroke', '#0a4a7a')
  
  return { svg, g, update: () => {} }
}

// D3.js 折线图工具函数（支持 null 数据：仅对有值月份画线/点，空月份只显示刻度）
const createD3LineChart = (container, data, labels, options = {}) => {
  d3.select(container).selectAll('*').remove()
  
  const width = container.clientWidth || 400
  const height = container.clientHeight || 300
  const margin = { top: 20, right: 20, bottom: 40, left: 50 }
  const chartWidth = width - margin.left - margin.right
  const chartHeight = height - margin.top - margin.bottom
  
  const svg = d3.select(container)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
  
  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)
  
  // 颜色
  const colorScheme = options.colorScheme || colorSchemes.gold
  const lineColor = colorScheme[0]
  const areaColor = colorScheme[0]
  
  // X轴比例尺
  const xScale = d3.scaleBand()
    .domain(labels)
    .range([0, chartWidth])
    .padding(0.2)
  
  // Y轴比例尺
  const validDataForMax = data.filter(d => d != null && !isNaN(d))
  const yMax = options.yMax || (validDataForMax.length ? d3.max(validDataForMax) * 1.2 : 1)
  const yScale = d3.scaleLinear()
    .domain([0, yMax])
    .range([chartHeight, 0])
  
  // 添加网格线
  const yTicks = yScale.ticks(5)
  g.selectAll('.grid-line')
    .data(yTicks)
    .enter()
    .append('line')
    .attr('class', 'grid-line')
    .attr('x1', 0)
    .attr('x2', chartWidth)
    .attr('y1', d => yScale(d))
    .attr('y2', d => yScale(d))
    .attr('stroke', 'rgba(10, 74, 122, 0.3)')
    .attr('stroke-dasharray', '3,3')
    .attr('stroke-width', 1)
  
  // 创建平滑曲线
  const line = d3.line()
    .defined(d => d != null && !isNaN(d))
    .x((d, i) => xScale(labels[i]) + xScale.bandwidth() / 2)
    .y(d => yScale(d))
    .curve(d3.curveCardinal.tension(0.5))
  
  // 创建区域
  const area = d3.area()
    .defined(d => d != null && !isNaN(d))
    .x((d, i) => xScale(labels[i]) + xScale.bandwidth() / 2)
    .y0(chartHeight)
    .y1(d => yScale(d))
    .curve(d3.curveCardinal.tension(0.5))
  
  // 添加渐变
  const defs = svg.append('defs')
  const gradient = defs.append('linearGradient')
    .attr('id', 'area-gradient')
    .attr('x1', '0%')
    .attr('y1', '0%')
    .attr('x2', '0%')
    .attr('y2', '100%')
  
  gradient.append('stop')
    .attr('offset', '0%')
    .attr('stop-color', areaColor)
    .attr('stop-opacity', 0.4)
  gradient.append('stop')
    .attr('offset', '100%')
    .attr('stop-color', areaColor)
    .attr('stop-opacity', 0.05)
  
  // 添加区域
  g.append('path')
    .datum(data)
    .attr('class', 'area')
    .attr('d', area)
    .attr('fill', 'url(#area-gradient)')
    .attr('opacity', 0)
    .transition()
    .duration(1000)
    .attr('opacity', 1)
  
  // 添加折线
  const path = g.append('path')
    .datum(data)
    .attr('class', 'line')
    .attr('d', line)
    .attr('fill', 'none')
    .attr('stroke', lineColor)
    .attr('stroke-width', 3)
    .attr('stroke-linecap', 'round')
    .attr('stroke-linejoin', 'round')
  
  // 动画效果
  const totalLength = path.node().getTotalLength()
  path
    .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
    .attr('stroke-dashoffset', totalLength)
    .transition()
    .duration(1500)
    .ease(d3.easeLinear)
    .attr('stroke-dashoffset', 0)
  
  // 添加数据点
  const dots = g.selectAll('.dot')
    .data(data.map((d, i) => ({ value: d, label: labels[i], index: i })).filter(d => d.value != null && !isNaN(d.value)))
    .enter()
    .append('circle')
    .attr('class', 'dot')
    .attr('cx', d => xScale(d.label) + xScale.bandwidth() / 2)
    .attr('cy', chartHeight)
    .attr('r', 0)
    .attr('fill', lineColor)
    .attr('stroke', '#fff')
    .attr('stroke-width', 2)
  
  dots.transition()
    .duration(1000)
    .delay((d, i) => i * 100)
    .attr('cy', d => yScale(d.value))
    .attr('r', 5)
  
  // X轴
  const xAxis = d3.axisBottom(xScale)
    .tickSize(0)
    .tickPadding(10)
  
  g.append('g')
    .attr('class', 'x-axis')
    .attr('transform', `translate(0,${chartHeight})`)
    .call(xAxis)
    .selectAll('text')
    .attr('fill', '#a0cfff')
    .attr('font-size', '12px')
  
  g.selectAll('.x-axis .domain, .x-axis .tick line')
    .attr('stroke', '#0a4a7a')
  
  // Y轴
  const yAxis = d3.axisLeft(yScale)
    .ticks(5)
    .tickSize(0)
    .tickPadding(10)
  
  g.append('g')
    .attr('class', 'y-axis')
    .call(yAxis)
    .selectAll('text')
    .attr('fill', '#a0cfff')
    .attr('font-size', '12px')
  
  g.selectAll('.y-axis .domain, .y-axis .tick line')
    .attr('stroke', '#0a4a7a')
  
  // 添加交互效果
  dots.on('mouseover', function(event, d) {
    d3.select(this)
      .transition()
      .duration(200)
      .attr('r', 8)
      .attr('filter', 'drop-shadow(0 0 10px rgba(255, 215, 0, 0.8))')
  })
  .on('mouseout', function() {
    d3.select(this)
      .transition()
      .duration(200)
      .attr('r', 5)
      .attr('filter', null)
  })
  
  return { svg, g, update: () => {} }
}

// 初始化吨煤氯化钙消耗图表 - D3.js
const initCalciumChart = () => {
  const data = [157.99, 108.37, 114.11, 89.94, 168.44, 123.24]
  const labels = getLastWeekDates(6, true) // 上周6个工作日
  const chart = createD3BarChart(calciumChartRef.value, data, labels, {
    yMax: 180,
    colorScheme: colorSchemes.blue
  })
  d3ChartInstances.push(chart)
}

// D3.js 雷达图工具函数
const createD3RadarChart = (container, data, labels, maxValues, options = {}) => {
  d3.select(container).selectAll('*').remove()
  
  const width = container.clientWidth || 400
  const height = container.clientHeight || 300
  const margin = { top: 20, right: 20, bottom: 20, left: 20 }
  const chartWidth = width - margin.left - margin.right
  const chartHeight = height - margin.top - margin.bottom
  const radius = Math.min(chartWidth, chartHeight) / 2 - 20
  
  const svg = d3.select(container)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
  
  const g = svg.append('g')
    .attr('transform', `translate(${width / 2},${height / 2})`)
  
  const colorScheme = options.colorScheme || colorSchemes.cyan
  const angleSlice = (Math.PI * 2) / labels.length
  
  // 创建比例尺
  const rScale = d3.scaleLinear()
    .domain([0, d3.max(maxValues)])
    .range([0, radius])
  
  // 绘制网格圆
  const levels = 5
  for (let level = 1; level <= levels; level++) {
    const levelRadius = (radius / levels) * level
    g.append('circle')
      .attr('r', levelRadius)
      .attr('fill', level % 2 === 0 ? 'rgba(10, 74, 122, 0.1)' : 'rgba(10, 74, 122, 0.3)')
      .attr('stroke', '#0a4a7a')
      .attr('stroke-width', 1)
      .attr('opacity', 0)
      .transition()
      .duration(800)
      .delay(level * 100)
      .attr('opacity', 1)
  }
  
  // 绘制轴线
  labels.forEach((label, i) => {
    const angle = (i * angleSlice) - (Math.PI / 2)
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    
    g.append('line')
      .attr('x1', 0)
      .attr('y1', 0)
      .attr('x2', x)
      .attr('y2', y)
      .attr('stroke', '#0a4a7a')
      .attr('stroke-width', 1)
      .attr('opacity', 0.5)
    
    // 标签
    const labelX = Math.cos(angle) * (radius + 20)
    const labelY = Math.sin(angle) * (radius + 20)
    g.append('text')
      .attr('x', labelX)
      .attr('y', labelY)
      .attr('text-anchor', 'middle')
      .attr('fill', '#a0cfff')
      .attr('font-size', '12px')
      .text(label)
  })
  
  // 创建数据点
  const dataPoints = data.map((value, i) => {
    const angle = (i * angleSlice) - (Math.PI / 2)
    const r = rScale(value)
    return {
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
      value: value,
      label: labels[i]
    }
  })
  
  // 创建区域路径
  const areaGenerator = d3.lineRadial()
    .angle((d, i) => (i * angleSlice) - (Math.PI / 2))
    .radius((d) => rScale(d))
    .curve(d3.curveLinearClosed)
  
  // 添加渐变
  const defs = svg.append('defs')
  const gradient = defs.append('radialGradient')
    .attr('id', 'radar-gradient')
    .attr('cx', '50%')
    .attr('cy', '50%')
    .attr('r', '50%')
  
  gradient.append('stop')
    .attr('offset', '0%')
    .attr('stop-color', colorScheme[0])
    .attr('stop-opacity', 0.4)
  gradient.append('stop')
    .attr('offset', '100%')
    .attr('stop-color', colorScheme[colorScheme.length - 1])
    .attr('stop-opacity', 0.1)
  
  // 绘制区域
  const areaPath = g.append('path')
    .datum(data)
    .attr('class', 'radar-area')
    .attr('d', areaGenerator)
    .attr('fill', 'url(#radar-gradient)')
    .attr('stroke', colorScheme[0])
    .attr('stroke-width', 2)
    .attr('opacity', 0)
  
  areaPath.transition()
    .duration(1000)
    .attr('opacity', 1)
  
  // 绘制数据点
  const dots = g.selectAll('.radar-dot')
    .data(dataPoints)
    .enter()
    .append('circle')
    .attr('class', 'radar-dot')
    .attr('cx', 0)
    .attr('cy', 0)
    .attr('r', 0)
    .attr('fill', colorScheme[0])
    .attr('stroke', '#fff')
    .attr('stroke-width', 2)
  
  dots.transition()
    .duration(1000)
    .delay((d, i) => i * 100)
    .attr('cx', d => d.x)
    .attr('cy', d => d.y)
    .attr('r', 5)
  
  // 添加交互效果
  dots.on('mouseover', function(event, d) {
    d3.select(this)
      .transition()
      .duration(200)
      .attr('r', 8)
      .attr('filter', `drop-shadow(0 0 10px ${colorScheme[0]})`)
  })
  .on('mouseout', function() {
    d3.select(this)
      .transition()
      .duration(200)
      .attr('r', 5)
      .attr('filter', null)
  })
  
  return { svg, g, update: () => {} }
}

// 初始化雷达图 - D3.js
const initRadarChart = () => {
  const data = [-457.21, 101.31, 1119.83, 800, 120]
  const labels = ['人均入洗量', '吨煤加工', '利润', '成本', '效率']
  const maxValues = [1000, 200, 2000, 1000, 150]
  // 处理负值
  const normalizedData = data.map((d, i) => {
    if (d < 0) {
      return Math.abs(d) / maxValues[i]
    }
    return d / maxValues[i]
  })
  const normalizedMaxValues = maxValues.map(() => 1)
  
  const chart = createD3RadarChart(radarChartRef.value, normalizedData, labels, normalizedMaxValues, {
    colorScheme: colorSchemes.cyan
  })
  d3ChartInstances.push(chart)
}

// 初始化吨煤白药消耗图表 - D3.js
const initWhiteMedicineChart = () => {
  const data = [8.5, 9.77, 10.2, 9.1, 8.8]
  const labels = getLastWeekDates(5, true) // 上周5个工作日
  const chart = createD3LineChart(whiteMedicineChartRef.value, data, labels, {
    yMax: 14,
    colorScheme: colorSchemes.gold
  })
  d3ChartInstances.push(chart)
}

// 初始化吨煤介耗图表 - D3.js（当前 12 个月数据，3-12 月可为空）
const initMediumChart = () => {
  // 前两个月有数据，后面月份暂时为空（null），方便后续逐月补充
  const data = [2.8, 3.32, null, null, null, null, null, null, null, null, null, null]
  const labels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
  const chart = createD3LineChart(mediumChartRef.value, data, labels, {
    yMax: 3.5,
    colorScheme: colorSchemes.purple
  })
  d3ChartInstances.push(chart)
}

// 初始化物资消耗图表 - D3.js
const initMaterialChart = () => {
  const data = [0.803, 3.3746, 1.0849, 20.2155, 8.6157]
  const labels = getLastWeekDates(5, true) // 上周5个工作日
  // 确保使用绿色色系
  const chart = createD3BarChart(materialChartRef.value, data, labels, {
    yMax: 25,
    colorScheme: colorSchemes.green
  })
  d3ChartInstances.push(chart)
}

// 初始化水耗图表 - D3.js
const initWaterChart = () => {
  const data = [0.67, 0.6, 0.6, 0.68, 0.59, 0.63]
  const labels = getLastWeekDates(6, true) // 上周6个工作日
  const chart = createD3SegmentedBarChart(waterChartRef.value, data, labels, {
    yMax: 0.7,
    colorScheme: colorSchemes.cyan,
    segments: 4 // 每个柱子分成4节
  })
  d3ChartInstances.push(chart)
}

// 初始化电耗图表 - D3.js
const initElectricityChart = () => {
  const data = [8.37, 9.69, 8.03, 7.41, 8.59]
  const labels = getLastWeekDates(5, true) // 上周5个工作日
  const chart = createD3SegmentedBarChart(electricityChartRef.value, data, labels, {
    yMax: 10,
    colorScheme: colorSchemes.green,
    segments: 4 // 每个柱子分成4节
  })
  d3ChartInstances.push(chart)
}

// 初始化吨煤油耗图表 - D3.js
const initOilChart = () => {
  const data = [0.06, 0.08, 0.07, 0.075, 0.065]
  const labels = getLastWeekDates(5, true) // 上周5个工作日
  const chart = createD3LineChart(oilChartRef.value, data, labels, {
    yMax: 0.1,
    colorScheme: colorSchemes.rainbow
  })
  d3ChartInstances.push(chart)
}

// 窗口大小改变时重新调整图表
const handleResize = () => {
  chartInstances.forEach(chart => {
    chart?.resize()
  })
  // D3.js 图表需要重新绘制
  d3ChartInstances.forEach(chart => {
    if (chart.update) {
      chart.update()
    }
  })
}

onMounted(() => {
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
  
  // 初始化当前摄像头的萤石云播放（当前仅使用一个摄像头）
  initEzPlayer()
  
  // 延迟初始化图表，确保DOM已渲染
  setTimeout(() => {
    initCalciumChart()
    initRadarChart()
    initWhiteMedicineChart()
    initMediumChart()
    initMaterialChart()
    initWaterChart()
    initElectricityChart()
    initOilChart()
  }, 100)
  
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
  if (cameraTimer) {
    clearInterval(cameraTimer)
  }
  // 销毁萤石云播放器
  if (ezPlayer) {
    try {
      ezPlayer.stop && ezPlayer.stop()
      ezPlayer.destroy && ezPlayer.destroy()
    } catch (e) {
      console.error('卸载时销毁 EZUIKit 播放器失败', e)
    }
    ezPlayer = null
  }
  window.removeEventListener('resize', handleResize)
  chartInstances.forEach(chart => {
    chart?.dispose()
  })
  chartInstances = []
  // 清理 D3.js 图表
  d3ChartInstances.forEach(chart => {
    if (chart.svg) {
      chart.svg.remove()
    }
  })
  d3ChartInstances = []
})
</script>

<style scoped lang="less">
.bigscreen-container {
  width: 100%;
  height: 100vh;
  background: #00065b url(@/assets/imgs/bigscreen/bg.jpg) no-repeat;
  background-size: 100% 100%;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
  font-family: '微软雅黑', 'Microsoft YaHei', sans-serif;
  color: #fff;
  position: relative;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  margin-bottom: 20px;
  
  .header-left,
  .header-right {
    display: flex;
    align-items: center;
    margin-right: 15px;
    margin-top: 5px;

    
    .header-decor-left,
    .header-decor-right {
      width: 60px;
      height: 60px;
      opacity: 0.8;
    }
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
    
    svg {
      width: 16px;
      height: 16px;
    }
    
    &:hover {
      background: rgba(1, 202, 217, 0.2);
      border-color: rgba(1, 202, 217, 0.6);
      box-shadow: 0 4px 15px rgba(0, 242, 254, 0.4);
      transform: translateY(-2px);
    }
    
    &:active {
      transform: translateY(0);
    }
  }
  
  .datetime {
    font-size: 18px;
    color: #00f2fe;
    font-weight: 500;
    display: flex;
    align-items: center;
    margin-left: 28px;
  }
  
  .title-wrapper {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    
    .title-bg {
      position: absolute;
      width: 100%;
      height: 100%;
      object-fit: contain;
      opacity: 0.3;
    }
    
    .title {
      position: relative;
      font-size: 26px;
      font-weight: bold;
      letter-spacing: 12px;
      color: #fff;
      text-shadow: 0 0 20px rgba(0, 242, 254, 0.8), 0 0 40px rgba(0, 242, 254, 0.4);
      white-space: nowrap;
      z-index: 1;
    }
  }
}

.charts-section {
  display: flex;
  gap: 15px;
  height: calc(100vh - 110px);
  width: calc(100vw - 80px);;
  
  .left-charts {
    flex: 0 0 24%;
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-left: 20px;
  }
  
  .middle-camera {
    flex: 0 0 50%;
    display: flex;
    flex-direction: column;
    gap: 15px;
    
    .camera-box {
      flex: 1;
      min-height: 0;
    }
    
    .chart-box-water-electricity {
      flex: 0 0 auto;
      min-height: 0;
      // 与左侧底部图表对齐：左侧3个图表，每个高度 = (总高度 - 2*gap) / 3
      // 总高度是 calc(100vh - 150px)，gap 是 15px
      height: calc(((100vh - 150px) - 15px * 2) / 3);
    }
  }
  
  .kpi-section {
    display: flex;
    gap: 10px;
    height: 70px;
    
    .kpi-card {
      flex: 1;
      min-width: 0;
      background: rgba(1, 202, 217, 0.1);
      border: 1px solid rgba(1, 202, 217, 0.3);
      border-radius: 4px;
      padding: 8px 12px;
      position: relative;
      overflow: hidden;
      transition: all 0.3s;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
      display: flex;
      align-items: center;
      
      .kpi-bg {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0.2;
        z-index: 0;
      }
      
      .kpi-content {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        
        // 当没有图标时，文字居中显示
        &:has(.kpi-text-wrapper:only-child) {
          justify-content: center;
          
          .kpi-text-wrapper {
            align-items: center;
            text-align: center;
          }
        }
      }
      
      .kpi-icon-wrapper {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: transparent;
        
        :deep(svg) {
          width: 46px;
          height: 46px;
          background: transparent;
          
          path {
            transition: fill 0.3s;
          }
        }
      }
      
      .kpi-text-wrapper {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
      }
      
      .kpi-label {
        position: relative;
        z-index: 1;
        font-size: 11px;
        color: #a0cfff;
        line-height: 1.2;
      }
      
      .kpi-value {
        position: relative;
        z-index: 1;
        font-size: 18px;
        font-weight: bold;
        color: #00f2fe;
        line-height: 1.2;
        margin-bottom: 4px;
        text-shadow: 0 0 10px rgba(0, 242, 254, 0.5);
        white-space: nowrap;
        
        .kpi-unit {
          font-size: 11px;
          font-weight: normal;
          margin-left: 4px;
          color: #a0cfff;
        }
      }
      
      .kpi-border-top,
      .kpi-border-bottom {
        position: absolute;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, transparent, rgba(1, 202, 217, 0.5), transparent);
        z-index: 1;
      }
      
      .kpi-border-top {
        top: 0;
      }
      
      .kpi-border-bottom {
        bottom: 0;
      }
      
      &:hover {
        border-color: rgba(1, 202, 217, 0.6);
        box-shadow: 0 4px 25px rgba(1, 202, 217, 0.4);
        transform: translateY(-3px);
      }
      
      // 本月计划收入 - 蓝色主题（与SVG图标颜色匹配 #0093FB）
      &.kpi-card-0 {
        background: linear-gradient(135deg, rgba(0, 147, 251, 0.15), rgba(0, 147, 251, 0.1));
        border-color: rgba(0, 147, 251, 0.4);
        
        .kpi-value {
          color: #0093FB;
          text-shadow: 0 0 10px rgba(0, 147, 251, 0.6);
        }
        
        .kpi-icon-wrapper :deep(svg path) {
          fill: #0093FB;
        }
        
        .kpi-border-top,
        .kpi-border-bottom {
          background: linear-gradient(90deg, transparent, rgba(0, 147, 251, 0.6), transparent);
        }
        
        &:hover {
          border-color: rgba(0, 147, 251, 0.7);
          box-shadow: 0 4px 25px rgba(0, 147, 251, 0.5);
        }
      }
      
      // 本月计划利润 - 绿色主题
      &.kpi-card-1 {
        background: linear-gradient(135deg, rgba(0, 255, 127, 0.15), rgba(46, 213, 115, 0.1));
        border-color: rgba(0, 255, 127, 0.4);
        
        .kpi-value {
          color: #00ff7f;
          text-shadow: 0 0 10px rgba(0, 255, 127, 0.6);
        }
        
        .kpi-icon-wrapper :deep(svg path.icon-content) {
          fill: #00ff7f;
        }
        
        .kpi-icon-wrapper :deep(svg path.icon-bg) {
          fill: transparent;
        }
        
        .kpi-border-top,
        .kpi-border-bottom {
          background: linear-gradient(90deg, transparent, rgba(0, 255, 127, 0.6), transparent);
        }
        
        &:hover {
          border-color: rgba(0, 255, 127, 0.7);
          box-shadow: 0 4px 25px rgba(0, 255, 127, 0.5);
        }
      }
      
      // 本月成本 - 橙色主题
      &.kpi-card-2 {
        background: linear-gradient(135deg, rgba(255, 165, 0, 0.15), rgba(255, 140, 0, 0.1));
        border-color: rgba(255, 165, 0, 0.4);
        
        .kpi-value {
          color: #ffa500;
          text-shadow: 0 0 10px rgba(255, 165, 0, 0.6);
        }
        
        .kpi-icon-wrapper :deep(svg path.icon-content) {
          fill: #faad14;
        }
        
        .kpi-icon-wrapper :deep(svg path.icon-buildings) {
          transform: scale(0.85);
          transform-origin: center;
        }
        
        .kpi-border-top,
        .kpi-border-bottom {
          background: linear-gradient(90deg, transparent, rgba(255, 165, 0, 0.6), transparent);
        }
        
        &:hover {
          border-color: rgba(255, 165, 0, 0.7);
          box-shadow: 0 4px 25px rgba(255, 165, 0, 0.5);
        }
      }
      
      // 本月利润 - 紫色主题
      &.kpi-card-3 {
        background: linear-gradient(135deg, rgba(138, 43, 226, 0.15), rgba(147, 51, 234, 0.1));
        border-color: rgba(138, 43, 226, 0.4);
        
        .kpi-value {
          color: #8a2be2;
          text-shadow: 0 0 10px rgba(138, 43, 226, 0.6);
        }
        
        .kpi-icon-wrapper :deep(svg path.icon-content) {
          fill: #8a2be2;
        }
        
        .kpi-border-top,
        .kpi-border-bottom {
          background: linear-gradient(90deg, transparent, rgba(138, 43, 226, 0.6), transparent);
        }
        
        &:hover {
          border-color: rgba(138, 43, 226, 0.7);
          box-shadow: 0 4px 25px rgba(138, 43, 226, 0.5);
        }
      }
    }
  }
  
  .right-charts {
    flex: 0 0 24%;
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-right: 20px;
  }
  
  .chart-box {
    background: rgba(1, 202, 217, 0.05);
    // border: 1px solid rgba(135, 206, 250, 0.6);
    border-radius: 0;
    padding: 10px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    flex: 1;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    background: url(@/assets/imgs/bigscreen/pleft1middt.png) no-repeat;
    background-size: 100% 100%;
    background-position: top center;
    
    // 左侧图表 - 顶部
    &.chart-box-left-top {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
        z-index: 0;
      }
      
      .box-bg-middle {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
        background-size: 100% auto;
        z-index: 0;
      }
      
      .box-bg-bottom {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        background-size: 100% 100%;
        background-position: bottom center;
        z-index: 0;
      }
    }
    
    // 左侧图表 - 中间
    &.chart-box-left-mid {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
       
        z-index: 0;
      }
      
      .box-bg-middle {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
        background-size: 100% auto;
        z-index: 0;
      }
      
      .box-bg-bottom {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        background-size: 100% 100%;
        background-position: bottom center;
        z-index: 0;
      }
    }
    
    // 左侧图表 - 底部
    &.chart-box-left-bot {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
        z-index: 0;
      }
      
      .box-bg-middle {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
        z-index: 0;
      }
      
      .box-bg-bottom {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        z-index: 0;
      }
    }
    
    // 右侧图表 - 顶部
    &.chart-box-right-top {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top-right {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
       
        z-index: 0;
      }
      
      .box-bg-middle-right {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
       
        z-index: 0;
      }
      
      .box-bg-bottom-right {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        
        z-index: 0;
      }
    }
    
    // 右侧图表 - 中间
    &.chart-box-right-mid,
    &.chart-box-right-mid2 {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top-right {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
        
        z-index: 0;
      }
      
      .box-bg-middle-right {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
        
        z-index: 0;
      }
      
      .box-bg-bottom-right {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        
        z-index: 0;
      }
    }
    
    // 水耗/电耗图表（中间区域）
    &.chart-box-water-electricity {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top-right {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
        z-index: 0;
      }
      
      .box-bg-middle-right {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
        z-index: 0;
      }
      
      .box-bg-bottom-right {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        z-index: 0;
      }
    }
    
    // 右侧图表 - 底部
    &.chart-box-right-bot {
      .chart-title-wrapper {
        margin-top: -5px;
      }
      
      .box-bg-top-right {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 60px;
       
        z-index: 0;
      }
      
      .box-bg-middle-right {
        position: absolute;
        top: 60px;
        left: 0;
        right: 0;
        bottom: 60px;
        
        z-index: 0;
      }
      
      .box-bg-bottom-right {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 60px;
        
        z-index: 0;
      }
    }
    
    .chart-title-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 10px;
      position: relative;
      z-index: 1;
      
      .title-left-icon,
      .title-right-icon {
        width: 20px;
        height: 20px;
        opacity: 0.8;
      }
      
      .chart-title {
        font-size: 14px;
        color: #00f2fe;
        font-weight: 500;
        text-shadow: 0 0 10px rgba(0, 242, 254, 0.5);
      }
    }
    
    .chart {
      flex: 1;
      min-height: 0;
      width: 100%;
      position: relative;
      z-index: 1;
    }
    
    .dual-chart {
      flex: 1;
      display: flex;
      gap: 10px;
      position: relative;
      z-index: 1;
      
      .sub-chart {
        flex: 1;
        display: flex;
        flex-direction: column;
        
        .sub-title {
          font-size: 12px;
          color: #a0cfff;
          margin-bottom: 5px;
          text-align: center;
        }
        
        .chart-small {
          flex: 1;
          min-height: 0;
        }
      }
    }
  }
  
  // 摄像头区域样式
  .camera-box {
    background: rgba(1, 202, 217, 0.05);
    border: 1px solid rgba(135, 206, 250, 0.6);
    border-radius: 0;
    
    .chart-title-wrapper {
      margin-top: -5px;
    }
    padding: 10px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    
    .box-bg-top-middle {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 60px;
    //   background: url(@/assets/imgs/bigscreen/amiddboxttop.png) no-repeat;
    //   background-size: 100% 100%;
    //   background-position: top center;
      z-index: 0;
    }
    
    .box-bg-middle-middle {
      position: absolute;
      top: 60px;
      left: 0;
      right: 0;
      bottom: 60px;
    //   background: url(@/assets/imgs/bigscreen/amiddboxtbott1.png) repeat-y;
    //   background-size: 100% auto;
      z-index: 0;
    }
    
    .box-bg-bottom-middle {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 60px;
    //   background: url(@/assets/imgs/bigscreen/amiddboxtbott2.png) no-repeat;
    //   background-size: 100% 100%;
    //   background-position: bottom center;
      z-index: 0;
    }
    
    .chart-title-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 10px;
      padding: 5px 0;
      position: relative;
      z-index: 1;
      
      .title-left-icon,
      .title-right-icon {
        width: 20px;
        height: 20px;
        opacity: 0.8;
      }
      
      .chart-title {
        font-size: 14px;
        color: #00f2fe;
        margin: 0 10px;
        font-weight: 500;
        text-shadow: 0 0 10px rgba(0, 242, 254, 0.5);
      }
    }
    
    .camera-container {
      flex: 1;
      position: relative;
      overflow: hidden;
      border-radius: 4px;
      z-index: 1;
      
      .camera-slider {
        display: flex;
        width: 100%;
        height: 100%;
        transition: transform 0.5s ease-in-out;
        
        .camera-item {
          flex: 0 0 100%;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          
          .camera-video-wrapper {
            flex: 1;
            position: relative;
            background: rgba(0, 0, 0, 0.5);
            border-radius: 4px;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            
            .camera-image,
            .camera-video {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }
            
            .camera-placeholder {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              color: #a0cfff;
              
              .camera-icon {
                width: 80px;
                height: 80px;
                opacity: 0.5;
                margin-bottom: 10px;
              }
              
              .camera-name {
                font-size: 16px;
                color: #00f2fe;
              }
            }
          }
          
          .camera-info {
            padding: 10px;
            background: rgba(0, 0, 0, 0.3);
            display: flex;
            justify-content: space-between;
            align-items: center;
            
            .camera-label {
              font-size: 14px;
              color: #fff;
              font-weight: 500;
            }
            
            .camera-status {
              display: flex;
              align-items: center;
              gap: 5px;
              font-size: 12px;
              
              .status-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #00ff00;
                box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
              }
              
              &.online {
                color: #00ff00;
                
                .status-dot {
                  background: #00ff00;
                  box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
                }
              }
              
              &.offline {
                color: #ff4444;
                
                .status-dot {
                  background: #ff4444;
                  box-shadow: 0 0 10px rgba(255, 68, 68, 0.5);
                }
              }
            }
          }
        }
      }
      
      .camera-indicators {
        position: absolute;
        bottom: 60px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 8px;
        z-index: 10;
        
        .indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.3);
          cursor: pointer;
          transition: all 0.3s;
          
          &.active {
            background: #00f2fe;
            box-shadow: 0 0 10px rgba(0, 242, 254, 0.8);
            width: 20px;
            border-radius: 4px;
          }
        }
      }
      
      .camera-list-panel {
        position: absolute;
        right: 10px;
        top: 10px;
        background: rgba(0, 0, 0, 0.7);
        border: 1px solid rgba(1, 202, 217, 0.3);
        border-radius: 4px;
        padding: 10px;
        min-width: 150px;
        z-index: 10;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
        
        .camera-list-title {
          font-size: 12px;
          color: #00f2fe;
          margin-bottom: 8px;
          text-align: center;
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(1, 202, 217, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          
          .hot-icon {
            width: 14px;
            height: 14px;
          }
        }
        
        .camera-list-items {
          display: flex;
          flex-direction: column;
          gap: 5px;
          
          .camera-list-item {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 5px 8px;
            border-radius: 4px;
            cursor: pointer;
            transition: all 0.3s;
            font-size: 12px;
            color: #a0cfff;
            position: relative;
            
            .list-item-icon {
              width: 16px;
              height: 16px;
              opacity: 0.6;
            }
            
            .active-icon {
              position: absolute;
              right: 5px;
              width: 12px;
              height: 12px;
            }
            
            &:hover {
              background: rgba(1, 202, 217, 0.2);
              color: #00f2fe;
            }
            
            &.active {
              background: rgba(1, 202, 217, 0.3);
              color: #00f2fe;
              border: 1px solid rgba(1, 202, 217, 0.5);
              
              .list-item-icon {
                opacity: 1;
              }
            }
          }
        }
      }
    }
  }
}
</style>