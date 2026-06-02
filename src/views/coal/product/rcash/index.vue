<template>
  <div>
    <el-card shadow="hover" v-loading="loadingTemplate" element-loading-text="加载模板中...">
      <template #header>
        <div class="card-header" style="display: flex">
          <el-date-picker
            :clearable="false"
            v-model="sheetData.Date"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            type="date"
            placeholder="请选择日期"
            :size="'default'"
            :disabled="isAppReadonly"
            @change="ChangeDate"
          />
          <span style="flex: 1; text-align: center">{{ ExcelTitle }}</span>
          <el-button
            v-show="!isAppReadonly"
            class="button"
            type="primary"
            @click="SaveJsonDataMode"
            plain
            :disabled="buttonDis"
            >保存模版</el-button
          >
          <el-button
            v-show="!isAppReadonly"
            class="button"
            type="primary"
            @click="SaveJsonData"
            plain
            :disabled="buttonDis"
            >保存</el-button
          >
        </div>
      </template>
      <MyUniverSheet
        ref="MyUniverSheetRef"
        luckySheetId="luckySheetId"
        :JsonData="JsonData"
        :ExcelTitle="ExcelTitle"
        :read-only="isAppReadonly"
      />
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import moment from "moment";
import { ElMessage } from "element-plus";
import { useRoute } from "vue-router";
import MyUniverSheet from "./MyUniverSheet.vue";
const route = useRoute();
/** App WebView 仅当明确传 `readonly=1` / `true` 时为只读（避免异常 query 误判） */
const isAppReadonly = computed(() => {
  const raw = route.query.readonly as unknown
  const v = Array.isArray(raw) ? raw[0] : raw
  if (v === "1" || v === 1) return true
  return String(v ?? "").toLowerCase() === "true"
})
const ExcelTitle = ref("原煤灰分数据");
import { SaveRcAsh, GetJsonData, RcAshFlowAdds } from "@/api/excelRcAsh";
import { NewSaveJsonMode, GetNewModeExcel } from "@/api/cdressing";
const sheetData = ref({
  Id: "",
  Date: moment().format("YYYY-MM-DD"),
  JsonStr: "",
  DataType: ExcelTitle.value,
  UserId: "",
});

const modelRemark = ref({
  wset: { beginRow: 2, begincolumn: 0, endRow: 18, endColumn: 7 },
  east: { beginRow: 22, begincolumn: 0, endRow: 27, endColumn: 6 },
}) as any; // 模版携带的备注

const MyUniverSheetRef = ref();
const JsonData = ref("");
const buttonDis = ref(false);
/** 仅拉取「最新模板」时遮罩；拉历史业务数据不遮表格，避免无法点击单元格 */
const loadingTemplate = ref(false);

// 保存数据
function SaveJsonData() {
  sheetData.value.Date = moment(sheetData.value.Date).format("YYYY-MM-DD");

  let wset = modelRemark.value.wset;
  let east = modelRemark.value.east;

  let arr1 = MyUniverSheetRef.value.GetCellsValue(
    wset.beginRow,
    wset.begincolumn,
    wset.endRow,
    wset.endColumn
  );
  let arr2 = MyUniverSheetRef.value.GetCellsValue(
    east.beginRow,
    east.begincolumn,
    east.endRow,
    east.endColumn
  );
  let json = JSON.stringify({
    wset: arr1,
    east: arr2,
  });

  const saveData = {
    ...sheetData.value,
    JsonStr: json,
  };
  buttonDis.value = true;
  SaveRcAsh(saveData).then((res: any) => {
    ElMessage.success(res.msg);
    buttonDis.value = false;
  });
  // 灰分数据

  let RcAshFlowArr = [] as any;
  let arr3 = MyUniverSheetRef.value.GetCellsValue(
    wset.beginRow,
    wset.begincolumn,
    wset.endRow - 1,
    wset.endColumn + 1
  );
  let arr4 = MyUniverSheetRef.value.GetCellsValue(
    east.beginRow,
    east.begincolumn,
    east.endRow,
    east.endColumn + 1
  );
  for (let i = 0; i < arr3.length; i++) {
    let item = arr3[i];
    let el = {
      FlowDate: sheetData.value.Date,
      AreaCode: "west",
      RcoalCode: item[0] || "",
      RcoalName: item[1] || "",
      Ash1: toSafeNumber(item[7]),
      Ash2: toSafeNumber(item[6]),
      Ash3: toSafeNumber(item[5]),
      Ash4: toSafeNumber(item[4]),
      AvgAsh: toSafeNumber(item[8]),
      AccruedAsh: toSafeNumber(item[3]),
    };
    RcAshFlowArr.push(el);
  }

  for (let i = 0; i < arr4.length; i++) {
    let item = arr4[i];
    // console.log(typeof item[7]);
    let el = {
      FlowDate: sheetData.value.Date,
      AreaCode: "east",
      RcoalCode: item[0] || "",
      RcoalName: item[1] || "",
      Ash1: toSafeNumber(item[6]),
      Ash2: toSafeNumber(item[5]),
      Ash3: toSafeNumber(item[4]),
      Ash4: toSafeNumber(item[3]),
      AvgAsh: toSafeNumber(item[7]),
      AccruedAsh: toSafeNumber(item[2]),
    };
    RcAshFlowArr.push(el);
  }
  //  保存灰分
  RcAshFlowAdds(RcAshFlowArr);
}

