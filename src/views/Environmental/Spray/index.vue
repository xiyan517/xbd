<template>
  <div ref="containerRef" class="container">
    <!-- 返回按钮 -->
    <div class="header-right">
      <button class="back-btn" @click="handleBack">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 12L6 8L10 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>返回</span>
      </button>
    </div>
    <div class="overlay1">

      <!-- <h1>干雾除尘系统<img
src="/src/assets/svgs/menu/icon_空压机.svg" alt="SVG Icon" width="20" height="20"
          style=' color: #ff4500;margin-bottom:-5px;' /><label style="font-size:medium;color: #5e8ecc;">空压站检测</label>
      </h1> -->

    </div>
    <div class="overlay2">
      <div class="tit">设备状态</div>
      <div class="info">
        <div class="boxnav" ref="chartRef" style="height:200px;width: 400px;">

        </div>
      </div>

    </div>
    <div class="overlay3">
      <div class="tit">耗电量</div>
      <div class="info">
        <div class="boxnav" ref="chartRef2" style="height:200px;width: 400px;">

        </div>
      </div>

    </div>
    <div class="overlay4">
      <div class="tit">用气量</div>
      <div class="info">
        <div class="boxnav" ref="chartRef3" style="height:200px;width: 400px;">

        </div>
      </div>

    </div>
    <!-- <div class="overlay5">      
      <label style="font-size:medium;color: #5e8ecc;">2024/12/6 17:00:12</label>
    </div> -->
    <div class="overlay6">
      <div class="tit">实时检测</div>
      <div class="info">
        <div class="boxnav" ref="chartRef4" style="height:200px;width: 400px;">

        </div>
      </div>

    </div>
    <div class="overlay7">
      <div class="tit">设备提醒</div>
      <div class="info">
        <div class="boxnav" ref="chartRef5" style="height:200px;width: 400px;">

        </div>
      </div>

    </div>
    <div class="overlay8">
      <div class="tit">累计电费</div>
      <div
class="boxnav"
        style="height:200px;width: 400px;display: flex;justify-content: center;align-items: center;margin-left: 50px;">

        <div class="transparent-block1" style="background-color: rgba(255, 255, 255, 0)">
          <div class="water-quality-item odd"></div>
          <div class="water-quality-item odd">电费信息</div>
          <div class="water-quality-item even">设备1</div>
          <div class="water-quality-item even">1117.56</div>
          <div class="water-quality-item odd">设备2</div>
          <div class="water-quality-item odd">3111</div>
          <div class="water-quality-item even">设备3:</div>
          <div class="water-quality-item even">12.1</div>
          <div class="water-quality-item odd">设备4</div>
          <div class="water-quality-item odd">880</div>

        </div>

      </div>

    </div>
    <div class="overlay9">
      <div class="tit">空压机1#</div>
      <div class="boxnav" style="height:120px;width: 150px;display: flex;justify-content: center;align-items: center;">

        <div class="transparent-block1" style="background-color: rgba(18, 35, 121, 0)">
          <div class="water-quality-item odd" style="background-color: rgba(18, 35, 121, 0)"></div>
          <div class="water-quality-item odd" style="font-size:8px">电压：22v</div>
          <div class="water-quality-item odd" style="font-size:6px">电流：18A</div>
          <div class="water-quality-item odd" style="font-size:4px">温度：40℃</div>

        </div>

      </div>

    </div>
  </div>
</template>

<script lang="ts" setup>
import { duration } from "moment";
import * as THREE from "three";
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import * as echarts from 'echarts';
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js';
import { useRouter } from 'vue-router';
import { onUnmounted } from 'vue';

const router = useRouter();

// 返回按钮处理
const handleBack = () => {
  router.back();
};


//gui
let eventObj = {
  FullScreen: function () {
    document.body.requestFullscreen()

  },
  ExitFullscreen: function () {
    document.exitFullscreen()

  }
  // 添加相机位置控制

};
//gui
//const gui = new GUI();

// gui.add(eventObj, 'FullScreen');
// gui.add(eventObj, 'ExitFullscreen');
//调整相机位置


//echartjs 图表
const chartRef = ref(null);

