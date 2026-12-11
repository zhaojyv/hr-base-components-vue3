# BasePage 页面容器

统一页面内边距与纵向弹性布局的容器组件。典型页面结构：`BasePage` 内依次放 `BaseTableSearch`（搜索区）与 `BaseTable`（表格区），搜索区固定高度、表格区自动占满剩余高度。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="height: 300px; background: #f5f7fa">
			<BasePage>
				<BaseTip>页面容器统一内边距与纵向弹性布局：上方提示区固定高度，下方内容区自动占满剩余高度。</BaseTip>
				<div class="BaseTable">内容区（模拟表格区，对应内部 .BaseTable）：白底、可滚动，自动占满剩余高度。</div>
			</BasePage>
		</div>
		<div class="demo-tip">BasePage 根节点高度 100%，需放在有确定高度的父容器内；灰色底为父容器背景，可见统一内边距 10px。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<template>
	<BasePage>
		<BaseTableSearch :schema="searchSchema" @search="handleSearch" @reset="handleReset" />
		<BaseTable ref="tableRef" :columns="columns" :api="api.getList" />
	</BasePage>
</template>
```

## Props

| 属性名 | 类型      | 默认值 | 说明                           |
| ------ | --------- | ------ | ------------------------------ |
| title  | `string`  | `''`   | 存量契约，当前样式下不参与渲染 |
| fixed  | `boolean` | `true` | 存量契约，当前样式下不参与渲染 |

## Slots

| 插槽名  | 说明     |
| ------- | -------- |
| default | 页面内容 |

## 布局行为

- 根节点 `height: 100%`、`flex: 1`、`padding: 10px`、纵向 flex 布局；
- 内部 `.BaseTableSearch` 设 `flex-shrink: 0`，搜索区不被压缩；
- 内部 `.BaseTable` 设 `flex: 1`，白底、内边距 `10px 16px`、可滚动，表格自动撑满剩余高度；
- 适合放在宿主的 `#app` 内容区（父级需有确定高度，如 `height: 100vh` 的布局容器）。

## 注意事项

- `title`、`fixed` 仅为兼容存量调用方保留，传值无效果；
- 表格自动撑高依赖内部类名 `.BaseTable`，如需自定义布局请在 BasePage 内使用 BaseTable / BaseTableSearch。
