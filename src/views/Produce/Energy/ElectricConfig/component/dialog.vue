<template>
  <div>
    <Dialog v-model="dialogVisible" :title="props.dialogTitle" width="800">
      <el-form ref="formRef" :model="form" label-width="80px" :rules="rules">
        <el-form-item label="生效日期" prop="date">
          <el-date-picker
v-model="form.date" type="date" placeholder="选择一个日期" value-format="YYYY-MM-DD"
            :disabled="props.isDetail" />
        </el-form-item>
      </el-form>
      <el-tabs>
        <el-tab-pane label="基本配置">
          <span style="border-left: 3px solid #409eff; padding-left: 10px;font-size: 16px;font-weight: 600;">电量时段维护</span>
          <el-table :data="tabledata" style="width: 100%;" height="300">
            <el-table-column prop="periodType" label="时段类型">
              <template #default="scope">
                <el-select v-model="scope.row.periodType" placeholder="请选择" :disabled="props.isDetail">
                  <el-option v-for="item in typeOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="startTime" label="起始时间(包含)">
              <template #default="scope">
                <el-time-picker
v-model="scope.row.startTime" placeholder="请选择起始时间" value-format="HH:mm:ss" format="HH:mm"
                  style="width: 100%;" :disabled="props.isDetail" />
              </template>
            </el-table-column>
            <el-table-column prop="endTime" label="结束时间(不包含)">
              <template #default="scope">
                <el-time-picker
v-model="scope.row.endTime" placeholder="请选择结束时间" value-format="HH:mm:ss" format="HH:mm"
                  style="width: 100%;" :disabled="props.isDetail" />
              </template>
            </el-table-column>
            <el-table-column v-if="!props.isDetail" label="操作">
              <template #default="scope">
                <el-button
type="danger" :icon="Minus" size="small" plain :disabled="tabledata.length === 1"
                  @click="DelColumn(scope.row)" />
                <el-button type="primary" :icon="Plus" size="small" plain @click="AddColumn" />
              </template>
            </el-table-column>
          </el-table>
          <span style="border-left: 3px solid #409eff; padding-left: 10px;font-size: 16px;font-weight: 600;">电量其他配置</span>
          <el-form :model="form2" label-width="120px" inline style="margin-top: 10px;">
            <el-form-item label="计价方式">
              <el-select v-model="form2.pricingMethod" placeholder="请选择" style="width: 200px;" :disabled="props.isDetail">
                <el-option v-for="item in methodOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="功率因数基准值">
              <el-input-number v-model="form2.powerFactorReference" :min="1" :step="0.01" :disabled="props.isDetail" />
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="参数配置">
          <el-table :data="tabledata2" height="500" style="width: 100%;">
            <el-table-column prop="name" label="名称" align="center" width="200">
              <template #default="scope">
                {{ scope.row.name }}
                <el-tooltip
v-if="scope.row.name === '增加因数奖惩比例' || scope.row.name === '减少因数奖惩比例'" class="box-item"
                  effect="dark" :content="scope.row.name === '增加因数奖惩比例' ? '每增加0.01惩罚比例' : '每减少0.01惩罚比例'" placement="top">
                  <el-icon>
                    <WarningFilled />
                  </el-icon>
                </el-tooltip>
              </template>
            </el-table-column>
            <el-table-column label="单价" align="center">
              <template #default="scope">
                <el-input-number
v-model="scope.row.unitPrice" :min="0" :step="0.01" controls-position="right"
                  style="width: 100%;" :disabled="props.isDetail" />
              </template>
            </el-table-column>
            <el-table-column prop="unit" label="单位" width="150" align="center" />
          </el-table>
        </el-tab-pane>

      </el-tabs>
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
import { Plus, Minus, WarningFilled } from '@element-plus/icons-vue';
import { defineEmits, ref, defineProps, onMounted } from 'vue';
import { ElMessage,ElTimePicker,ElTooltip } from 'element-plus';
import moment from 'moment';
import { GetTypeLists } from '@/api/common'
import { Add, GetPowers, GetParams } from '@/api/electricconfig'

const typeOptions = ref([])
const methodOptions = ref([])
let id = 0

//#region 表单
const formRef = ref(null)
const form = ref({
  date: moment(Date.now()).format('YYYY-MM-DD')
})
const form2 = ref({
  pricingMethod: '',
  powerFactorReference: 1
})
const rules = ref({
  date: [
    {
      required: true,
      message: '请选择一个日期',
      trigger: 'change',
    },
  ]
})
//#endregion