const initeChart = () => {
  const dataList_1 = [
    { value: 3, name: '离线\n检测\n(3)' }, // 使用 \n 强制换行
    { value: 7, name: '正常\n检测\n(7)' },
    { value: 5, name: '故障\n检测\n(5)' }
  ];

  const chartDom = chartRef.value;
  const myChart = echarts.init(chartDom);

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c}' // 鼠标悬停时显示完整名称
    },


    series: [
      {
        name: 'Nightingale Chart',
        type: 'pie',
        radius: [8, 80],
        center: ['50%', '50%'],
        roseType: 'area',
        itemStyle: {
          borderRadius: 8
        },
        label: {
          show: true,
          position: 'outside', // 将标签移到外部
          formatter: '{b}', // 显示名称
          color: '#FFFFFF'
        },
        labelLine: {
          show: true, // 显示标签的引导线
          length: 10,
          length2: 10,
          lineStyle: {
            color: '#FFFFFF'
          }
        },
        data: dataList_1
      }
    ],
    textStyle: {
      color: '#FFFFFF'
    }
  };

  myChart.setOption(option);


};

const chartRef2 = ref(null);
const initeChart2 = () => {
  const chartDom = chartRef2.value;
  const myChart = echarts.init(chartDom);

  const option = {
    backgroundColor: 'transparent', // 设置背景颜色为透明
    xAxis: {
      type: 'category',
      data: ['设备1', '设备2', '设备3'],
      axisLine: {
        lineStyle: {
          color: '#FFFFFF' // x轴线颜色改为白色
        }
      },
      axisLabel: {
        color: '#FFFFFF' // x轴标签颜色改为白色
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: '#FFFFFF' // y轴线颜色改为白色
        }
      },
      axisLabel: {
        color: '#FFFFFF' // y轴标签颜色改为白色
      },
      splitLine: {
        show: false // 隐藏数值横线
      }
    },
    series: [
      {
        data: [30, 30, 30],
        type: 'bar',
        barWidth: '30%', // 设置柱状图宽度为 20%
        itemStyle: {
          color: '#90EE90', // 设置柱状图颜色为浅绿色
          borderRadius: [10, 10, 0, 0] // 设置柱状图顶部为圆角 (10px)
        },
        label: {
          show: true, // 显示顶部数值
          position: 'top',
          color: '#FFFFFF', // 数值颜色为白色
          fontWeight: 'bold',
          fontSize: 12,
          formatter: (params) => `${params.value}` // 将数值格式化为 '30dB'
        }
      }
    ]
  };

  myChart.setOption(option);


};

const chartRef3 = ref(null);

const initeChart3 = () => {
  const chartDom = chartRef3.value;
  const myChart = echarts.init(chartDom);


  const option = {
    grid: {
      top: '10%',  // 上间距
      left: '5%',  // 左间距
      right: '2%',  // 右间距
      bottom: '10%',  // 下间距
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: ['设备1', '设备2', '设备3'],
      axisLine: {
        show: true,
        lineStyle: {
          color: 'rgba(255, 255, 255, 0.5)' // x轴线颜色改为浅白色
        }
      },
      axisLabel: {
        color: 'rgba(255, 255, 255, 0.7)' // x轴标签颜色改为浅白色
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        show: true,
        lineStyle: {
          color: 'rgba(255, 255, 255, 0.5)' // y轴线颜色改为浅白色
        }
      },
      axisLabel: {
        color: 'rgba(255, 255, 255, 0.7)' // y轴标签颜色改为浅白色
      },
      splitLine: {
        show: true,
        lineStyle: {
          type: 'dashed', // 设置刻度线为虚线
          color: 'rgba(255, 255, 255, 0.2)' // 虚线颜色改为浅灰色
        }
      }
    },
    series: [
      {
        data: [28, 15, 55],
        type: 'line',
        areaStyle: {
          opacity: 0.3 // 曲线背景半透明
        },
        lineStyle: {
          width: 4,    // 曲线加粗
          color: '#00B5E2'  // 设置曲线的颜色为橙色（可以根据需求调整）
        },
        smooth: true, // 保持平滑曲线
      }
    ]
  };



  myChart.setOption(option);


};

