# BaseTitle 区块标题

区块标题栏：左侧为色块（或图标插槽）、中间标题（`title` 属性或默认插槽）、右侧操作区插槽。颜色跟随 `--el-color-primary` 主题变量，纯展示组件，不含任何交互逻辑。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTitle title="考勤明细" />
		<BaseTitle title="排班列表">
			<template #icon>
				<BaseIcon icon="book" />
			</template>
			<template #action>
				<el-button
					type="primary"
					size="small"
				>
					新增
				</el-button>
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

## 适用场景

- 卡片、页面分区上方的区块标题（色块 + 文字）；
- 标题右侧需要放「新增 / 导出 / 刷新」等操作；
- 需要图标代替色块的场景（`icon` 插槽）；
- 不适合：页面级主标题（应使用 `h1` / `h2` 等语义标签）、需要点击折叠的分组头。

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

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 1. 用 BaseIcon 替换默认色块

`icon` 插槽提供内容后不再渲染左侧色块；图标容器固定 `20×20` 并水平垂直居中，[BaseIcon](./BaseIcon.md) 的默认尺寸正好适配：

<ClientOnly>
	<div class="demo-block">
		<BaseTitle title="文件列表">
			<template #icon>
				<BaseIcon :icon="titleIcon" :size="18" />
			</template>
		</BaseTitle>
		<div style="margin-top: 8px">
			<el-radio-group v-model="titleIcon" size="small">
				<el-radio-button value="PDF">PDF</el-radio-button>
				<el-radio-button value="DOCX">DOCX</el-radio-button>
				<el-radio-button value="book">book</el-radio-button>
			</el-radio-group>
		</div>
		<div class="demo-tip">当前图标：{{ titleIcon }}；提供 icon 插槽后左侧色块不再渲染，图标容器固定 20×20 居中。</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseTitle title="文件列表">
		<template #icon>
			<BaseIcon icon="PDF" :size="18" />
		</template>
	</BaseTitle>
</template>
```

### 2. 卡片内的区块标题 + 操作区

放进 [BaseCard](./BaseCard.md) 时，标题自带的 `15px` 底部间距就是标题与内容的间距：

<ClientOnly>
	<div class="demo-block">
		<BaseCard>
			<BaseTitle title="考勤规则">
				<template #action>
					<el-button link type="primary" @click="reloadTitleCard">刷新</el-button>
					<el-button link type="primary" @click="editTitleCard">编辑</el-button>
				</template>
			</BaseTitle>
			<div>{{ titleCardContent }}</div>
		</BaseCard>
		<div class="demo-tip">{{ titleCardTip }}</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseCard>
		<BaseTitle title="考勤规则">
			<template #action>
				<el-button link type="primary" @click="reload">刷新</el-button>
				<el-button link type="primary" @click="openEditor">编辑</el-button>
			</template>
		</BaseTitle>
		<div>2026 年 12 月考勤规则已生效，涉及 3 个部门、128 名员工。</div>
	</BaseCard>
</template>
```

### 3. 默认插槽自定义标题内容

默认插槽优先级高于 `title`，适合「标题 + 数量徽标」这类组合；`action` 插槽仍可同时使用：

<ClientOnly>
	<div class="demo-block">
		<BaseTitle title="（title 属性会被默认插槽覆盖）">
			<span>排班列表</span>
			<el-tag type="primary" size="small" style="margin-left: 8px">{{ staffCount }} 人</el-tag>
			<template #action>
				<el-button size="small" @click="staffCount += 8">新增 8 人</el-button>
				<el-button size="small" @click="handleStaffExport">导出</el-button>
			</template>
		</BaseTitle>
		<div class="demo-tip">
			默认插槽优先于 title 属性；徽标当前 {{ staffCount }} 人，「导出」已点击 {{ staffExportCount }} 次{{ staffExportTip ? `（${staffExportTip}）` : '' }}。
		</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseTitle>
		<span>排班列表</span>
		<el-tag type="primary" size="small" style="margin-left: 8px">128 人</el-tag>
		<template #action>
			<el-button size="small">导出</el-button>
		</template>
	</BaseTitle>
