<template>
  <div :class="prefixCls">
    <div :class="`${prefixCls}__fields`">
      <div v-for="(item, index) in searchList.quck" :key="index" :class="`${prefixCls}__field`">
        <span v-if="item.label && !item.hideLabel" :class="`${prefixCls}__label`">{{ item.label }}</span>
        <span v-if="item.type == 'input'">
          <el-input
            v-model="SearchData[item.key]"
            :style="fieldWidthStyle(item)"
            :placeholder="item.placeholder"
            :clearable="item.isclarable"
          />
        </span>
        <span v-else-if="item.type == 'select'">
          <el-select
            v-model="SearchData[item.key]"
            :style="fieldWidthStyle(item)"
            :popper-class="selectPopperClass"
            :empty-values="[null, undefined, '']"
            :value-on-clear="null"
            :clearable="item.isclarable"
            filterable
            :placeholder="item.placeholder"
          >
            <el-option v-for="el in item.options" :key="el.value" :label="el.label" :value="el.value" />
          </el-select>
        </span>
        <span v-else-if="item.type == 'timepick'">
          <el-date-picker
            v-model="SearchData[item.key]"
            type="daterange"
            :style="fieldWidthStyle(item)"
            :popper-class="datePopperClass"
            :clearable="item.isclarable"
            unlink-panels
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          />
        </span>
        <span v-else-if="item.type == 'date'">
          <el-date-picker
            v-model="SearchData[item.key]"
            type="date"
            :style="fieldWidthStyle(item)"
            :popper-class="datePopperClass"
            placeholder="选择日期"
            :disabled-date="disabledDate"
            :shortcuts="shortcuts"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
          />
        </span>
        <span v-else-if="item.type == 'y-ypicker'">
          <el-date-picker
            v-model="SearchData[item.key]"
            type="yearrange"
            :style="fieldWidthStyle(item)"
            :popper-class="datePopperClass"
            range-separator="-"
            start-placeholder="开始年份"
            end-placeholder="结束年份"
            :shortcuts="shortcuts_YY"
            value-format="YYYY"
            :clearable="item.isclarable"
          />
        </span>
        <span v-else-if="item.type == 'm-mpicker'">
          <el-date-picker
            v-model="SearchData[item.key]"
            type="monthrange"
            :style="fieldWidthStyle(item)"
            :popper-class="datePopperClass"
            range-separator="-"
            start-placeholder="开始月份"
            end-placeholder="月份"
            value-format="YYYY-MM"
            :clearable="item.isclarable"
          />
        </span>
        <span v-else-if="item.type == 'yearpick'">
          <el-date-picker
            v-model="SearchData[item.key]"
            type="year"
            :style="fieldWidthStyle(item)"
            :popper-class="datePopperClass"
            placeholder="选择年份"
            value-format="YYYY"
            :clearable="item.isclarable"
          />
        </span>
        <span v-else-if="item.type == 'monthpick'">
          <el-date-picker
            v-model="SearchData[item.key]"
            type="month"
            :style="fieldWidthStyle(item)"
            :popper-class="datePopperClass"
            placeholder="选择月份"
            value-format="YYYY-MM"
            :clearable="item.isclarable"
            @change="handleFilter"
          />
        </span>
        <span v-else-if="item.type == 'radiobtn'" :class="`${prefixCls}__tabs-wrap`">
          <div :class="`${prefixCls}__tabs`">
            <button
              v-for="el in item.options"
              :key="String(el.value)"
              type="button"
              :class="[
                `${prefixCls}__tab`,
                { [`${prefixCls}__tab--active`]: SearchData[item.key] === el.value }
              ]"
              @click="onTabSelect(item, el.value)"
            >
              {{ el.label }}
            </button>
          </div>
        </span>
        <span v-else-if="item.type == 'time'"></span>
        <span v-else></span>
      </div>
    </div>
    <div v-if="searchList.quck.length > 0" :class="`${prefixCls}__actions`">
      <el-button type="primary" @click="handleFilter">查询</el-button>
      <el-button v-if="showReset" @click="handleReset">重置</el-button>
    </div>
  </div>
</template>
<script setup>
import { ElOption, ElSelect, ElDatePicker } from 'element-plus';
import { ref, onMounted } from 'vue';
import moment from 'moment';
import { useDesign } from '@/hooks/web/useDesign'

const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('searchbox');
const selectPopperClass = `${prefixCls}-select-popper`;
const datePopperClass = `${prefixCls}-datepicker-popper`;

