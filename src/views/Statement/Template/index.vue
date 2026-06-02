<template>
  <div v-loading="loading">
    <el-card class="mb-16px">
      <span class="mr-10px">
        模板名称:
      </span>
      <el-select
v-model="searchData" filterable placeholder="请选择需要编辑的模板" style="width: 200px"
        @change="searchDataChange">
        <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>

      <el-button @click="SaveUniverModel" class="float-right" type="primary">保存</el-button>
    </el-card>
    <div id="univer"></div>
  </div>
</template>

<script setup lang="ts">
// 导入UniverJS项目中的各种样式文件
import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-formula/lib/index.css";
import '@univerjs/find-replace/lib/index.css';
import '@univerjs-pro/sheets-print/lib/index.css';

import { GetAllSheetTypeList, SaveSheetModules } from '@/api/onlineUniver'
import { SheetData } from './SHEET_DEMO'
// 导入UniverJS核心库和相关模块
import { LocaleType, Tools, Univer, UniverInstanceType } from "@univerjs/core";
import { defaultTheme, greenTheme } from "@univerjs/design";

// 导入UniverJS的各种插件
// 导入公式引擎插件，用于处理表格计算和函数
import { UniverFormulaEnginePlugin } from "@univerjs/engine-formula";
// 导入渲染引擎插件，用于将数据模型转换为可视化表示
import { UniverRenderEnginePlugin } from "@univerjs/engine-render";
// 导入UI插件，提供用户界面组件和交互
import { UniverUIPlugin } from "@univerjs/ui";
// 导入文档插件，支持文档的创建和编辑功能
import { UniverDocsPlugin } from "@univerjs/docs";
// 导入文档UI插件，为文档功能提供用户界面支持
import { UniverDocsUIPlugin } from "@univerjs/docs-ui";
// 导入表格插件，支持基本的表格操作和功能
import { UniverSheetsPlugin } from "@univerjs/sheets";
// 导入表格公式插件，为表格添加公式计算功能
import { UniverSheetsFormulaPlugin } from "@univerjs/sheets-formula";
// 导入表格UI插件，为表格功能提供用户界面支持
import { UniverSheetsUIPlugin } from "@univerjs/sheets-ui";

import { UniverFindReplacePlugin } from '@univerjs/find-replace';
import { UniverSheetsFindReplacePlugin } from '@univerjs/sheets-find-replace';
// import { UniverSheetsPrintPlugin } from '@univerjs-pro/sheets-print'
import { FUniver } from "@univerjs/facade";
// 导入表格数字格式插件
import { UniverSheetsNumfmtPlugin } from '@univerjs/sheets-numfmt';
// 导入表格数据验证插件
import { UniverSheetsDataValidationPlugin } from '@univerjs/sheets-data-validation';
// 导入表格禅编辑器插件
import { UniverSheetsZenEditorPlugin } from '@univerjs/sheets-zen-editor';
// 导入表格排序UI插件
import { UniverSheetsSortUIPlugin } from '@univerjs/sheets-sort-ui';
// 导入表格绘图UI插件
import { UniverSheetsDrawingUIPlugin } from '@univerjs/sheets-drawing-ui';


// 导入中文语言包
import DesignZhCN from '@univerjs/design/lib/locale/zh-CN.json';
import UIZhCN from '@univerjs/ui/lib/locale/zh-CN.json';
import DocsUIZhCN from '@univerjs/docs-ui/lib/locale/zh-CN.json';
import SheetsZhCN from '@univerjs/sheets/lib/locale/zh-CN.json';
import SheetsUIZhCN from '@univerjs/sheets-ui/lib/locale/zh-CN.json';
import SheetsFormulaZhCN from '@univerjs/sheets-formula/lib/locale/zh-CN.json';
import SheetsNumFmtZhCN from '@univerjs/sheets-numfmt/lib/locale/zh-CN.json';
import SheetsDataValidationZhCN from '@univerjs/sheets-data-validation/lib/locale/zh-CN.json';
import SheetsSortUiZhCN from '@univerjs/sheets-sort-ui/lib/locale/zh-CN.json';
import SheetsDrawingUiZhCN from '@univerjs/sheets-drawing-ui/lib/locale/zh-CN.json';
import FindReplaceZhCN from '@univerjs/find-replace/lib/locale/zh-CN.json';
import SheetsFindReplaceZhCN from '@univerjs/sheets-find-replace/lib/locale/zh-CN.json';
import { ElMessage, ElMessageBox } from "element-plus";
// import SheetsPrintPluginZhCN from '@univerjs-pro/sheets-print/lib/locale/zh-CN.json';
/**
 * 创建Univer实例并配置主题和语言
 */
