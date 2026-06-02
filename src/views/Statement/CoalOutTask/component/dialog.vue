<template>
    <div>
      <Dialog v-model="dialogVisible" :title="props.dialogTitle" width="800">
        <el-form ref="formRef" :model="form" label-width="80px" :rules="rules" inline>
          <el-form-item label="销货地" prop="saleLocation">
            <el-input v-model="form.saleLocation" placeholder="请输入销货地点" style="width: 250px;" :disabled="props.isDetail"/>
          </el-form-item>
          <el-form-item label="煤种" prop="coalType">
            <el-select v-model="form.coalType" placeholder="请选择煤种" style="width: 250px;" :disabled="props.isDetail">
              <el-option v-for="(item, index) in CoalOptions" :key="index" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="车数" prop="carCount">
            <el-input-number
  v-model="form.carCount" placeholder="请输入车数" :min="0" controls-position="right"
              style="width: 250px;" :disabled="props.isDetail"/>
          </el-form-item>
          <el-form-item label="外运量" prop="transportAmount">
            <el-input-number
  v-model="form.transportAmount" placeholder="请输入外运量" :min="0" controls-position="right"
              style="width: 250px;" :disabled="props.isDetail"/>
          </el-form-item>
          <el-form-item label="计划出仓" prop="warehouseOutPlan">
            <el-select v-model="form.warehouseOutPlan" placeholder="请选择计划入仓" style="width: 250px;" :disabled="props.isDetail">
              <el-option v-for="(item, index) in warehouseOptions" :key="index" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-form>
        <el-steps space="50%" :active="setpActive" finish-status="success" align-center style="width: 100%;">
          <el-step title="对位">
            <template #description>
              <el-date-picker
  v-model="form.positioningTime" type="datetime" placeholder="请选择对位时间" style="width: 200px;"
                value-format="YYYY-MM-DDTHH:mm:ssZ" :disabled="props.isDetail"/>
            </template>
          </el-step>
          <el-step title="开始装车">
            <template #description>
              <el-date-picker
  v-model="form.loadStartTime" type="datetime" placeholder="请选择开始装车时间" style="width: 200px;"
                value-format="YYYY-MM-DDTHH:mm:ssZ" :disabled="setpActive === 0||props.isDetail" />
            </template>
          </el-step>
          <el-step title="结束装车">
            <template #description>
              <el-date-picker
  v-model="form.loadEndTime" type="datetime" placeholder="请选择结束装车时间" style="width: 200px;"
                value-format="YYYY-MM-DDTHH:mm:ssZ" :disabled="setpActive < 2||props.isDetail" />
            </template>
          </el-step>
        </el-steps>
        <template #footer>
          <div class="dialog-footer">
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button v-if="!props.isDetail" type="primary" @click="handleSubmit">
              确认
            </el-button>
          </div>
        </template>
      </Dialog>
    </div>
  </template>
  <script setup>
  import { Dialog } from '@/components/Dialog'