/** 稿面 px / 纯数字 → calc(N * 100vw / --design-w)；已是 calc/vw/% 则原样返回 */
const resolveArtboardWidth = (width) => {
  if (width == null || width === '') return undefined
  const s = String(width).trim()
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(px)?$/i)
  if (m) return `calc(${m[1]} * 100vw / var(--design-w))`
  return s
}

const fieldWidthStyle = (item) => {
  const custom = resolveArtboardWidth(item?.width)
  if (custom) return { width: custom }
  const rangeTypes = ['timepick', 'y-ypicker', 'm-mpicker']
  if (rangeTypes.includes(item?.type)) {
    return { width: 'var(--app-searchbox-daterange-width)' }
  }
  const dateTypes = ['date', 'yearpick', 'monthpick']
  if (dateTypes.includes(item?.type)) {
    return { width: 'var(--app-filter-date-width)' }
  }
  return { width: 'var(--app-searchbox-input-width)' }
}

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  /** 是否显示重置按钮 */
  showReset: {
    type: Boolean,
    default: true,
  },
  /** 重置后是否自动触发 search（便于列表刷新） */
  resetSearch: {
    type: Boolean,
    default: true,
  },
  searchList: {
    type: Object,
    default: () => {
      return {
        quck: [
          { type: 'input', placeholder: '描述信息', label: '输入框', key: 'input', isclarable: false, default: '' },
          {
            type: 'select',
            placeholder: '描述信息',
            label: '下拉框',
            key: 'select',
            isclarable: false,
            url: '',
            options: [
              { label: '选项1', value: '1' },
              { label: '选项2', value: '2' },
              { label: '选项3', value: '3' },
            ],
            default: '',
          },
          { type: 'timepick', label: '时间选择', key: 'timepick', isclarable: false },
          { type: 'date', label: '日期选择', key: 'date', isclarable: false },
        ],
      };
    },
  },
});
const SearchData = ref({});
const emit = defineEmits(['search', 'reset']);

const getFieldDefault = (el) => {
  if (el.default !== undefined && el.default !== null) return el.default
  if (el.type === 'timepick') {
    return [moment().format('YYYY-MM-DD'), moment().format('YYYY-MM-DD')]
  }
  return ''
}

const initSearchData = () => {
  const next = {}
  for (const el of props.searchList.quck || []) {
    next[el.key] = getFieldDefault(el)
  }
  SearchData.value = next
}

onMounted(() => {
  initSearchData()
});

//#region 2024-08-12 新增
const handleFilter = () => {
  emit('search', SearchData.value);
};

const onRadioChange = (item) => {
  if (item.changeSearch !== false) {
    handleFilter()
  }
};

const onTabSelect = (item, value) => {
  if (SearchData.value[item.key] === value) return
  SearchData.value[item.key] = value
  onRadioChange(item)
};

const handleReset = () => {
  initSearchData()
  emit('reset', SearchData.value)
  if (props.resetSearch) {
    emit('search', SearchData.value)
  }
};
//快捷选择日期
const shortcuts = [
  {
    text: '今天',
    value: new Date(),
  },
  {
    text: '昨天',
    value: () => {
      const date = new Date();
      date.setTime(date.getTime() - 3600 * 1000 * 24);
      return date;
    },
  },
  {
    text: '一周前',
    value: () => {
      const date = new Date();
      date.setTime(date.getTime() - 3600 * 1000 * 24 * 7);
      return date;
    },
  },
];
//快捷选择年份
const shortcuts_YY = [
  {
    text: '今年',
    value: [new Date(), new Date()],
  },
  {
    text: '过去五年',
    value: () => {
      const end = new Date();
      const start = new Date(new Date().setFullYear(new Date().getFullYear() - 5));
      return [start, end];
    },
  },
  {
    text: '未来五年',
    value: () => {
      const start = new Date();
      const end = new Date(new Date().setFullYear(new Date().getFullYear() + 5));
      return [start, end];
    },
  },
];
//禁选未来日期
const disabledDate = (time) => {
  return time.getTime() > Date.now();
};
//#endregion 2024-08-12 新增
defineExpose({
  SearchData,
  initSearchData,
  handleReset,
  handleFilter,
});
</script>
<style scoped lang="less">
@import url('../../../styles/element.less');

@prefix-cls: ~'@{namespace}-searchbox';