const univer = new Univer({
  theme: defaultTheme,
  locale: LocaleType.ZH_CN,
  locales: {
    [LocaleType.ZH_CN]: Tools.deepMerge(
      DesignZhCN,
      UIZhCN,
      DocsUIZhCN,
      SheetsZhCN,
      SheetsUIZhCN,
      SheetsFormulaZhCN,
      SheetsNumFmtZhCN,
      SheetsDataValidationZhCN,
      SheetsSortUiZhCN,
      SheetsDrawingUiZhCN,
      FindReplaceZhCN,
      SheetsFindReplaceZhCN,
      // SheetsPrintPluginZhCN
    ),
  },
});

// 注册渲染引擎插件
univer.registerPlugin(UniverRenderEnginePlugin);

// 注册公式引擎插件
univer.registerPlugin(UniverFormulaEnginePlugin);

// 注册UI插件，并指定容器ID
univer.registerPlugin(UniverUIPlugin, { container: 'univer' });

// 注册文档插件，并设置滚动条属性
univer.registerPlugin(UniverDocsPlugin, { hasScroll: false });

// 注册文档UI插件
univer.registerPlugin(UniverDocsUIPlugin);

// 注册表格插件
univer.registerPlugin(UniverSheetsPlugin);

// 注册表格UI插件
univer.registerPlugin(UniverSheetsUIPlugin);

// 注册表格公式插件
univer.registerPlugin(UniverSheetsFormulaPlugin);

univer.registerPlugin(UniverSheetsNumfmtPlugin);
univer.registerPlugin(UniverSheetsDataValidationPlugin);
univer.registerPlugin(UniverSheetsZenEditorPlugin);
univer.registerPlugin(UniverSheetsSortUIPlugin);
univer.registerPlugin(UniverSheetsDrawingUIPlugin);
univer.registerPlugin(UniverFindReplacePlugin);
univer.registerPlugin(UniverSheetsFindReplacePlugin);
// univer.registerPlugin(UniverSheetsPrintPlugin);
// 创建一个类型为表格的工作区实例
// univer.createUnit(UniverInstanceType.UNIVER_SHEET, SheetData); // 有一定样式模板的
var unitId = univer.createUnit(UniverInstanceType.UNIVER_SHEET, {});
// console.log("unitId", unitId)
// FUniver.newAPI(univer)

const univerAPI = FUniver.newAPI(univer);

//#region 通用API 

// const disposable = univerAPI.onBeforeCommandExecute((command) => {
//   const { id, type, params } = command;
//   console.log("在命令执行前执行自定义逻辑")
//   // throw new Error('禁止编辑')
// })

// univerAPI.onCommandExecuted((command) => {
//   const { id, type, params } = command;
//   console.log("在命令执行后执行自定义逻辑");
// })

// 示例：5 秒后取消监听
// setTimeout(()=>{
//   // 取消监听
//   disposable.dispose();
// }, 5000);

// 执行命令
// univerAPI.executeCommand('sheet.command.set-range-values', {
//   value: { v: "Hello, Univer!" },
//   range: { startRow: 0, startColumn: 0, endRow: 0, endColumn: 0 }
// });
//#endregion 通用API

//#region  API 二次封装
// 获取表格数据
const SaveWorkbookData = () => {
  const activeWorkbook = univerAPI.getActiveWorkbook()
  const saveData = activeWorkbook?.save();
  // console.log("saveData--------->", saveData);
  return saveData
}
// 销毁表格
const DisposeWorkbook = (workbookId: string) => {
  if (!workbookId) return;
  univerAPI.disposeUnit(workbookId);
}

// 获取表格中的所有sheet信息
const GetAllSheetData = () => {
  const activeWorkbook = univerAPI.getActiveWorkbook();
  const sheets = activeWorkbook?.save().sheets;
  console.log("GetAllSheetData--------->", sheets);
  return sheets
}

// 获取指定表格信息
const GetSheetData = (sheetName: string) => {
  const activeWorkbook = univerAPI.getActiveWorkbook();
  const snapshot = activeWorkbook?.save().sheets as Object;
  const sheet1 = Object.values(snapshot).find((sheet) => {
    return sheet.name === sheetName
  })
  return sheet1
}

