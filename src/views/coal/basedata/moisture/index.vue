<template>
    <div class="app-container">
      <div class="search-container" style="padding: 15px;">
        <search-box :searchList="SearchItems" @search="handleFilter" />
      </div>
  
      <el-card shadow="never">
        <template #header>
          <el-button type="success" @click="handleCreate">
            <el-icon class="mr-1"><Plus /></el-icon>
            新增
          </el-button>
        </template>
        <table-page :tableParams="tableParams" ref="tablepageRef" @buttonHandle="btnHandle" />
      </el-card>
      <Dialog :title="title" v-model="dialogVisible" width="650" :close-on-click-modal="false" :destroy-on-close="true"
        :append-to-body="true">
        <edit @e-data="CloseDialog" ref="editRef" />
      </Dialog>
  
    </div>
  </template>
  
  <script setup lang="ts">
  import { Dialog } from '@/components/Dialog'
import { Del} from "@/api/moisture";
  import edit from './edit.vue'
  import moment from 'moment';
  import { ElMessage } from "element-plus";
  import { Plus } from '@element-plus/icons-vue'
  const tablepageRef = ref()
  const editRef = ref()
  const SearchItems = {
    quck: [
      { label: '方案名称', key: 'moistureName', type: 'input' },
      { label: '年份', key: 'year', type: 'yearpick', default: '' },
    ],
    // more: []
  }
  const tableParams = ref({
    listQuery: {  moistureName: "", year: "" },
    url: '/api/MoistureGrade/GetMoistures',
    toolbar: [
      { methods: 'handleEdit', name: '修改', type: 'primary' },
      { methods: 'handleDel', name: '删除', type: 'danger' }
    ],
    currentPage: 1,
    columns: [
      { name: '方案名称', key: 'moistureName', width: '' },
      { name: '年份', key: 'year', width: '' },
      { name: '下限', key: 'lowerLimit', width: '' },
      { name: '上限', key: 'upperLimit', width: '' },
      {
        name: '状态', key: 'mtntype', width: ''
        ,
        formatter: (row: any, index: number) => {
          if (row.mtntype == 0) {
            return "新增"
          } else if (row.mtntype === 1) {
            return "修改"
          } else if (row.mtntype === 2) {
            return '<span style="color:red;font-weight:bold">删除</span>'
          }
        }
      },
      { name: '新增时间', key: 'gendate', width: '' },
    ]
  })
  const dialogVisible = ref(false)
  const title = ref("")
  
  // 添加新煤种
  function handleCreate() {
    console.log("create");
    title.value = "添加方案"
    dialogVisible.value = true
  }
  // 关闭弹框，刷新页面
  function CloseDialog() {
    console.log("CloseDialog")
    dialogVisible.value = false
    nextTick(() => {
      tablepageRef.value.reloadTable()
    })
  }
  
  function btnHandle(row: any, methods: any) {
    if ("handleEdit" == methods) {
      handleEdit(row)
    } else if ("handleDel" == methods) {
      handleDel(row)
    }
  }
  // 修改数据
  function handleEdit(row: any) {
    dialogVisible.value = true
    title.value = "编辑方案"
    nextTick(() => {
      editRef.value.init(row)
    })
  }
  // 删除数据
  function handleDel(row: any) {
    Del(row.moistureId).then((res: any) => {
      ElMessage.success(res.msg)
      nextTick(() => {
        tablepageRef.value.reloadTable()
      })
    })
  }
  // 搜索
  function handleFilter(searchs: any) {
    tableParams.value.listQuery = searchs
    // 把子组件的页数归1
    tableParams.value.currentPage = 1
    nextTick(() => {
      // 刷新子组件的table
      tablepageRef.value.reloadTable()
    })
  }
  </script>
  <style scoped lang='less'>
  </style>