.@{prefix-cls} {
  /* 略小于全局筛选栏（稿面约 -1px 字号 / -3px 高度） */
  --app-filter-label-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-label-line-height: calc(20 * 100vh / var(--design-h));
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-filter-control-min-height-px: 28px;
  --app-filter-date-width: calc(132 * 100vw / var(--design-w));
  --app-searchbox-input-width: calc(168 * 100vw / var(--design-w));
  --app-searchbox-daterange-width: calc(260 * 100vw / var(--design-w));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-input-icon-size: calc(14 * 100vw / var(--design-w));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));
  --app-control-btn-icon-size: calc(14 * 100vw / var(--design-w));

  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--app-filter-bar-item-gap);
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  font-size: var(--app-filter-control-font-size);
  line-height: var(--app-filter-label-line-height);

  &__fields {
    display: inline-flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-start;
    gap: 0;
    min-width: 0;
  }

  &__field {
    display: inline-flex;
    align-items: center;
    margin-right: var(--app-filter-bar-item-gap);
    vertical-align: middle;

    &:last-child {
      margin-right: 0;
    }
  }

  &__label {
    margin-right: var(--app-searchbox-item-gap);
    font-size: var(--app-filter-label-font-size);
    font-weight: 400;
    line-height: var(--app-filter-label-line-height);
    color: var(--app-searchbox-label-color);
    white-space: nowrap;
  }

  &__actions {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: flex-end;
    gap: var(--app-control-btn-gap);
    margin-left: auto;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor) {
    vertical-align: middle;
  }

  :deep(.el-input__wrapper) {
    .el-control-input-wrapper();
  }

  :deep(.el-input__inner) {
    .el-control-input-inner();
  }

  :deep(.el-input) {
    .el-control-input-icons();
  }

  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    box-sizing: border-box;
  }

  :deep(.el-select__selection) {
    line-height: 1.5;
  }

  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--app-control-input-font-size);
    line-height: 1.5;
    padding-top: calc(2 * 100vh / var(--design-h));
    padding-bottom: calc(2 * 100vh / var(--design-h));
    box-sizing: border-box;
  }

  :deep(.el-date-editor) {
    height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));

    .el-input__wrapper {
      .el-control-input-wrapper();
      border-radius: var(--app-filter-bar-radius);
    }

    .el-input__inner {
      .el-control-input-inner();
    }

    .el-control-input-icons();
  }

  :deep(.el-button) {
    .el-control-button();
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    border-radius: var(--app-filter-bar-radius);
  }

  &__tabs-wrap {
    display: inline-flex;
    vertical-align: middle;
  }

  &__tabs {
    display: inline-flex;
    align-items: stretch;
    flex-shrink: 0;
    box-sizing: border-box;
    padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
    border: 1px solid #e4e7ed;
    border-radius: calc(4 * 100vw / var(--design-w));
    background: #fff;
    overflow: hidden;
  }

  &__tab {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-filter-control-height));
    padding: var(--app-control-btn-padding-y) calc(20 * 100vw / var(--design-w));
    border: none;
    border-radius: 0;
    background: transparent;
    font-size: max(13px, var(--app-filter-control-font-size));
    font-weight: 400;
    line-height: 1.4;
    color: #909399;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.2s, color 0.2s;

    &:hover:not(.@{prefix-cls}__tab--active) {
      color: #606266;
    }

    &--active {
      background: #e8f4ff;
      color: #1890ff;
      font-weight: 500;

      &:first-child {
        border-radius: calc(3 * 100vw / var(--design-w)) 0 0 calc(3 * 100vw / var(--design-w));
      }

      &:last-child {
        border-radius: 0 calc(3 * 100vw / var(--design-w)) calc(3 * 100vw / var(--design-w)) 0;
      }
    }
  }

  .el-select__tags {
    display: flex;
    flex-wrap: nowrap;
  }

  .el-select__tags-text {
    max-width: var(--app-searchbox-tags-text-max-width);
    display: inline-block;
    overflow: hidden;
    vertical-align: bottom;
    text-overflow: ellipsis;
  }
}
</style>

<style lang="less">
@import url('../../../styles/element.less');

@prefix-cls: ~'@{namespace}-searchbox';

/* 下拉/日期面板挂载到 body，需非 scoped */
.@{prefix-cls}-select-popper {
  .el-select-popper-common();
}

.@{prefix-cls}-datepicker-popper {
  .el-date-picker-popper-common();

  font-size: calc(13 * 100vw / var(--design-w));

  .el-picker-panel__shortcut,
  .el-date-table td .el-date-table-cell,
  .el-month-table td .cell,
  .el-year-table td .cell {
    font-size: calc(13 * 100vw / var(--design-w));
  }

  .el-picker-panel__shortcut {
    line-height: 1.5;
    padding: calc(6 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  }
}
</style>
