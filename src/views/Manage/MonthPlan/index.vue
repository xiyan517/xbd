<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" @click="handleSave()" :icon="MessageBox" round
        v-if="editState">保存</el-button>
      <el-button class="ml-1" type="success" @click="handleEdit()" :icon="MessageBox" round
        v-if="!editState">编辑</el-button>
      <el-button class="ml-1" type="primary" v-print="'#printMe'" :icon="MessageBox" round
        v-if="!editState">打印</el-button>
    </el-card>
    <el-card class="mt-1" id="printMe">
      <div class="font-bold text-center">月度经营计划</div>
      <table class="myTable" style="border: 1px solid black;">
        <tr>
          <td rowspan="2"></td>
          <td v-for="(el, index) in dataTitleFirst" :key="index" :colspan="el.colspan">{{ el.name }}</td>
          <td rowspan="2">小计</td>
        </tr>
        <tr>
          <td v-for="(el, index) in dataTitleSecond" :key="index">{{ el.name }}</td>
        </tr>
        <tr>
          <td>原煤数量(吨)</td>
          <td v-for="(el, index) in dataTitleSecond" :key="index">
            <el-input-number v-if="editState" v-model="RawCoal[el.key]" :min="1" @change="changeDataSecond(el.i)" />
            <span v-else>{{ RawCoal[el.key] }}</span>
          </td>
          <td>{{ RawCoal.Subtotal }}</td>
        </tr>
        <tr>
          <td>精煤产量(吨)</td>
          <td v-for="(el, index) in dataTitleFirst" :key="index" :colspan="el.colspan">
            <el-input-number v-if="editState" v-model="CleanCoal[el.name]" :min="0" @change="changeDataFirst(el.i)" />
            <span v-else>{{ CleanCoal[el.name] }}</span>
          </td>
          <td>{{ CleanCoal.Subtotal }}</td>
        </tr>
        <tr>
          <td>精煤产率(%)</td>
          <td v-for="(el, index) in dataTitleFirst" :key="index" :colspan="el.colspan">{{ Productivity[el.name] }}</td>
          <td>{{ Productivity.Subtotal }}</td>
        </tr>
        <tr>
          <td>精煤灰分(%)</td>
          <td v-for="(el, index) in dataTitleFirst" :key="index" :colspan="el.colspan">
            <el-input-number v-if="editState" v-model="AshContent[el.name]" :min="0" @change="changeAshContent()" />
            <span v-else>{{ AshContent[el.name] }}</span>
          </td>
          <td>{{ AshContent.Subtotal }}</td>
        </tr>
        <tr>
          <td>精煤水分(%)</td>
          <td v-for="(el, index) in dataTitleFirst" :key="index" :colspan="el.colspan">
            <el-input-number v-if="editState" v-model="Moisture[el.name]" :min="0" @change="changeMoisture()" />
            <span v-else>{{ Moisture[el.name] }}</span>
          </td>
          <td>{{ Moisture.Subtotal }}</td>
        </tr>
        <tr>
          <td>精煤媒质煤种合格率(%)</td>
          <td :colspan="dataTitleSecond.length + 1">
            <el-input-number v-if="editState" v-model="Qualified" :min="0" />
            <span v-else>{{ Qualified }}</span>
          </td>
        </tr>
        <tr>
          <td>吨煤加工费(元/吨)</td>
          <td :colspan="dataTitleSecond.length + 1">
            <el-input-number v-if="editState" v-model="ProcessPrice" :min="0" />
            <span v-else>{{ ProcessPrice }}</span>
          </td>
        </tr>
        <tr>
          <td>利润(元)</td>
          <td :colspan="dataTitleSecond.length + 1">
            <el-input-number v-if="editState" v-model="Profit" :min="0" />
            <span v-else>{{ Profit }}</span>
          </td>
        </tr>
        <tr>
          <td>销售收入(元)</td>
          <td :colspan="dataTitleSecond.length + 1">
            <el-input-number v-if="editState" v-model="SaleMoney" :min="0" />
            <span v-else>{{ SaleMoney }}</span>
          </td>
        </tr>
      </table>
    </el-card>
  </div>
</template>
<script setup>
import moment from 'moment';
import { SaveMonthPlan, GetMonthPlanTitle, GetMonthPlan } from '@/api/manage';
import { MessageBox } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

// 搜索框
const SearchList = {
  quck: [
    { type: 'monthpick', label: '', key: 'DateMonth', isclarable: false, default: moment().format("YYYY-MM") },
  ],
};

const searchBoxRef = ref();
const editState = ref(false);
const dataTitleFirst = ref([])
const dataTitleSecond = ref([])

const RawCoal = ref({}) //原煤数量(吨)

const CleanCoal = ref({}) // 精煤产量(吨)

const Productivity = ref({}) // 精煤产率(%)

const AshContent = ref({}) // 精煤灰分(%)

const Moisture = ref({}) // 精煤水分(%)

const Qualified = ref() // 精煤媒质煤种合格率(%)

const ProcessPrice = ref() // 吨煤加工费/元

const Profit = ref()// 利润/元

const SaleMoney = ref() //销售收入/元

const changeDataSecond = (index) => {
  RawCoal.value.Subtotal = 0
  for (let it in RawCoal.value) {
    if (it !== 'Subtotal') {
      RawCoal.value.Subtotal += RawCoal.value[it]
    }
  }
  changeProductivity(index)
}
const changeDataFirst = (index) => {
  CleanCoal.value.Subtotal = 0
  for (let it in CleanCoal.value) {
    if (it !== 'Subtotal') {
      CleanCoal.value.Subtotal += CleanCoal.value[it]
    }
  }
  changeProductivity(index)
}