/**
 * 表格设置单一值
 * @param row 行从0开始
 * @param column 列从0开始
 * @param rowNum 横向赋值数量 默认为1个
 * @param columnNum 纵向赋值数量 默认为1个
 * @param value 值 / 公式 / 对象  "值" / "=SUM(A1:A5)" / { v: "Hello, Univer!" }
 */
const SetValue = (row: number, column: number, rowNum: number = 1, columnNum: number = 1, value: Object) => {
  const activeSheet = univerAPI.getActiveWorkbook()?.getActiveSheet();
  const range = activeSheet?.getRange(row, column, rowNum, columnNum);
  range?.setValue(value);
}

// 通过数组进行赋值
/**
 * 
 * @param startRow 开始行
 * @param starColumn 结束行
 * @param rowNum 横向赋值数量 默认为2个
 * @param columnNum 纵向赋值数量 默认为2个
 * @param values 数组
 */
const SetValues = (startRow: number, starColumn: number, rowNum: number = 2, columnNum: number = 2, values: [] | {}) => {
  const activeSheet = univerAPI.getActiveWorkbook()?.getActiveSheet();
  const range = activeSheet?.getRange(startRow, starColumn, rowNum, columnNum);
  range?.setValues(values);
  // range?.setValues([
  //   ['A1', 'B1'],
  //   ['A2', 'B2'],
  // ]);

  //   range?.setValues([
  //   [{ v: 'A1' }, { v: 'B1' }],
  //   [{ v: 'A2' }, { v: 'B2' }],
  // ]);

  //   range?.setValues({
  //   0: {
  //     0: 'A1',
  //     1: 'B1',
  //   },
  //   1: {
  //     0: 'A2',
  //     1: 'B2',
  //   },
  // });
}

// 获取表格中指定单元格的值
const GetValue = (row: number, column: number) => {
  const activeSheet = univerAPI.getActiveWorkbook()?.getActiveSheet();
  const range = activeSheet?.getRange(row, column);
  const value = range?.getValue();
  return value
}

// 获取表格中指定单元格数据详情
const GetCellData = (row: number, column: number) => {
  const activeSheet = univerAPI.getActiveWorkbook()?.getActiveSheet();
  const range = activeSheet?.getRange(row, column);
  const cellData = range?.getCellData();
  return cellData
}

//#endregion API 二次封装

// 单元格内数据属性详情 https://univer.ai/zh-CN/guides/sheet/getting-started/cell-data
// todo :打印，导入，导出三个功能需要自己写

//***************************以下为页面逻辑**********************************//
const searchData = ref("")
const options = ref([
  {
    label: '默认模板',
    value: '默认模板',
    json: "",
  }
])
const loading = ref(false)

const searchDataChange = (val) => {
  console.log("searchDataChange", val);
  let index = options.value.findIndex(item => item.value === val)
  let conJson = options.value[index].json
  if (!conJson) return
  DisposeWorkbook(unitId.getUnitId());
  // 从后台获取模板信息 展示到excel中
  setTimeout(() => {
    unitId = univer.createUnit(UniverInstanceType.UNIVER_SHEET, JSON.parse(conJson));
    // console.log(unitId)
  }, 500);
}
const SaveUniverModel = () => {
  // 保存当前表格数据
  const saveDataStr = JSON.stringify(SaveWorkbookData())
  ElMessageBox.prompt(`是否保存Excel模板请？确认模板名称。`, '保存模板', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputValue: searchData.value
  })
    .then(({ value }) => {
      if (value) {
        SaveSheetModules({ UniverType: "Sheet", ModulesName: value, ConfigJson: saveDataStr }).then((val) => {
          if (val.code == 200) {
            ElMessage({
              type: 'success',
              message: "保存成功!",
            })
          } else {
            ElMessage({
              type: 'warning',
              message: "保存失败",
            })
          }

        })
      } else {
        ElMessage({
          type: 'warning',
          message: '未填写模板名称!',
        })
      }
    })
    .catch(() => {
      ElMessage({
        type: 'info',
        message: '已取消!',
      })
    })
}
onMounted(() => {
  // 获取所有excel类型模板名称
  loading.value = true
  GetAllSheetTypeList("Sheet").then((val) => {
    if (val.code == 200) {
      if (val.data.length > 0)
        options.value = val.data
    } else {
      ElMessage.warning("获取模板失败")
    }
    loading.value = false
    // console.log("GetAllSheetTypeList", val)
  })
})

</script>

<style>
#univer {
  height: calc(75vh);
  border: 1px solid #ececec;
}
</style>