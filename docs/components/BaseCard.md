# BaseCard 卡片容器

通用卡片容器：白底、统一内边距与卡片间距，顶部可选操作区，内容由默认插槽传入。纯布局组件，不含标题、折叠或点击能力。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseCard>
				<template #action>
					<el-button
						type="primary"
						size="small"
					>
						新增
					</el-button>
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

## 适用场景

- 页面信息分区：规则说明、统计摘要、表单分组；
- 卡片顶部需要一排操作按钮（配合 `action` 插槽）；
- 多个卡片纵向排列，希望最后一张不带多余底部间距；
- 不适合：需要标题栏样式的区块（用 [BaseTitle](./BaseTitle.md) 放进卡片内）、可折叠 / 可拖拽卡片（组件无此能力）。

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

## 进阶用法

### 1. 卡片内组合区块标题与内容

`BaseCard` 只负责白底与内边距，需要「色块 + 标题 + 右侧操作」时把 [BaseTitle](./BaseTitle.md) 放进内容区：

```vue
<template>
	<BaseCard>
		<BaseTitle title="考勤规则">
			<template #action>
				<el-button link type="primary" @click="reload">刷新</el-button>
			</template>
		</BaseTitle>
		<div>2026 年 12 月考勤规则已生效，涉及 3 个部门、128 名员工。</div>
	</BaseCard>
</template>
```

### 2. 多卡片纵向排列

卡片自带 `margin-bottom: 10px`，父级最后一个子卡片会自动去掉底部间距，直接平铺即可：

```vue
<template>
	<div>
		<BaseCard>基础信息</BaseCard>
		<BaseCard>班次规则</BaseCard>
		<BaseCard>适用范围</BaseCard>
	</div>
</template>
```

### 3. 操作区按需显示

`action` 插槽是条件渲染的：用 `v-if` 控制 `<template #action>` 是否提供，可以避免「无权限时留一块空白操作区」：

```vue
<template>
	<BaseCard>
		<template v-if="canEdit" #action>
			<el-button type="primary" size="small" @click="openEditor">编辑</el-button>
		</template>
		<div>考勤规则内容</div>
	</BaseCard>
</template>
```

## Props

无自定义 props。`class`、`style` 等属性与 `@click` 等原生监听按默认行为落在根节点 `div.BaseCard` 上。

## Events

无自定义事件。`action` 区与内容区的事件由插槽内的元素自行绑定。

## Slots

| 插槽名  | 说明                                   |
| ------- | -------------------------------------- |
| default | 卡片内容                               |
| action  | 顶部操作区（可选；不传时不渲染操作区） |

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**外观**：背景 `var(--el-bg-color)`（白底，暗色主题自动变深）、`padding: 18px`、`margin-bottom: 10px`，无圆角与阴影。

**间距**：

| 场景             | 规则                                                              |
| ---------------- | ----------------------------------------------------------------- |
| 卡片之间         | 根节点 `margin-bottom: 10px`                                      |
| 同组最后一张     | `&:last-child { margin-bottom: 0 }`，仅当它是父级的最后一个子元素 |
| 操作区与内容之间 | `.cardAction` 自带 `margin-bottom: 10px`                          |

**操作区条件渲染**：内部判断 `$slots.action`，未提供该插槽时完全不渲染 `.cardAction` 节点；提供了插槽（哪怕内容为空）就会渲染出一个带 `10px` 下边距的空节点。

**内容样式**：组件不修改内容区表单、表格的默认样式，留白与宽度由宿主自行控制。

**状态**：没有加载、禁用、空态、折叠状态，也没有点击反馈（需要点击请监听根节点 `@click`）。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么最后一张卡片底部还有间距？ | `&:last-child` 只在卡片是父级最后一个子元素时生效；卡片后面还有分页、占位、其他节点时，`margin-bottom: 10px` 会保留，需要宿主自行覆盖 |
| 为什么传了空的 `action` 插槽还多出一点空白？ | 插槽存在即渲染 `.cardAction`（带 `margin-bottom: 10px`）；用 `v-if` 控制插槽本身是否提供（见「进阶用法 3」） |
| 卡片背景在暗色主题下会变吗？ | 会，背景使用 `var(--el-bg-color)`，跟随 Element Plus 主题变量 |
| 卡片内的表格横向溢出怎么办？ | 卡片有 `18px` 内边距且不裁剪溢出内容，宽表格会撑破卡片；给内容区加 `overflow: auto` 或换用 `BasePage` 的 `.BaseTable` 布局 |
| 卡片能点击 / 折叠 / 拖拽吗？ | 都不支持，组件只提供白底与内边距；需要点击给根节点加 `@click`，折叠自己用 `v-show` 包内容 |
| 卡片之间的 `10px` 间距能改吗？ | 根节点样式为 scoped，宿主同名类特异性不足；需要更高特异性或 `!important` 覆盖 |
| 卡片里需要标题栏必须用 BaseTitle 吗？ | 不是必须的，也可以用原生 `h3`；只是 `BaseTitle` 自带色块、主色和右侧操作区，视觉更统一 |

## 相关组件

- [BaseTitle](./BaseTitle.md)：卡片内的区块标题与右侧操作区；
- [BaseAction](./BaseAction.md)：卡片外的页面级操作栏（自带白底，通常不与卡片嵌套）；
- [BasePage](./BasePage.md)：卡片所在的页面容器；
- [BaseTable](./BaseTable.md)：需要表格布局时优先用 BasePage + `.BaseTable`，而不是卡片。