import { Delete } from '@element-plus/icons-vue';
  import { nextTick, defineEmits, ref, defineProps, onMounted } from 'vue';
  import { ElMessage, ElSteps, ElStep } from 'element-plus';
  import { GetTypeLists } from '@/api/common.js'
  import { CoalOutAdd, CoalOutUpdate } from '@/api/coalOut.js'
  import lodash from 'lodash-es';
  import moment from 'moment';
  const CoalOptions = ref([])
  const warehouseOptions = ref([])
  const setpActive = ref(0)//步骤条index
  
  //#region 表单
  const formRef = ref(null)
  const form = ref({
    saleLocation: '', coalType: '', carCount: 0, transportAmount: 0, warehouseOutPlan: '', positioningTime: null,loadStartTime:null,loadEndTime:null
  })
  
  const rules = ref({
    saleLocation: [
      {
        required: true,
        message: '请输入销货地点',
        trigger: 'blur',
      }
    ],
    coalType: [
      {
        required: true,
        message: '请选择煤种',
        trigger: 'change',
      }
    ],
    carCount: [
      {
        required: true,
        message: '请输入车数',
        trigger: 'blur',
      }
    ],
    coalArrivalAmount: [
      {
        required: true,
        message: '请输入外运量',
        trigger: 'blur',
      }
    ],
    warehouseOutPlan: [
      {
        required: true,
        message: '请选择计划出仓',
        trigger: 'change',
      }
    ]
  })
  //#endregion
  
  const emit = defineEmits(['update:modelValue', 'initList']);
  const dialogVisible = computed({
    get() {
      return props.modelValue;
    },
    set(value) {
      emit('update:modelValue', value);
    },
  });
  
  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
    dialogTitle: {
      type: String,
      default: '',
    },
    isDetail: {
      type: Boolean,
      default: false,
    },
    dialogTableVal: {
      type: Object,
      // default: {} 此处会报错 因为vue规定，对象或数组默认值必须从一个工厂函数获取
      default: function () {
        return {};
      },
    },
  });
  
  watch(
    () => props.dialogTableVal,
    () => {
      if (props.dialogTitle1 != '新增任务') {
  
        form.value = props.dialogTableVal;
        if(form.value.positioningTime){
          form.value.positioningTime = moment(form.value.positioningTime).format('YYYY-MM-DDTHH:mm:ssZ')
        }
        if(form.value.loadStartTime){
          form.value.loadStartTime= moment(form.value.loadStartTime).format('YYYY-MM-DDTHH:mm:ssZ')
        }
        if(form.value.loadEndTime){
          form.value.loadEndTime = moment(form.value.loadEndTime).format('YYYY-MM-DDTHH:mm:ssZ')
        }
        
      }
      // console.log('form', form.value);
    },
    { deep: true, immediate: true },
  );
  
  //对步骤条下发的时间选择器进行监听，来控制到哪一步
  watch(form.value, () => {
  if(props.dialogTitle!='新增任务'){
    if (form.value.positioningTime === null || form.value.positioningTime === undefined) {
      setpActive.value = 0
      form.value.loadStartTime = null
      form.value.loadEndTime = null
    } else {
      setpActive.value = 1
      if (form.value.loadStartTime === null || form.value.loadStartTime === undefined) {
        setpActive.value = 1
        form.value.loadEndTime = null
      } else {
        setpActive.value = 2
        if (form.value.loadEndTime === null || form.value.loadEndTime === undefined) {
          setpActive.value = 2
        } else {
          setpActive.value = 3
        }
      }
    }
  }
    
  },
    { immediate: true })
  
  const handleSubmit = () => {
    if(!form.value.positioningTime){
        ElMessage.warning('请选择对位时间')
        return false
    }
  
    formRef.value.validate((valid) => {
      if (valid) {
        props.dialogTitle === '新增任务' ?
          CoalOutAdd(form.value).then(res => {
            if (res.code === 200) {
              ElMessage.success('添加成功')
              emit('initList')
              dialogVisible.value = false
            } else {
              ElMessage.error('添加失败 ' + res.msg)
            }
          }).catch(err => {
            ElMessage.error('添加失败')
            console.error(err);
          }) :
          CoalOutUpdate(form.value).then(res => {
            if (res.code === 200) {
              ElMessage.success('修改成功')
              emit('initList')
              dialogVisible.value = false
            } else {
              ElMessage.error('修改失败 ' + res.msg)
            }
          }).catch(err => {
            ElMessage.error('修改失败')
            console.error(err);
          })
      } else {
        console.log('error submit!!');
        return false;
      }
    })
  
  }
  
  //获取煤种
  const CoalListFun = () => {
    GetTypeLists('产品煤').then(res => {
      if (res.code === 200) {
        CoalOptions.value = res.data.map(item => ({
          label: item.typeName,
          value: item.typeName
        }))
      } else {
        console.log(res.msg)
      }
    }).catch(err => console.error(err))
  }
  
  //获取进煤仓
  const WarehouseListFun = () => {
    GetTypeLists('Product_Storage').then(res => {
      if (res.code === 200) {
        warehouseOptions.value = res.data.map(item => ({
          label: item.typeName,
          value: item.typeName
        }))
      } else {
        console.log(res.msg)
      }
    }).catch(err => console.error(err))
  }
  
  onMounted(() => {
    CoalListFun()
    WarehouseListFun()
  })
  </script>