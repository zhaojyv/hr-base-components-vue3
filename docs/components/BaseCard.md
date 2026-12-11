# BaseCard 卡片容器

通用卡片容器：白底、统一内边距与卡片间距；顶部可选操作区，内容由默认插槽传入。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseCard>
				<template #action>
					<el-button type="primary" size="small">新增</el-button>
					<el-button size="small">批量导入</el-button>
				</template>
				<div>2026 年 12 月考勤规则已生效，涉及 3 个部门、128 名员工。</div>
				<div>最后更新：张三（人力资源部） 2026-12-11</div>
			</BaseCard>
			<BaseCard>
				<div>不传 action 插槽时不渲染顶部操作区，仅展示内容。</div>
			</BaseCard>
		</div>
		<div class="demo-tip">卡片白底、内边距 18px，同组最后一张卡片自动去掉底部间距。</div>
	</div>
</ClientOnly>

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