// 获取其他时间的数据
function ChangeDate(e: any) {
  // console.log(sheetData.value);
  sheetData.value = {
    Id: "",
    Date: e,
    JsonStr: "",
    DataType: ExcelTitle.value,
    UserId: "",
  };
  ChangeExcelModel();
}
onMounted(() => {
  const d = route.query.date;
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    sheetData.value.Date = d;
  }
  ChangeExcelModel();
});

const RCASH_SKIP_BIZ_OVERLAY_KEY = "rcash_skip_biz_overlay_once";

/** 业务 JsonStr 里的二维表是否「没有有效格子」，此时不应再执行覆盖（避免误清空） */
function isBizGridEffectivelyEmpty(grid: unknown): boolean {
  if (!grid || !Array.isArray(grid) || grid.length === 0) return true;
  return grid.every(
    (row) =>
      !row ||
      !Array.isArray(row) ||
      row.every((c) => c == null || String(c).trim() === "")
  );
}

/**
 * 在「当前日期最新模板」已渲染后调用：
 * - 若该日期已有业务保存（JsonStr 含 wset/east），则用纯文本覆盖 remark 对应区域（会冲掉该区域的样式/合并外观）
 * - 若无保存或网格为空，保持模板不变
 *
 * 保存模版成功后下一次刷新：跳过本次覆盖，便于看到与保存一致的完整模板（避免「刚保存模板刷新就变样」）。
 */
const GetData = () => {
  try {
    if (sessionStorage.getItem(RCASH_SKIP_BIZ_OVERLAY_KEY) === "1") {
      sessionStorage.removeItem(RCASH_SKIP_BIZ_OVERLAY_KEY);
      return;
    }
  } catch {
    /* empty */
  }

  const date = sheetData.value.Date;
  GetJsonData(date, ExcelTitle.value)
    .then(async (resJson: any) => {
      if (resJson.data != null && resJson.data != "null") {
        const data = JSON.parse(resJson.data);
        sheetData.value = { ...data };
        const sheetDetailData = JSON.parse(data.JsonStr);
        const arr1 = sheetDetailData.wset;
        const arr2 = sheetDetailData.east;

        if (isBizGridEffectivelyEmpty(arr1) && isBizGridEffectivelyEmpty(arr2)) {
          return;
        }

        await nextTick();
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );
        const wset = modelRemark.value.wset;
        const east = modelRemark.value.east;
        await MyUniverSheetRef.value.SetCellsValue(
          wset.beginRow,
          wset.begincolumn,
          arr1
        );
        await MyUniverSheetRef.value.SetCellsValue(
          east.beginRow,
          east.begincolumn,
          arr2
        );
      }
    })
    .catch(() => {
      ElMessage.warning("历史数据接口异常，已仅显示模板");
    });
};

// 获取模版：按日期拉「最新模板」→ init 渲染 → 再 GetData 叠业务保存（若有）
const ChangeExcelModel = () => {
  loadingTemplate.value = true;
  GetNewModeExcel(ExcelTitle.value, sheetData.value.Date)
    .then((res: any) => {
      const data = res?.data?.data;
      if (!data) {
        JsonData.value = "";
        nextTick(() => {
          Promise.resolve(MyUniverSheetRef.value?.init?.()).finally(() => {
            loadingTemplate.value = false;
          });
        });
        ElMessage.warning("未获取到服务端模板，已使用空模板");
        return;
      }
      JsonData.value = data.jsonStr || "";
      modelRemark.value = data.remark ? JSON.parse(data.remark) : modelRemark.value;
      nextTick(() => {
        MyUniverSheetRef.value
          .init()
          .then(() => {
            loadingTemplate.value = false;
            GetData();
          })
          .catch(() => {
            loadingTemplate.value = false;
          });
      });
    })
    .catch(() => {
      JsonData.value = "";
      loadingTemplate.value = false;
      nextTick(() => {
        MyUniverSheetRef.value?.init?.();
      });
      ElMessage.warning("模板接口不可用(404)，请联系后端或先维护模板数据");
    });
};

// 保存模版
function SaveJsonDataMode() {
  // 获取当前excel数据
  const rawRowData = MyUniverSheetRef.value.getSheetData();
  const firstColumn = rawRowData.map((row: string[]) => row[0] ?? "");

  let sheetRemark = {
    wset: { beginRow: 2, begincolumn: 0, endRow: 18, endColumn: 7 },
    east: { beginRow: 22, begincolumn: 0, endRow: 27, endColumn: 6 },
  };
  let iswset = true;
  for (let i = 0; i < firstColumn.length; i++) {
    let item = firstColumn[i].replace(/\s+/g, "");
    if (iswset) {
      if (item == "编码") {
        sheetRemark.wset.beginRow = i + 1;
      } else if (item == "小计") {
        sheetRemark.wset.endRow = i;
        iswset = false;
      }
    } else {
      if (item == "编码") {
        sheetRemark.east.beginRow = i + 1;
      } else if (item == "") {
        sheetRemark.east.endRow = i;
      }
    }
  }
  let JsonStr = JSON.stringify(MyUniverSheetRef.value.GetJsonData());
  let data = {
    Remark: JSON.stringify(sheetRemark),
    TypeStr: ExcelTitle.value,
    JsonStr,
  };
  NewSaveJsonMode(data).then((res: any) => {
    ElMessage.success(res.data);
    try {
      sessionStorage.setItem(RCASH_SKIP_BIZ_OVERLAY_KEY, "1");
    } catch {
      /* empty */
    }
  });
}

function toSafeNumber(value: any): number {
  const num = Number(value);
  return isFinite(num) ? num : 0;
}
</script>
<style scoped lang="less"></style>
