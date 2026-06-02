<template>
    <div class="productProcess">
        <!-- {{ visibleSize }} -->
        <!-- 如果页面刷新数据比较频繁，可以将loading、showFlag的相关代码删除，防止过于频繁的出现加载动画 -->
        <div class="loading_div" v-show="!showFlag">
            <div>Loading...</div> <!-- 这个loading自己写，代码没贴出来 -->
        </div>

        <div class="success_info_body" v-show="showFlag">

            <!-- 标准title可以调用组件 -->
            <div class="title_div">
                <!--  <titleComponent :title="title"></titleComponent> --> <!-- 标题组件自己写，代码没贴出来 -->
            </div>

            <!-- 参数名称、列数根据实际情况调整 -->
            <div class="table_body">
                <div class="table_th">
                    <div class="tr1 th_style">类型</div>
                    <div class="tr2 th_style">名称</div>
                    <div class="tr3 th_style">规格</div>
                    <div class="tr4 th_style">时间</div>
                    <div class="tr5 th_style">数量</div>
                </div>
                <div class="table_main_body">
                    <div class="table_inner_body" :style="{ top: tableTop + 'px' }">
                        <div class="table_tr" v-for="(item, index) in tableList" :key="index">
                            <div class="tr1 tr">{{ item.IssueType }}</div>
                            <div class="tr2 tr">{{ item.Name }}</div>
                            <div class="tr3 tr">{{ item.Specification }}</div>
                            <div class="tr4 tr">{{ item.Date == '-' ? '-' : moment(item.Date).format("MM-DD") }}</div>
                            <div class="tr5 tr">{{ item.Count }}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import http from '@/axios'
import moment from 'moment';

const props = defineProps({
    pathUrl: {
        type: String,
        default: '',
    }
});

const showFlag = ref(true) // 显示或隐藏loading
const tableTimer = ref(null) // 滚动条定时器
const componentTimer = ref(null) // 刷新数据的定时器

const tableTop = ref(0)
const tableList = ref([]) // tableList

const tableListSize = ref(0)


//需要根据情况设置的参数
const title = ref("排产进度")
const visibleSize = ref(7) //容器内可视最大完整行数
const lineHeight = ref(49) //每行的实际高度（包含margin-top/bottom,border等）
const componentTimerInterval = ref(3600000)  //刷新数据的时间间隔
const tableTimerInterval = ref(100) //向上滚动 1px 所需要的时间，越小越快，推荐值 100

// 重新获取数据
const bsGetProductProcess = (() => {
    clearInterval(tableTimer.value);
    console.log(props.pathUrl);
    http.post({ url: props.pathUrl }).then((res) => {
        console.log('返回数据', res);
        tableList.value = JSON.parse(res.data);
        tableTop.value = 0;
        showFlag.value = true;
        tableActionFun();
    });
})

const tableActionFun = () => {
    tableListSize.value = tableList.value.length;
    if (tableListSize.value > visibleSize.value) {
        tableList.value = tableList.value.concat(tableList.value);
        tableTimerFun();
    } else {
        fillTableList();
    }
}
//当数据过少时，不触发自动轮播事件，并填充没有数据的行，参数根据实际情况修改即可
const fillTableList = () => {
    var addLength = visibleSize.value - tableListSize.value;
    // console.log("addLength", addLength);
    for (var i = 0; i < addLength; i++) {
        tableList.value.push({
            IssueType: "-",
            Date: "-",
            Name: "-",
            Specification: "-",
            Count: "-"
        });
    }
}

const tableTimerFun = () => {
    var count = 0;
    tableTimer.value = setInterval(() => {
        if (count < (tableList.value.length / 2) * lineHeight.value) {
            tableTop.value -= 1;
            count++;
        } else {
            count = 0;
            tableTop.value = 0;
        }
    }, tableTimerInterval.value);
}

const componentTimerFun = () => {
    componentTimer.value = setInterval(() => {
        bsGetProductProcess();
    }, componentTimerInterval.value);
}


onMounted(() => {
    clearInterval(componentTimer.value);
    bsGetProductProcess()
    componentTimerFun()
})

// 清除定时器
onUnmounted(() => {
    clearInterval(componentTimer.value);
    clearInterval(tableTimer.value);
})

</script>

<style scoped>
.productProcess {
    width: 95%;
    height: 90%;
    margin: auto;
}

.loading_div {
    color: #eee;
    padding-top: 100px;
}

.title_div {
    width: 100%;
}

.table_body {
    width: 100%;
    margin-top: 15px;
}

.table_th {
    width: 100%;
    display: flex;
    height: 40px;
    line-height: 40px;
}

.tr {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    box-sizing: border-box;
    padding: 0 5px;
    text-align: center;
    font-size: 11px;
}

.tr1 {
    width: 15%;
}

.tr2 {
    width: 20%;
}

.tr3 {
    width: 30%;
}

.tr4 {
    width: 20%;
}

.tr5 {
    flex: 1;
}

.th_style {
    color: rgb(0, 221, 253);
    font-weight: bold;
    font-size: 15px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    box-sizing: border-box;
    padding: 0 5px;
    text-align: center;
}

.table_main_body {
    width: 100%;
    height: 365px;
    overflow: hidden;
    position: relative;
}

.table_inner_body {
    width: 100%;
    position: absolute;
    left: 0;
}

.table_tr {
    display: flex;
    height: 40px;
    line-height: 40px;
    color: #eee;
    font-size: 11px;
    background: rgba(3, 145, 167, 0.1);
    border: 1px solid rgb(4, 114, 131);
    margin-top: 7px;
}
</style>