const chartRef4 = ref(null);

const initeChart4 = () => {
  const chartDom = chartRef4.value;
  const myChart = echarts.init(chartDom);

  // 设置颜色等级
  const getColorByValue = (value) => {
    if (value <= 35) {
      return '#8BDE4A'; // 优 - 绿色
    } else if (value <= 75) {
      return '#FFEC40'; // 良 - 黄色
    } else if (value <= 115) {
      return '#FF7E00'; // 轻度污染 - 橙色
    } else if (value <= 150) {
      return '#FF3E00'; // 中度污染 - 红色
    } else if (value <= 250) {
      return '#E50000'; // 重度污染 - 深红色
    } else {
      return '#B70000'; // 严重污染 - 深紫色
    }
  };

  const option = {
    series: [
      {
        type: 'gauge',
        center: ['50%', '70%'], // 调整仪表盘的位置
        radius: '80%', // 调整仪表盘的半径
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 500, // 修改最大值为 500
        splitNumber: 5, // 划分 5 个区间（0, 100, 200, 300, 400, 500）
        itemStyle: {
          color: '#FFAB91'
        },
        progress: {
          show: true,
          width: 15 // 调整进度条的宽度
        },
        pointer: {
          show: false
        },
        axisLine: {
          lineStyle: {
            width: 15 // 调整仪表盘的线宽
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
          fontSize: 10 // 调整刻度数字字体大小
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
          offsetCenter: [0, '-20%'], // 调整数值显示的位置
          fontSize: 20, // 调整数值字体大小
          fontWeight: 'bolder',
          formatter: '{value}', // 修改显示单位为 PM2.5
          color: 'inherit'
        },
        data: [
          {
            value: 20 // 设置初始值为 20
          }
        ]
      },
      {
        type: 'gauge',
        center: ['50%', '70%'], // 调整第二个仪表盘的位置
        radius: '80%', // 与第一个仪表盘保持一致的尺寸
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 500, // 修改最大值为 500
        itemStyle: {
          color: '#FD7347'
        },
        progress: {
          show: true,
          width: 5 // 调整外层进度条的宽度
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
            value: 20 // 设置初始值为 20
          }
        ]
      }
    ]
  };






  // 定时更新数据
  setInterval(function () {
    const random = +(Math.random() * 500).toFixed(2); // 随机生成 0 到 500 之间的数值
    myChart.setOption({
      series: [
        {
          itemStyle: {
            color: getColorByValue(random) // 根据 PM2.5 值设置颜色
          },
          data: [{ value: random }]
        },
        {
          itemStyle: {
            color: getColorByValue(random) // 根据 PM2.5 值设置颜色
          },
          data: [{ value: random }]
        }
      ]
    });
  }, 2000);

  myChart.setOption(option);


};

const chartRef5 = ref(null);

const initeChart5 = () => {
  const chartDom = chartRef5.value;
  const myChart = echarts.init(chartDom);


  const option = {
    grid: {
      top: '10%',  // 上间距
      left: '5%',  // 左间距
      right: '2%',  // 右间距
      bottom: '10%',  // 下间距
    },
    xAxis: {
      type: 'category',
      data: ['设备1', '设备2', '设备3']
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        data: [
          120,
          {
            value: 200,
            itemStyle: {
              color: '#a90000'
            }
          },
          150,
          80
        ],
        type: 'bar'
      }
    ]
  };



  myChart.setOption(option);


};
//3d图像模型

const containerRef = ref<HTMLDivElement>();

// 场景
const scene = new THREE.Scene();



// 相机
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 10000);
camera.position.set(-20, 100, 500);  // 将相机位置设置得更远，以确保能够看到模型
camera.lookAt(0, 0, 0);  // 设置相机朝向模型中心

// gui.add(camera.position, 'x',-50,1000);
// gui.add(camera.position, 'y',-50,1000);
// gui.add(camera.position, 'z',-50,1000);