//#region 表格数据
const tabledata = ref([
  { id: id++, periodType: '', startTime: '', endTime: '' }
])

const tabledata2 = ref([
  { name: '人力单价', unitPrice: 0, unit: '元/人日' },
  { name: '维保单价', unitPrice: 0, unit: '元/吨煤' },
  { name: '风能消耗单价', unitPrice: 0, unit: '元/m^3' },
  { name: '介消耗单价', unitPrice: 0, unit: '元/kg' },
  { name: '水消耗单价', unitPrice: 0, unit: '元/m^3' },
  { name: '峰时电消耗单价', unitPrice: 0, unit: '元/kwh' },
  { name: '平时电消耗单价', unitPrice: 0, unit: '元/kwh' },
  { name: '谷时电消耗单价', unitPrice: 0, unit: '元/kwh' },
  { name: '捕收剂单价', unitPrice: 0, unit: '元/kg' },
  { name: '起泡剂单价', unitPrice: 0, unit: '元/kg' },
  { name: '絮凝剂单价', unitPrice: 0, unit: '元/kg' },
  { name: '凝聚剂单价', unitPrice: 0, unit: '元/kg' },
  { name: '压滤药剂单价', unitPrice: 0, unit: '元/kg' },
  { name: '抑尘消耗单价', unitPrice: 0, unit: '元/kg' },
  { name: '防冻消耗单价', unitPrice: 0, unit: '元/kg' },
  { name: '基本容量电价', unitPrice: 0, unit: '元/kVA月' },
  { name: '变压器容量', unitPrice: 0, unit: 'kVA' },
  { name: '当月最大容量', unitPrice: 0, unit: 'kw' },
  { name: '基本功率电价', unitPrice: 0, unit: '元/kw月' },
  { name: '增加因数奖惩比例', unitPrice: 0, unit: '%' },
  { name: '减少因数奖惩比例', unitPrice: 0, unit: '%' },
])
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
    default: ''
  },
  isDetail: {
    type: Boolean,
    default: false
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
    if (props.dialogTitle != '新增生产配置') {
      // console.log('props.dialogTableVal', props.dialogTableVal);
      form.value.date = moment(props.dialogTableVal.effectiveDate).format('YYYY-MM-DD')
      form2.value = props.dialogTableVal
      // console.log('form', form.value);
      // WashDetailsFun(form.value.id)
    }

  },
  { deep: true, immediate: true },
);

//添加一条表格记录
const AddColumn = () => {
  tabledata.value.push(
    { id: id++, periodType: '', startTime: '', endTime: '' }
  )
}

//删除一条记录
const DelColumn = (row) => {
  const index = tabledata.value.findIndex(item => item.id === row.id);
  if (index !== -1) {
    tabledata.value.splice(index, 1);
  }
}

const handleSubmit = async () => {
  const param = {
    effectiveDate: form.value.date,
    pricingMethod: form2.value.pricingMethod,
    powerFactorReference: form2.value.powerFactorReference,
    powers: tabledata.value,
    params: tabledata2.value
  }

  await Add(param).then(res => {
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
  })
}

//获取时段类型
const TypeListFun = async () => {
  await GetTypeLists('ElectricTime').then(res => {
    if (res.code === 200) {
      typeOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

//获取计价方式
const MethodListFun = async () => {
  await GetTypeLists('Pricing').then(res => {
    if (res.code === 200) {
      methodOptions.value = res.data.map(item => ({
        label: item.typeName,
        value: item.typeName
      }))
      form2.value.pricingMethod = methodOptions.value[0].value
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

//获取对应峰平谷详情
const PowerListFun = async (configID) => {
  await GetPowers(configID).then(res => {
    if (res.code === 200) {
      tabledata.value = res.data.map(item => ({
        id: item.id,
        periodType: item.periodType,
        startTime: item.startTime,
        endTime: item.endTime
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

//获取对应其他配置参数
const ParamsListFun = async (configID) => {
  await GetParams(configID).then(res => {
    if (res.code === 200) {
      tabledata2.value = res.data.map(item => ({
        name: item.name,
        unitPrice: item.unitPrice,
        unit: item.unit
      }))
    } else {
      console.error(res.msg);
    }
  }).catch(err => console.error(err))
}

onMounted(() => {
  TypeListFun()
  MethodListFun()
  if (props.dialogTitle != '新增生产配置') {
    PowerListFun(props.dialogTableVal.id)
    ParamsListFun(props.dialogTableVal.id)
  }
})
</script>