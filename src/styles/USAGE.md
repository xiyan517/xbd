// ============================================================
// 项目样式使用指南
// 说明如何使用新创建的统一样式
// ============================================================

/*

## 快速开始

所有通用样式已经在 index.less 中导入，您可以直接在 Vue 组件中使用。

## 文件说明

### 1. mixins.less
包含所有可复用的 Less 混入函数，通常在组件样式中使用。

示例：
```less
.my-form {
  :deep(.el-form-item) {
    .form-item-common();
  }
}
```

### 2. form.less
表单相关的预设类名和样式。

常用类：
- .form-common      - 表单基础样式（自动调整所有表单元素）
- .form-card        - 卡片式表单容器
- .form-row         - 表单行内布局
- .form-actions     - 表单操作按钮区域
- .form-field-hint  - 字段提示文本
- .form-readonly    - 只读字段显示

### 3. button.less
按钮相关的预设类名和样式。

常用类：
- .btn-control      - 通用按钮样式
- .btn-icon         - 方形图标按钮
- .btn-group        - 按钮组容器
- .btn-success/warning/danger/info - 状态按钮
- .btn-small/large  - 按钮大小

### 4. common.less
通用工具类。

常用类：
- 布局：.flex-row, .flex-column, .center, .v-center, .h-center
- 间距：.m-*, .p-*, .mb-* (xs, sm, md, lg, xl)
- 颜色：.bg-*, .text-*
- 文本：.text-ellipsis, .font-weight-*, .font-size-*
- 卡片：.card, .card-title, .card-header, .card-body, .card-footer
- 表格：.table-container, .table-bordered
- 标签：.tag, .tag-primary
- 其他：.rounded-*, .shadow-*

## 实际应用场景

### 场景 1: 表单对话框

```vue
<template>
  <el-dialog title="编辑">
    <div class="form-dialog form-common">
      <!-- 表单会自动适配所有样式 -->
      <el-form>
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <div class="form-actions">
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped lang="less">
.form-dialog {
  // 已从 form.less 导入基础样式，无需重复定义
}
</style>
```

### 场景 2: 添加按钮

```vue
<template>
  <!-- 方式1：使用工具类 -->
  <el-button class="btn-icon" type="primary">
    <i class="el-icon-plus"></i>
  </el-button>

  <!-- 方式2：按钮组 -->
  <div class="btn-group">
    <el-button type="primary">新增</el-button>
    <el-button>导入</el-button>
    <el-button>导出</el-button>
  </div>
</template>

<style scoped lang="less">
// 无需编写样式，直接使用类名即可
</style>
```

### 场景 3: 卡片容器

```vue
<template>
  <div class="card">
    <div class="card-header">
      <span class="card-title">数据统计</span>
      <div class="btn-group">
        <el-button size="small">刷新</el-button>
      </div>
    </div>
    <div class="card-body">
      <!-- 内容 -->
    </div>
  </div>
</template>

<style scoped lang="less">
// card 类及其变体已完整定义在 common.less 中
</style>
```

### 场景 4: 间距和布局

```vue
<template>
  <!-- 使用工具类组合 -->
  <div class="flex-row m-lg mb-xl">
    <div class="p-md bg-card rounded-lg">左侧</div>
    <div class="p-md bg-card rounded-lg flex-1">右侧</div>
  </div>

  <!-- 简单列表 -->
  <div class="flex-column gap-16">
    <div class="card" v-for="item in items" :key="item.id">
      {{ item.name }}
    </div>
  </div>
</template>

<style scoped lang="less">
// 所有工具类都已定义，直接使用即可
</style>
```

### 场景 5: 表单过滤栏

```vue
<template>
  <div class="form-filter form-common mb-lg">
    <el-form :model="filter" @submit.prevent="handleSearch">
      <el-form-item label="项目名称">
        <el-input v-model="filter.name" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="filter.status" />
      </el-form-item>
    </el-form>
  </div>
</template>

<style scoped lang="less">
// form-filter 已定义最大宽度，form-common 提供表单样式
</style>
```

## 迁移指南

### 从旧代码迁移到新样式

#### 旧方式（重复定义）
```vue
<style scoped lang="less">
.my-form {
  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--app-control-input-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }
}
</style>
```

#### 新方式（使用统一样式）
```vue
<style scoped lang="less">
.my-form {
  @extend .form-common;
  // 完全相同的样式！
}
</style>
```

或者直接在 HTML 中使用：
```vue
<template>
  <div class="form-common">
    <!-- 所有表单元素自动获得正确的样式 -->
  </div>
</template>
```

### 按钮迁移示例

#### 旧方式
```less
.my-btn {
  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: auto !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    border-radius: var(--app-filter-bar-radius);
  }
}
```

#### 新方式
```less
.my-btn {
  @extend .btn-control;
}
```

## CSS 变量参考

所有项目使用的 CSS 变量都定义在 `var.css` 中。
常用变量：

- `--design-w`: 设计稿宽度（1920）
- `--design-h`: 设计稿高度（1080）
- `--el-color-primary`: 主色
- `--app-control-btn-height`: 按钮高度
- `--app-control-input-height`: 输入框高度
- `--app-filter-bar-radius`: 圆角半径
- `--left-menu-bg-color`: 菜单背景色
- `--top-header-text-color`: 顶部文字颜色

## 工具类命名规则

### 尺寸单位
- xs: 4px
- sm: 8px
- md: 12px
- lg: 16px
- xl: 20px

### 颜色
- primary: 主色（蓝色）
- success: 成功（绿色）
- warning: 警告（黄色）
- danger: 危险（红色）
- info: 信息（浅蓝）

### 响应式
所有尺寸都使用 calc() 公式，基于设计稿尺寸（1920x1080）自动计算，
确保在不同分辨率下都能正确显示。

## 最佳实践

1. ✅ 优先使用预定义的工具类
2. ✅ 使用 @extend 继承现有样式类
3. ✅ 需要自定义时，使用 mixins.less 中的混入函数
4. ✅ 保持 CSS 变量的使用，便于主题切换
5. ❌ 避免重复定义已有的样式
6. ❌ 避免硬编码颜色值，使用 CSS 变量

*/