// 将渲染器添加到 container 中
onMounted(() => {
  initeChart();
  initeChart2();
  initeChart3();
  initeChart4();
  initeChart5();

  // 渲染器
  let renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  // 将渲染器添加到 container 中
  containerRef.value?.appendChild(renderer.domElement);
  
  // 窗口大小变化时更新渲染器和相机
  const handleResize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };
  window.addEventListener('resize', handleResize);
  
  // 组件卸载时清理
  onUnmounted(() => {
    window.removeEventListener('resize', handleResize);
    if (renderer) {
      renderer.dispose();
    }
  });
  // 创建世界坐标系（右手坐标系）
  // const axes = new THREE.AxesHelper(20);
  // scene.add(axes);
  // 设置场景背景颜色
  scene.background = new THREE.Color(0x071224); // 十六进制颜色值

  //scene.color = 0x071224;

  // //创建星空背景
  // let url = '/src/assets/imgs/sky/nz.jpg';
  // //纹理
  // let envTexture = new THREE.TextureLoader().load(url);
  // envTexture.mapping = THREE.EqurectangularReflectionMapping;
  // scene.background = envTexture;
  // scene.environment = envTexture;

  function render() {
    requestAnimationFrame(render);
    renderer.render(scene, camera);
  }
  render();

  //添加灯光
  let light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(0, 0, 5);
  scene.add(light);

  let light2 = new THREE.AmbientLight(0xffffff, 0.5);
  light2.position.set(0, 0, -5);
  scene.add(light2);

  let light3 = new THREE.PointLight(0xffffff, 0.5);
  light3.position.set(-1, 1, 1);
  scene.add(light3);

  //加载模型
  let loader = new GLTFLoader();
  loader.load('/staticmodel/空压机26.glb', function (gltf) {
    gltf.scene.scale.set(0.2, 0.2, 0.2);
    //gltf.scene.scale.set(5, 5, 5);

    // 加载纹理，假设是流动的水纹理
    const texture = new THREE.TextureLoader().load('/src/assets/imgs/red_line.png');  // 纹理
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; // 纹理重复
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    // 创建新的材质
    const pipeMaterial = new THREE.MeshStandardMaterial({
      map: texture,  // 使用流动纹理
      // emissive: 0x00ffff,  // 发光效果，模拟流动的光感
      // emissiveIntensity: 1.5,  // 发光强度，增强流动的效果
    });
    // 遍历模型，找到管道并应用流动纹理材质
    gltf.scene.traverse((object) => {
      if (object.name.includes("管道1") || object.name.includes("管道1")) {
        object.material = pipeMaterial; // 应用材质
      }

    });
    // 设置模型的初始旋转
    gltf.scene.rotation.x = Math.PI / 6;  // 旋转45°沿X轴
    gltf.scene.rotation.y = Math.PI / 4;  // 旋转45°沿X轴

    // 创建一个基础材质
    //  const pipeMaterial = new THREE.MeshStandardMaterial({
    //     color: new THREE.Color(0x00ffff),  // 初始颜色
    //     emissive: 0x00ffff,  // 发光效果，模拟流水效果
    //     emissiveIntensity: 1.5
    //   });

    // 遍历模型，找到管道并应用材质
    // gltf.scene.traverse((object) => {
    //   if (object.isMesh && object.name === '平面') {
    //     object.material = pipeMaterial;  // 应用材质
    //   }
    //   object.material = pipeMaterial;  // 应用材质
    // });

    scene.add(gltf.scene);
    // 动画：改变颜色模拟流动效果
    function animateFlow() {
      // 改变颜色的值模拟流动
      const color = pipeMaterial.color;
      const time = Date.now() * 0.01;  // 基于时间的流动效果

      // 使用sin函数来实现颜色的变化，模拟流动感
      const r = Math.sin(time + 0) * 0.5 + 0.5;  // 红色通道
      const g = Math.sin(time + 2) * 0.5 + 0.5;  // 绿色通道
      const b = Math.sin(time + 4) * 0.5 + 0.5;  // 蓝色通道

      // 设置新的颜色
      color.setRGB(r, g, b);

      // 重复动画
      requestAnimationFrame(animateFlow);
    }

    // 启动流动效果
    animateFlow();

    // window.addEventListener("mousemove", (e) => {
    //   let x = (e.clientX / window.innerWidth) * 2 - 1;
    //   let y = (e.clientY / window.innerHeight) * 2 - 1;

    //   // // 创建动画
    //   // let targetRotationX = y * Math.PI;
    //   // let targetRotationY = x * Math.PI;

    //   // // 动画平滑处理（逐步更新旋转角度）
    //   // function animate() {
    //   //   let rotationSpeed = 0.05;  // 旋转速度

    //   //   // 更新模型旋转角度
    //   //   gltf.scene.rotation.x += (targetRotationX - gltf.scene.rotation.x) * rotationSpeed;
    //   //   gltf.scene.rotation.y += (targetRotationY - gltf.scene.rotation.y) * rotationSpeed;

    //   //   requestAnimationFrame(animate);
    //   // }
    //   // animate();

    // });
  });


});









