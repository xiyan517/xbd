// ============================================================
// Element Plus 样式统一迁移指南
// 说明如何用新的统一样式替代各个组件中的重复代码
// ============================================================

/*

## 概述

项目中存在大量重复的 Element Plus 组件样式定义（超过 50+ 个文件）。
现已统一整理到以下文件中：

### 新增文件
- `element.less` - Element Plus 组件混入和基础样式
- `popper.less` - 所有弹出层（Popper）样式
- `table.less` - 表格专用样式库

### 更新文件
- `index.less` - 新增导入顺序
- `USAGE.md` - 已更新

---

## 快速查找和替换

### 1. Select 下拉框样式

#### 旧方式 (各文件中重复 20+ 次)
```vue
<style lang="less" scoped>
.my-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(4 * 100vh / var(--design-h)) 0 calc(6 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(32px, calc(36 * 100vh / var(--design-h)));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }
}
</style>
```

#### 新方式
可以直接删除这些样式！如果需要自定义：

```less
.my-select-popper {
  .el-select-popper-common();
  // 添加自定义覆盖
}
```

或者在非 scoped 全局样式块中：
```less
// styles/popper.less 已定义
// 或在你的全局样式中
.my-custom-select-popper {
  @extend .v-searchbox-select-popper;
}
```

---

### 2. Input/Select 包装器样式

#### 旧方式 (各文件中重复 50+ 次)
```vue
<style scoped lang="less">
:deep(.el-input__wrapper),
:deep(.el-select__wrapper) {
  min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
  padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
  font-size: var(--app-control-input-font-size);
  border-radius: var(--app-filter-bar-radius);
  box-sizing: border-box;
  box-shadow: 0 0 0 1px var(--el-border-color) inset;
}

:deep(.el-select__wrapper.is-focused) {
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}

:deep(.el-date-editor.el-input) {
  height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));

  .el-input__wrapper {
    height: 100%;
  }
}
</style>
```

#### 新方式 - 方案 A (直接使用混入)
```less
:deep(.el-input__wrapper),
:deep(.el-select__wrapper) {
  .el-input-select-wrapper-common();
}
```

#### 新方式 - 方案 B (使用表单公用类)
```less
// 如果这是在表单中，直接用
.form-common {
  // 已包含所有 Input/Select 样式
}
```

---

### 3. 表格样式

#### 旧方式 (各文件中大量重复)
```vue
<style scoped lang="less">
.my-table {
  :deep(.el-table) {
    background-color: transparent;
    --el-table-border-color: transparent;
    --el-table-header-bg-color: var(--app-list-table-header-bg);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
    --el-table-tr-bg-color: var(--app-list-table-row-bg);
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell),
  :deep(.el-table__footer-wrapper .el-table__cell) {
    border: none !important;
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg) !important;
    color: var(--app-section-title-color) !important;
    font-weight: var(--app-section-title-font-weight);
    font-size: var(--app-filter-control-font-size);
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
  }

  :deep(.el-table__body .el-table__cell) {
    color: var(--app-section-title-color);
    font-size: var(--app-filter-control-font-size);
    padding: var(--app-list-table-cell-padding-y) var(--app-list-table-cell-padding-x);
    background-color: var(--app-list-table-row-bg) !important;
  }

  // ... 还有很多行 ...
}
</style>
```

#### 新方式 - 完全替换
```vue
<style scoped lang="less">
@import '@/styles/table.less';

.my-table {
  .app-list-table();
}
</style>
```

或者直接使用类：
```vue
<div class="table-list">
  <el-table><!-- 内容 --></el-table>
</div>
```

---

### 4. 工具栏按钮样式

#### 旧方式 (TablePage 及其他文件中重复 5+ 次)
```vue
<style scoped lang="less">
&__tool-btn.el-button.is-text {
  margin: 0;
  padding: calc(4 * 100vh / var(--design-h)) var(--tablepage-tool-btn-pad-x) !important;
  min-width: unset;
  height: auto;
  min-height: unset;
  font-size: var(--tablepage-tool-btn-font-size);
  line-height: 1.4;
  vertical-align: middle;
  box-sizing: border-box;
}

&__tool-btn--primary.el-button.is-text {
  color: var(--el-color-primary);

  &:hover, &:focus {
    color: color-mix(in srgb, var(--el-color-primary) 85%, #000);
  }
}

&__tool-btn--success.el-button.is-text {
  color: var(--el-color-success);

  &:hover, &:focus {
    color: color-mix(in srgb, var(--el-color-success) 85%, #000);
  }
}

// ... 还有 warning, danger, info ...
</style>
```

#### 新方式
```less
.my-tool-cell {
  @extend .table-tool-cell;
}

.my-tool-btn {
  @extend .table-tool-btn;

  &--primary {
    @extend .table-tool-btn--primary;
  }

  &--success {
    @extend .table-tool-btn--success;
  }

  // ... 等等
}
```

或直接在 HTML 中使用类名：
```vue
<div class="table-tool-cell">
  <el-button class="table-tool-btn table-tool-btn--primary">编辑</el-button>
  <el-button class="table-tool-btn table-tool-btn--danger">删除</el-button>
</div>
```

---

### 5. DatePicker 下拉框样式

#### 旧方式 (各文件中重复多次)
```vue
<style lang="less">
@prefix-cls: ~'@{namespace}-searchbox';

.@{prefix-cls}-datepicker-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-date-picker__header {
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }

  // ... 还有很多 ...
}
</style>
```

#### 新方式
这些样式已在 `popper.less` 中全局定义，无需在组件中重复！

如需覆盖，可以：
```less
.v-searchbox-datepicker-popper {
  // 自定义覆盖
}
```

---

## 按文件类型的迁移检查表

### 对话框/抽屉 (Dialog/Drawer)
- [ ] 检查是否有重复的 `.el-form-item` 样式
- [ ] 检查是否有重复的 `.el-input__wrapper` 样式
- [ ] 如果有表单，使用 `.form-common` 替代所有样式
- [ ] 检查是否有重复的 `.el-select-dropdown__item` 样式

示例迁移：
```vue
<!-- 旧 -->
<div class="my-dialog-form">
  <!-- 50+ 行样式代码 -->
</div>

<!-- 新 -->
<div class="form-common">
  <!-- 完全相同的样式效果！ -->
</div>
```

### 表格页面 (含 el-table 的页面)
- [ ] 检查是否有 `.app-list-table()` 混入或重复的表格样式
- [ ] 使用 `.table-list` 或 `.app-list-table()` 替代
- [ ] 检查工具栏按钮样式
- [ ] 使用 `.table-tool-btn` 和 `.table-tool-cell` 替代

示例迁移：
```vue
<!-- 旧：100+ 行样式 -->
<style scoped lang="less">
.my-page-table {
  :deep(.el-table) { /* ... 大量代码 ... */ }
  &__tool-btn { /* ... 大量代码 ... */ }
}
</style>

