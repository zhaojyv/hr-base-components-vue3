# BaseCard 卡片容器

通用卡片容器：白底、统一内边距与卡片间距；顶部可选操作区，内容由默认插槽传入。

## 基础用法

```vue
<template>
	<BaseCard>
		<template #action>
			<el-button type="primary" size="small">新增</el-button>
		</template>
		<!-- 卡片内容 -->
	</BaseCard>
</template>
```

## Props / Events

无自定义 props 与事件。

## Slots

| 插槽名  | 说明                                   |
| ------- | -------------------------------------- |
| default | 卡片内容                               |
| action  | 顶部操作区（可选；不传时不渲染操作区） |

## 样式说明

- 白底、内边距 `18px`、底部间距 `10px`，同组最后一个卡片自动去掉底部间距；
- 操作区与内容间距 `10px`；
- 组件不修改内容区内表单元素的默认样式，表单留白由宿主项目自行控制。