</template>
```

## Props

| 属性名 | 类型     | 默认值 | 说明                                 |
| ------ | -------- | ------ | ------------------------------------ |
| title  | `string` | `''`   | 标题文字；提供了默认插槽时以插槽为准 |

其余属性（`class`、`style` 等）按默认行为落在根节点 `div.BaseTitle` 上。

## Events

无自定义事件。`action` 区内的按钮 / 链接自行绑定事件。

## Slots

| 插槽名  | 说明                                  |
| ------- | ------------------------------------- |
| icon    | 左侧图标；提供时替代默认的色块标记    |
| default | 标题内容；提供时替代 `title` 文字     |
| action  | 右侧操作区（垂直居中，左侧留白 20px） |

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**结构**：根节点是 `display: flex`、`align-items: center`、`justify-content: space-between` 的三段式布局：

| 区域 | 渲染条件 | 样式 |
| --- | --- | --- |
| 左侧标记 | 有 `icon` 插槽 → `.icon`；否则 `.line` | `.line`：`5×16px` 主色块；`.icon`：`20×20px` 居中、主色、右间距 10px |
| 标题 | 有默认插槽 → 插槽内容；否则 `title` | `.text`：`flex: 1`、16px、加粗、主色 |
| 右侧操作 | `action` 插槽；容器始终渲染 | `.slot`：`padding-left: 20px`，无内容时只占这 20px 留白 |

**互斥关系**：`icon` 插槽存在时不渲染色块，两者不会同时出现。

**标题溢出**：`.text` 是 `flex: 1`，长标题在剩余宽度内换行（不省略、不出现横向滚动），右侧操作区始终贴右。

**间距**：根节点自带 `margin-bottom: 15px`、`line-height: 32px`；连续多个 `BaseTitle` 之间也会有 15px 间距。

**主题**：色块、图标容器、标题文字统一使用 `var(--el-color-primary)`，`setTheme()` 换主题色后自动跟随。

**状态**：没有加载、禁用、折叠、选中状态；`title` 与默认插槽都为空时只渲染左侧色块与右侧操作区。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么 `title` 没有显示？ | 只要默认插槽有内容（任何元素，哪怕是个空 `span`）就会替代 `title`；标签之间只有换行 / 空白时不构成插槽 |
| 为什么 `icon` 插槽里的图标不显示？ | `icon` 插槽已生效（色块消失说明生效）；图标不显示通常是 sprite 未注册或 `icon` 名称不对，见 [BaseIcon 常见问题](./BaseIcon.md) |
| 色块和图标能同时显示吗？ | 不能，有 `icon` 插槽时不渲染色块 |
| 想改标题颜色 / 字号怎么办？ | 颜色走 `var(--el-color-primary)`，改主题色即可；字号 16px 写在 scoped 样式里，宿主同名类特异性不足，需要更高特异性或 `!important` |
| 为什么右侧操作区离标题很远？ | 标题 `.text` 是 `flex: 1` 撑满中间，操作区被推到最右（`space-between`），属于预期布局 |
| 长标题会被省略成「…」吗？ | 不会，标题在剩余宽度内换行；需要单行省略请自己在默认插槽里写带 `text-overflow` 的容器 |
| 放进 `BaseCard` 后标题与内容间距是多少？ | 标题自带 `margin-bottom: 15px`，不需要再额外加间距 |
| 能做成可点击折叠的分组头吗？ | 不支持，组件无交互逻辑；需要折叠时把内容用 `v-show` 包起来，并在 `action` 插槽放切换按钮 |

## 相关组件

- [BaseIcon](./BaseIcon.md)：`icon` 插槽里的图标；
- [BaseCard](./BaseCard.md)：区块标题最常出现的容器；
- [BaseAction](./BaseAction.md)：页面级操作栏（`BaseTitle` 的 `action` 适合区块级操作）；
- [BasePage](./BasePage.md)：页面容器。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 用 BaseIcon 替换默认色块演示 */
const titleIcon = ref('PDF')

/** 卡片内的区块标题 + 操作区演示 */
const titleCardRefreshCount = ref(0)
const titleCardTip = ref('点击标题右侧的「刷新 / 编辑」查看交互反馈')
const titleCardContent = computed(
	() => `2026 年 12 月考勤规则已生效，涉及 3 个部门、128 名员工（第 ${titleCardRefreshCount.value + 1} 次加载）。`
)

function formatNow(): string {
	return new Date().toLocaleTimeString('zh-CN', { hour12: false })
}

function reloadTitleCard(): void {
	titleCardRefreshCount.value += 1
	titleCardTip.value = `已刷新（模拟）：${formatNow()} 重新加载考勤规则`
}

function editTitleCard(): void {
	titleCardTip.value = `已打开编辑（模拟），操作时间 ${formatNow()}`
}

/** 默认插槽自定义标题内容演示 */
const staffCount = ref(128)
const staffExportCount = ref(0)
const staffExportTip = ref('')

function handleStaffExport(): void {
	staffExportCount.value += 1
	staffExportTip.value = `已模拟导出 ${staffCount.value} 人排班`
}
</script>