const changeProductivity = (index) => {
  console.log("index", index);
  // 遍历精煤
  let jm = 0
  let key = ''
  for (let it of dataTitleFirst.value) {
    if (it.i == index) {
      // console.log('it', it);
      jm += (CleanCoal.value[it.name] || 0)
      key = it.name
    }
  }
  let ym = 0
  for (let it of dataTitleSecond.value) {
    if (it.i == index) {
      // console.log('it--', (RawCoal.value));
      ym += (RawCoal.value[it.key] || 0)
    }
  }
  // console.log(ym, jm, key);

  if (ym == 0) {
    Productivity.value[key] = 100
  } else {
    Productivity.value[key] = ((jm / ym) * 100).toFixed(2)
  }

  let Subtotal = 0
  let count = 0
  for (let it of dataTitleFirst.value) {

    if (Number(Productivity.value[it.name])) {
      count += 1
      Subtotal += (Number(Productivity.value[it.name]))
    }
  }
  Productivity.value.Subtotal = (Subtotal / count).toFixed(2)
}

const changeAshContent = () => {
  let Subtotal = 0
  let count = 0
  for (let it of dataTitleFirst.value) {

    if (Number(AshContent.value[it.name])) {
      count += 1
      Subtotal += (Number(AshContent.value[it.name]))
    }
  }
  AshContent.value.Subtotal = (Subtotal / count).toFixed(2)
}

const changeMoisture = () => {
  let Subtotal = 0
  let count = 0
  for (let it of dataTitleFirst.value) {

    if (Number(Moisture.value[it.name])) {
      count += 1
      Subtotal += (Number(Moisture.value[it.name]))
    }
  }
  Moisture.value.Subtotal = (Subtotal / count).toFixed(2)
}
// 搜索按钮回调事件
function search(data) {
  console.log('search', data);
  GetMonthPlan(data.DateMonth).then(res => {
    console.log('res', res);
    let data = JSON.parse(res.data)
    if (data) {
      RawCoal.value = JSON.parse(data.RawCoalStr)  //原煤数量(吨)

      CleanCoal.value = JSON.parse(data.CleanCoalStr) // 精煤产量(吨)

      Productivity.value = JSON.parse(data.ProductivityStr) // 精煤产率(%)

      AshContent.value = JSON.parse(data.AshContentStr) // 精煤灰分(%)

      Moisture.value = JSON.parse(data.MoistureStr) // 精煤水分(%)

      Qualified.value = data.Qualified // 精煤媒质煤种合格率(%)

      ProcessPrice.value = data.ProcessPrice // 吨煤加工费/元

      Profit.value = data.Profit // 利润/元

      SaleMoney.value = data.SaleMoney //销售收入/元

    } else {
      RawCoal.value = {} //原煤数量(吨)

      CleanCoal.value = {} // 精煤产量(吨)

      Productivity.value = {} // 精煤产率(%)

      AshContent.value = {} // 精煤灰分(%)

      Moisture.value = {} // 精煤水分(%)

      Qualified.value = null // 精煤媒质煤种合格率(%)

      ProcessPrice.value = null // 吨煤加工费/元

      Profit.value = null// 利润/元

      SaleMoney.value = null //销售收入/元
    }
  })
}


// 保存
const handleSave = () => {
  console.log('保存', searchBoxRef.value.SearchData.DateMonth);

  let data = {
    Month: new Date(searchBoxRef.value.SearchData.DateMonth + '-01'), // 月份
    RawCoalStr: JSON.stringify(RawCoal.value),// 原煤数量(吨)
    CleanCoalStr: JSON.stringify(CleanCoal.value),// 精煤产量(吨)
    ProductivityStr: JSON.stringify(Productivity.value), // 精煤产率(%)
    AshContentStr: JSON.stringify(AshContent.value), // 精煤灰分(%)
    MoistureStr: JSON.stringify(Moisture.value), // 精煤水分(%)
    Qualified: Qualified.value, // 精煤媒质煤种合格率(%)
    ProcessPrice: ProcessPrice.value, // 吨煤加工费/元
    Profit: Profit.value, //利润/元
    SaleMoney: SaleMoney.value, // 销售收入/元
  }
  SaveMonthPlan(data).then(res => {
    console.log("SaveMonthPlan", res);
    if (res.code == 200) {
      ElMessage.success(res.msg)
      editState.value = false
    } else {
      ElMessage.warning(res.msg)
    }
  })
};

const handleEdit = () => {
  editState.value = true
}

onMounted(() => {

  GetMonthPlanTitle().then(res => {
    let data = JSON.parse(res.data)
    // console.log(data)
    dataTitleFirst.value = []
    dataTitleSecond.value = []
    for (let it in data) {
      let el = data[it]
      dataTitleFirst.value.push({ name: el.key, colspan: el.children.length, i: it })
      let arr = el.children.map(a => { return { key: a.Code, name: a.CoalType, i: it } })
      dataTitleSecond.value = dataTitleSecond.value.concat(arr)
    }
  })

  search({ DateMonth: moment().format('YYYY-MM') })
})

</script>
<style scoped>
.myTable {
  font-family: "Trebuchet MS", Arial, Helvetica, sans-serif;
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
}

th {
  min-width: 120px;
  height: 40px;
  padding: 3px 7px 2px 7px;
  border: 1px solid #a5a7a9;
  vertical-align: middle;
  background-color: #eaf2d3;
}

td {
  text-align: center;
  min-width: 120px;
  height: 40px;
  padding: 3px 7px 2px 7px;
  border: 1px solid #a5a7a9;
  vertical-align: middle;

}
</style>