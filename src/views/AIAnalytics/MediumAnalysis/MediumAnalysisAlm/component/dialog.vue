<template>
    <div>
      <Dialog v-model="dialogVisible" :title="props.dialogTitle" width="800">
        <div>
          <el-form ref="formRef" :model="form" label-width="80px" :rules="rules">
            <el-form-item label="年度选择" prop="year">
              <el-date-picker
  v-model="form.year" type="year" placeholder="选择一个年度" value-format="YYYY"
                :disabled="props.dialogTitle != '新增排产计划'" />
            </el-form-item>
          </el-form>
        </div>
        <div v-if="form.year">
          <el-tabs>
            <el-tab-pane v-for="(item, index) in tabOptions" :key="item" :label="item.label">
              <el-table :data="item.data" height="500" style="width: 100%" show-summary :index="index">
                <el-table-column prop="typeName" :label="index === 2 ? '产品煤名称' : '煤层名称'" />
                <el-table-column prop="volume" label="产量" width="250">
                  <template #default="scope">
                    <div>
                      <el-input-number
  v-model="scope.row.volume" placeholder="请输入产量" :min="0" style="width: 80%;"
                        :disabled="props.isDetail" />
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
          </el-tabs>
        </div>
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
import { defineEmits, ref, defineProps, onMounted } from 'vue';
  import { ElMessage } from 'element-plus';
  import { GetTypeLists } from '@/api/common'
  import { AnnualAdd, GetAnnualPlanDetails, AnnualUpdate } from '@/api/annuaplan'
  
  //#region 表单
  const formRef = ref(null)
  const form = ref({
    year: ''
  })
  const rules = ref({
    year: [
      {
        required: true,
        message: '请选择一个年度',
        trigger: 'change',
      },
    ]
  })
  //#endregion
  
  //#region 标签页tab
  const activeName = ref('first')
  const tabOptions = ref([
    { label: '毛煤排产计划', data: [], total: 0 }, { label: '原煤排产计划', data: [], total: 0 }, { label: '产品煤排产计划', data: [], total: 0 }
  ])
  
  //#endregion
  
  //#region 表格数据
  /*
  const getSummaries = (param) => {
    const { columns, data, index } = param; // 获取 index 参数
    // console.log('1', param);
    const sums = [];
    columns.forEach((column, columnIndex) => {
      if (columnIndex === 0) {
        sums[columnIndex] = '总计';
        return;
      }
      const values = data.map((item) => Number(item[column.property]));
      if (!values.every(isNaN)) {
        const sum = values.reduce((prev, curr) => {
          const value = Number(curr);
          if (!isNaN(value)) {
            return prev + curr;
          } else {
            return prev;
          }
        }, 0);
        sums[columnIndex] = sum;
  
        // 将合计值赋给对应的 total
        if (index !== undefined) { // 确保 index 存在
          tabOptions.value[index].total = sum;
        }
      } else {
        sums[columnIndex] = '';
      }
    });
    return sums;
  };
  */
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
      form.value = props.dialogTableVal;
      // console.log('form', form.value);
    },
    { deep: true, immediate: true },
  );
  
  const SumFun = () => {
    for (let i = 0; i < 3; i++) {
      let sum = 0;
      // 使用 forEach 遍历数组，累加 volume 的值
      tabOptions.value[i].data.forEach(item => {
        // console.log('itm', item.volume);
        sum += item.volume;
      });
  
      tabOptions.value[i].total = sum; // 将计算得到的总和赋值给 total
    }
  }
  
  const handleSubmit = async () => {
  
    SumFun()
  
    const param = {
      id: form.value.id,
      year: form.value.year,
      month: '',
      rawCoalPlanVolume: tabOptions.value[0].total,
      rawCoalWashingPlanVolume: tabOptions.value[1].total,
      productCoalPlanVolume: tabOptions.value[2].total,
      details: [...tabOptions.value[0].data, ...tabOptions.value[1].data, ...tabOptions.value[2].data]
    }
    // console.log('tabOptions', tabOptions.value);
    console.log('param', param);
    formRef.value.validate(async (valid) => {
      if (valid) {
        props.dialogTitle === '新增排产计划' ?
          await AnnualAdd(param).then(res => {
            if (res.code === 200) {
              ElMessage.success('添加成功')
              emit('initList')
            } else {
              ElMessage.error('添加失败 ' + res.msg)
            }
          }).catch(err => {
            ElMessage.error('添加失败')
            console.error(err);
          }) :
          await AnnualUpdate(param).then(res => {
            if (res.code === 200) {
              ElMessage.success('修改成功')
              emit('initList')
            } else {
              ElMessage.error('修改失败 ' + res.msg)
            }
          }).catch(err => {
            ElMessage.error('修改失败')
            console.error(err);
          })
        dialogVisible.value = false
      } else {
        console.log('error submit!!');
        return false;
      }
    })
  }
  
  //获取煤层
  const CoalListFun = async (index, coal) => {
    await GetTypeLists(coal).then(res => {
      if (res.code === 200) {
        tabOptions.value[index].data = res.data.map(item => ({
          typeId: item.id,
          typeName: item.typeName,
          volume: 0
        }))
      } else {
        console.error(res.msg);
      }
    }).catch(err => console.error(err))
  }
  
  //获取煤层对应数据
  const AnnualPlanDetailsFun = async (planID) => {
    await GetAnnualPlanDetails(planID).then(res => {
      if (res.code === 200) {
        tabOptions.value[0].data = res.data.romCoals.map(item => ({
          typeId: item.typeId,
          typeName: item.typeName,
          volume: item.volume
        }))
        tabOptions.value[1].data = res.data.rawCoals.map(item => ({
          typeId: item.typeId,
          typeName: item.typeName,
          volume: item.volume
        }))
        tabOptions.value[2].data = res.data.productCoals.map(item => ({
          typeId: item.typeId,
          typeName: item.typeName,
          volume: item.volume
        }))
      } else {
        console.error(res.msg);
      }
    }).catch(err => console.error(err))
  }
  
  onMounted(() => {
    //获取毛煤的数据
    CoalListFun(0, '毛煤')
    //获取原煤数据
    CoalListFun(1, '原煤')
    //获取产品煤数据
    CoalListFun(2, '产品煤')
    if (props.dialogTitle != '新增排产计划') {
      AnnualPlanDetailsFun(form.value.id)
    }
  })
  </script>