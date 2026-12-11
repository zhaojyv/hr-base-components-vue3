# BaseTitle 区块标题

区块标题栏：左侧为色块（或图标插槽）、中间标题（`title` 属性或默认插槽）、右侧操作区插槽。颜色跟随 `--el-color-primary` 主题变量。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTitle title="考勤明细" />
		<BaseTitle title="排班列表">
			<template #icon>
				<BaseIcon icon="book" />
			</template>
			<template #action>
				<el-button type="primary" size="small">新增</el-button>
			</template>
		</BaseTitle>
		<BaseTitle>
			<span>自定义标题</span>
			<template #action>
				<el-button size="small">导出</el-button>
			</template>
		</BaseTitle>
		<div class="demo-tip">左侧色块与 icon 插槽互斥；标题支持 title 属性或默认插槽；颜色跟随 --el-color-primary 主题变量。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<template>
	<BaseTitle title="考勤明细" />

	<!-- 图标 + 右侧操作 -->
	<BaseTitle title="排班列表">
		<template #icon>
			<el-icon><Calendar /></el-icon>
		</template>
		<template #action>
			<el-button type="primary" size="small">新增</el-button>
		</template>
	</BaseTitle>

	<!-- 标题使用默认插槽 -->
	<BaseTitle>
		<span>自定义标题</span>
	</BaseTitle>
</template>
```

## Props

| 属性名 | 类型     | 默认值 | 说明                     |
| ------ | -------- | ------ | ------------------------ |
| title  | `string` | `''`   | 标题文字（默认插槽优先） |

## Slots

| 插槽名  | 说明                                  |
| ------- | ------------------------------------- |
| icon    | 左侧图标；提供时替代默认的色块标记    |
| default | 标题内容；提供时替代 `title` 文字     |
| action  | 右侧操作区（纵向居中，左侧留白 20px） |

## 注意事项

- 左侧色块尺寸 `5×16px`，图标区域固定 `20×20px`，两者互斥（有 `icon` 插槽时不再渲染色块）；
- 标题字号 16px、加粗、主色；组件底部自带 15px 间距。
