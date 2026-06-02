<template>
  <div>
    <Dialog v-model="dialogVisible" :title="props.dialogTitle" width="800">
      <el-form ref="formRef" :model="form" label-width="80px" :rules="rules" inline>
        <el-form-item label="来煤地点" prop="coalArrivalLocation">
          <el-input v-model="form.coalArrivalLocation" placeholder="请输入来煤地点" style="width: 250px;" :disabled="props.isDetail"/>
        </el-form-item>
        <el-form-item label="煤种" prop="coalType">
          <el-select v-model="form.coalType" placeholder="请选择煤种" style="width: 250px;" :disabled="props.isDetail">
            <el-option v-for="(item, index) in rawCoalOptions" :key="index" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="车数" prop="carCount">
          <el-input-number
v-model="form.carCount" placeholder="请输入车数" :min="0" controls-position="right"
            style="width: 250px;" :disabled="props.isDetail"/>
        </el-form-item>
        <el-form-item label="来煤量" prop="coalArrivalAmount">
          <el-input-number
v-model="form.coalArrivalAmount" placeholder="请输入来煤量" :min="0" controls-position="right"
            style="width: 250px;" :disabled="props.isDetail"/>
        </el-form-item>
        <el-form-item label="计划入仓" prop="warehousePlan">
          <el-select v-model="form.warehousePlan" placeholder="请选择计划入仓" style="width: 250px;" :disabled="props.isDetail">
            <el-option v-for="(item, index) in warehouseOptions" :key="index" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <el-steps space="50%" :active="setpActive" finish-status="success" align-center style="width: 100%;">
        <el-step title="矿上">
          <template #description>
            <el-date-picker
v-model="form.mineTime" type="datetime" placeholder="请选择矿上时间" style="width: 200px;"
              value-format="YYYY-MM-DDTHH:mm:ssZ" :disabled="props.isDetail"/>
          </template>
        </el-step>
        <el-step title="开始卸车">
          <template #description>
            <el-date-picker
v-model="form.unloadStartTime" type="datetime" placeholder="请选择开始卸车时间" style="width: 200px;"
              value-format="YYYY-MM-DDTHH:mm:ssZ" :disabled="setpActive === 0||props.isDetail" />
          </template>
        </el-step>
        <el-step title="结束卸车">
          <template #description>
            <el-date-picker
v-model="form.unloadEndTime" type="datetime" placeholder="请选择结束卸车时间" style="width: 200px;"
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
import { CoalInAdd, CoalInUpdate } from '@/api/coalIn.js'
import lodash from 'lodash-es';
import moment from 'moment';
const rawCoalOptions = ref([])
const warehouseOptions = ref([])
const setpActive = ref(0)//步骤条index

//#region 表单
const formRef = ref(null)
const form = ref({
  coalArrivalLocation: '', coalType: '', carCount: 0, coalArrivalAmount: 0, warehousePlan: '', status: '', mineTime: null, unloadStartTime: null, unloadEndTime: null
})

const rules = ref({
  coalArrivalLocation: [
    {
      required: true,
      message: '请输入来煤地点',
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
      message: '请输入来煤量',
      trigger: 'blur',
    }
  ],
  warehousePlan: [
    {
      required: true,
      message: '请选择计划入仓',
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
      if(form.value.mineTime){
        form.value.mineTime = moment(form.value.mineTime).format('YYYY-MM-DDTHH:mm:ssZ')
      }
      if(form.value.unloadStartTime){
        form.value.unloadStartTime= moment(form.value.unloadStartTime).format('YYYY-MM-DDTHH:mm:ssZ')
      }
      if(form.value.unloadEndTime){
        form.value.unloadEndTime = moment(form.value.unloadEndTime).format('YYYY-MM-DDTHH:mm:ssZ')
      }
      
    }
    // console.log('form', form.value);
  },
  { deep: true, immediate: true },
);

//对步骤条下发的时间选择器进行监听，来控制到哪一步
watch(form.value, () => {

  if (form.value.mineTime === null || form.value.mineTime === undefined) {
    setpActive.value = 0
    form.value.unloadStartTime = null
    form.value.unloadEndTime = null
  } else {
    setpActive.value = 1
    if (form.value.unloadStartTime === null || form.value.unloadStartTime === undefined) {
      setpActive.value = 1
      form.value.unloadEndTime = null
    } else {
      setpActive.value = 2
      if (form.value.unloadEndTime === null || form.value.unloadEndTime === undefined) {
        setpActive.value = 2
      } else {
        setpActive.value = 3
      }
    }
  }
},
  { immediate: true })

const handleSubmit = () => {
  switch (setpActive.value) {
    case 0:
      ElMessage.warning('请选择矿上时间')
      return false
      break;
    case 1:
      form.value.status = '矿上'
      break;
    case 2:
      form.value.status = '卸车中'
      break;
    case 3:
      form.value.status = '已完成'
      break;
  }

  formRef.value.validate((valid) => {
    if (valid) {
      props.dialogTitle === '新增任务' ?
        CoalInAdd(form.value).then(res => {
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
        CoalInUpdate(form.value).then(res => {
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
const RawCoalListFun = () => {
  GetTypeLists('原煤').then(res => {
    if (res.code === 200) {
      rawCoalOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.id.toString()
      }))
    } else {
      console.log(res.msg)
    }
  }).catch(err => console.error(err))
}

//获取进煤仓
const WarehouseListFun = () => {
  GetTypeLists('Raw_Storage').then(res => {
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
  RawCoalListFun()
  WarehouseListFun()
})
</script>