</script>

<style scoped>
/* * {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

canvas {
  width: 100vw;
  height: 100vh;
  display: block;
  position: fixed;
  top: 0;
  left: 0;
} */

.container {
  width: 100%;
  height: 100vh;
  position: relative;
  overflow: hidden;
  /* 使 overlay 定位相对于容器 */
}

.header-right {
  position: absolute;
  top: 10px;
  right: 20px;
  z-index: 1000;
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

.overlay1 {
  position: absolute;
  top: 10px;
  left: 40px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay1 h1::after {
  content: '';
  position: absolute;
  bottom: 10px;
  /* 让横线与标题稍微分开 */
  left: 0;
  width: 100%;
  height: 2px;
  background-color: rgba(255, 255, 255, 0.5);
  /* 半透明白色横线 */
}

.overlay2 {
  position: absolute;
  top: 80px;
  left: 40px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay3 {
  position: absolute;
  top: 360px;
  left: 40px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay4 {
  position: absolute;
  top: 640px;
  left: 40px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay5 {
  position: absolute;
  top: 10px;
  left: 1600px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay6 {
  position: absolute;
  top: 80px;
  left: 1370px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay7 {
  position: absolute;
  top: 360px;
  left: 1370px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay8 {
  position: absolute;
  top: 640px;
  left: 1370px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.overlay9 {
  position: absolute;
  top: 240px;
  left: 700px;
  z-index: 1;
  /* 确保按钮和文本在顶部 */
  color: white;
  /* 设置字体颜色为白色 */
}

.info {
  background-color: rgba(18, 35, 121, 0.1);
  /* 半透明背景 */
  padding: 10px;
  border-radius: 5px;
}

.tit {
  /* text-align: center;
    font-size: 24px; */
  margin-bottom: 10px;
  /* 可调节标题与横线之间的间距 */
  padding-bottom: 10px;
  /* 可调节标题与横线之间的间距 */
  border-bottom: 1px solid #ADD8E6;
  /* 浅
  蓝色横线 */
}

.transparent-block1 {
  display: flex;
  flex-wrap: wrap;
  /* 让内容换行 */
  background-color: #00ff00;
  margin-left: 10px;
}

.transparent-block {

  width: 300px;
  height: 180px;
  background-color: rgba(255, 255, 255, 0.1);
  /* 半透明白色 */
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  justify-content: center;
}

.weather-block {
  display: flex;
  justify-content: space-between;
}

.weather-item {
  background-color: rgba(255, 255, 255, 0.2);
  /* 小块背景颜色比透明块颜色深一点 */
  padding: 5px;
  border-radius: 5px;
  font-size: 12px;
  /* 调整字体大小 */
  color: white;
  /* 字体颜色改为白色 */
  font-weight: bold;
  flex: 1;
  text-align: center;
}

.water-quality-item {

  padding: 5px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: bold;
  color: white;
  text-align: center;
  margin-bottom: 10px;
  /* 行间距 */
  width: 48%;
  /* 设置每个item的宽度为50%，使它们两列显示 */
}

/* 奇偶行透明度不一致 */
.water-quality-item.odd {
  width: 150px;
  background-color: rgba(255, 255, 255, 0.2);
  /* 奇数行透明度较低 */
}

.water-quality-item.even {
  width: 150px;
  background-color: rgba(255, 255, 255, 0.1);
  /* 偶数行透明度较高 */
}
</style>