<!-- 新：只需要 3 行 -->
<style scoped lang="less">
.my-page-table {
  .app-list-table();
}
</style>
```

### 搜索/过滤组件
- [ ] 检查是否有自定义的 Select Popper 样式
- [ ] 检查是否有自定义的 DatePicker Popper 样式
- [ ] 如有自定义，通过覆盖主类来实现（见下面的高级用法）

---

## 高级用法

### 自定义 Popper 样式

如果需要针对特定组件的 Select Popper 定制样式：

#### 步骤 1: 在 HTML 中指定 popper-class
```vue
<el-select
  v-model="value"
  popper-class="my-custom-select-popper"
>
  <el-option value="1" label="选项1" />
</el-select>
```

#### 步骤 2: 在全局样式文件（popper.less）中定义
```less
.my-custom-select-popper {
  @extend .v-searchbox-select-popper;

  // 自定义覆盖
  .el-select-dropdown__item {
    font-size: calc(14 * 100vw / var(--design-w));
    // 其他自定义样式
  }
}
```

### 组合使用混入和类

表单组件中既需要用混入，又需要用类：

```vue
<style scoped lang="less">
@import '@/styles/form.less';

.my-form {
  // 使用混入获得完整的表单样式
  @extend .form-common;

  // 如果需要自定义某些地方
  :deep(.el-form-item__label) {
    // 覆盖默认值
    color: #666;
  }
}
</style>
```

---

## 检查清单 - 逐个文件迁移

### 已识别的重复文件列表

查找这些文件中的重复样式，按优先级迁移：

**高优先级（大量重复）**
- [ ] `src/views/System/User/component/dialog.vue` (50+ 行重复)
- [ ] `src/views/Electromechanical/*/\*.vue` (20+ 文件有相同样式)
- [ ] `src/views/smart-mgmt/**/component/\*.vue` (15+ 文件有相同样式)
- [ ] `src/views/ProductSBJK/**/*.vue` (10+ 文件有相同样式)

**中优先级（中等重复）**
- [ ] `src/components/SearchBox/src/index.vue`
- [ ] `src/components/TablePage/src/index.vue`
- [ ] `src/views/Safe/**/*.vue` (包含安全模块)

**低优先级（少量特殊样式）**
- [ ] 其他包含特殊样式的组件

---

## 验证迁移成功

迁移后应该检查：

1. ✅ 样式表视觉一致性（对比浏览器）
2. ✅ 响应式布局是否正常（检查不同分辨率）
3. ✅ 弹出层位置和样式是否正确
4. ✅ 表格行悬停、斑马纹等交互效果
5. ✅ 表单验证提示样式
6. ✅ 按钮悬停、禁用状态

---

## 常见问题解答

### Q: 为什么迁移后样式没有生效？
A: 检查：
1. 确保在 `index.less` 中已导入新文件
2. 确保样式文件的导入顺序正确（mixins 必须先导入）
3. 如果使用全局类，检查 HTML 中是否正确应用了类名
4. 使用浏览器 DevTools 检查是否有其他样式覆盖

### Q: 我的组件有特殊的样式需求？
A: 可以：
1. 使用 `@extend` 继承基础样式，然后添加覆盖
2. 使用混入函数，在参数中指定自定义值
3. 在全局 `popper.less` 中添加新的 Popper 类

### Q: 如何处理已弃用的变量？
A: 所有 CSS 变量都已在 `var.css` 中定义，保持不变，确保向后兼容。

### Q: 可以删除原来的样式吗？
A: 可以！但建议：
1. 先迁移和验证一小部分
2. 确认视觉效果一致后，再批量删除旧样式
3. 逐个文件迁移，避免一次性大改导致问题

---

## 总结

通过使用新的统一样式文件，可以：
- ✅ 减少代码重复 (消除 1000+ 行重复代码)
- ✅ 提高维护效率 (改一个地方，全局生效)
- ✅ 提升代码质量 (统一的样式标准)
- ✅ 加快开发速度 (直接使用预定义类)

*/
