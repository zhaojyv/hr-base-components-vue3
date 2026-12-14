# BaseTip 通用提示条

白底加粗文案容器，用于页面顶部的规则说明、注意事项等提示。纯布局组件：没有 props，内容全部由默认插槽传入，只负责白底、内边距与加粗。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseTip>温馨提示：排班发布后将在次日凌晨生效，请提前确认班次信息。</BaseTip>
			<BaseTip>
				<span>1. 打卡数据以考勤机记录为准；</span>
				<span>2. 异常数据需在当月内处理。</span>
			</BaseTip>
		</div>
		<div class="demo-tip">白底加粗文案容器：单段说明直接写文本，多段说明在插槽内用 span 组织，组件只负责白底与加粗。</div>
	</div>
</ClientOnly>

## 适用场景

- 页面顶部（`BaseTableSearch` 上方）的规则、口径说明；
- 表单页 / 弹窗内的填写须知；
- 一段短文案 + 图标（如感叹号）的组合提示；
- 不适合：需要 `success` / `warning` / `error` 语义色或关闭按钮的提示（用 `el-alert`）。

## 基础用法

```vue
<BaseTip>温馨提示：排班发布后将在次日凌晨生效，请提前确认班次信息。</BaseTip>

<!-- 内容包含多段时用普通标签组织，组件只负责白底与加粗 -->
<BaseTip>
	<span>1. 打卡数据以考勤机记录为准；</span>
	<span>2. 异常数据需在当月内处理。</span>
</BaseTip>
```

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 1. 图标 + 文案

根节点是 `display: flex; align-items: center` 的横向容器，图标与文字各占一个 flex 项；默认没有间距，需要自己加 `gap`：

<ClientOnly>
	<div class="demo-block">
		<BaseTip :style="{ gap: tipIconGap + 'px' }">
			<el-icon><WarningFilled /></el-icon>
			<span>排班发布后次日凌晨生效，请提前确认班次信息</span>
		</BaseTip>
		<div style="margin-top: 8px; display: flex; align-items: center; gap: 12px; max-width: 420px">
			<span style="font-size: 12px; white-space: nowrap">gap：{{ tipIconGap }}px</span>
			<el-slider v-model="tipIconGap" :min="0" :max="16" :step="2" />
			<el-button size="small" @click="tipIconGap = 0">恢复默认</el-button>
		</div>
		<div class="demo-tip">根节点是 flex 横向容器，默认没有间距；gap=0 时图标与文字贴合，拖大 gap 即可看到间距变化。</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseTip style="gap: 6px">
		<el-icon><WarningFilled /></el-icon>
		<span>排班发布后次日凌晨生效</span>
	</BaseTip>
</template>
```

### 2. 提示条右侧放操作按钮

用 `margin-left: auto` 把按钮推到行尾：

<ClientOnly>
	<div class="demo-block">
		<BaseTip>
			<span>本月考勤数据将在 12-31 截止提交</span>
			<el-button
				link
				type="primary"
				:style="{ marginLeft: tipActionPush ? 'auto' : '0' }"
				@click="handleTipAction"
			>
				去处理
			</el-button>
		</BaseTip>
		<div style="margin-top: 8px">
			<el-button size="small" @click="tipActionPush = !tipActionPush">
				{{ tipActionPush ? '取消 margin-left: auto' : '设置 margin-left: auto' }}
			</el-button>
		</div>
		<div class="demo-tip">
			{{ tipActionPush ? '按钮已被推到行尾' : '按钮紧跟文字，未推到行尾' }}；「去处理」已点击
			{{ tipActionCount }} 次{{ tipActionTip ? `：${tipActionTip}` : '' }}。
		</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseTip>
		<span>本月考勤数据将在 12-31 截止提交</span>
		<el-button link type="primary" style="margin-left: auto">去处理</el-button>
	</BaseTip>
</template>
```

### 3. 语义色提示（错误 / 警告）

组件不带 `type`，需要语义色时用内联样式覆盖背景与文字色，样式属性会落在根节点上：

<ClientOnly>
	<div class="demo-block">
		<BaseTip :style="tipToneStyle">{{ tipToneText }}</BaseTip>
		<div style="margin-top: 8px">
			<el-radio-group v-model="tipTone" size="small">
				<el-radio-button value="danger">错误</el-radio-button>
				<el-radio-button value="warning">警告</el-radio-button>
				<el-radio-button value="success">成功</el-radio-button>
				<el-radio-button value="info">信息</el-radio-button>
			</el-radio-group>
		</div>
		<div class="demo-tip">
			当前语义：{{ tipToneLabel }}；预览通过内联 style 覆盖 background 与 color 两组 CSS 变量，组件本身不带 type。
		</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseTip
		style="
			background: var(--el-color-danger-light-9);
			color: var(--el-color-danger);
		"
	>
		导入失败 2 条，请下载失败明细后重新导入。
	</BaseTip>
</template>
```

## Props

无自定义 props。`class`、`style` 等属性与 `@click` 等原生监听按默认行为落在根节点 `div.BaseTip` 上。

## Events

无自定义事件。插槽内的按钮 / 链接自行绑定事件即可。

## Slots

| 插槽名  | 说明                                   |
| ------- | -------------------------------------- |
| default | 提示内容，插槽内的 `span` 同样应用加粗 |

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**外观**：`padding: 10px 16px`、`margin-bottom: 10px`、背景 `var(--el-bg-color)`（白底，暗色主题自动变深）、`line-height: 20px`、`font-weight: bolder`。

**布局**：`display: flex`、`align-items: center`。文本节点会成为一个匿名 flex 项，多个 `span` / 按钮并排时不换行、无默认间距；需要间距用 `gap` 或 `margin`。

**加粗来源**（两条同时存在）：

1. 根节点 `font-weight: bolder`，插槽内容默认继承；
2. `:slotted(span)` 兜底，编译为 `.BaseTip span[data-v-xxx-s]`，显式命中插槽内容里的 `span`。

因此容器内始终是整体加粗，普通标签（如 `span`）无法「取消」加粗；需要局部不加粗时必须用更高特异性的样式覆盖（见 FAQ）。

**空内容**：插槽为空时仍渲染白底条（上下 `padding` 各 10px + 行高 20px，约 40px 高），不会自动隐藏。

**状态**：组件没有加载、禁用、折叠、关闭等状态，也不解析内容（富文本 / HTML 由调用方组织）。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么插槽里的文字全部是加粗的？ | 根节点 `font-weight: bolder`，插槽内容继承；`:slotted(span)` 再兜底一层 |
| 想让其中一小段不加粗怎么办？ | 组件无相关 prop；需要给该元素加 class 并用更高特异性或 `!important` 覆盖（如 `.tip-normal { font-weight: normal !important }`） |
| 为什么多个 `span` 挤在一起没有间距？ | 根节点是 flex 且默认无 `gap`；加 `style="gap: 8px"` 或给子元素加 `margin` |
| 能做成红色 / 绿色告警样式吗？ | 没有 `type` 属性，用内联 `style` 或自定义 class 覆盖背景与文字色（见「进阶用法 3」） |
| BaseTip 和 `el-alert` 有什么区别？ | BaseTip 只有白底 + 加粗，无图标、无语义色、无关闭按钮；需要这些能力直接用 `el-alert` |
| 提示条和下方内容的间距是多少？ | 根节点自带 `margin-bottom: 10px`，无需额外加间距 |
| 内容里有 `el-icon` 时为什么垂直不居中？ | 根节点 `align-items: center` 已居中；偏上通常是图标自身 `line-height` 或尺寸不一致，可给图标加 `style="display: flex"` |

## 相关组件

- [BasePage](./BasePage.md)：提示条通常放在页面容器内的最上方；
- [BaseAction](./BaseAction.md)：提示条下方的操作区，同为白底条样式；
- [BaseCard](./BaseCard.md)：需要在卡片内写说明时使用；
- [BaseTableSearch](./BaseTableSearch.md)：提示条最常见的邻居（筛选区上方）。

<script setup lang="ts">
import { computed, ref } from 'vue'
import { WarningFilled } from '@element-plus/icons-vue'

/** 图标 + 文案演示 */
const tipIconGap = ref(0)

/** 提示条右侧操作按钮演示 */
const tipActionPush = ref(true)
const tipActionCount = ref(0)
const tipActionTip = ref('')

function handleTipAction(): void {
	tipActionCount.value += 1
	tipActionTip.value = '已模拟跳转到待处理列表'
}

/** 语义色提示演示 */
type TipTone = 'danger' | 'warning' | 'success' | 'info'
const tipTone = ref<TipTone>('danger')
const tipToneTextMap: Record<TipTone, string> = {
	danger: '导入失败 2 条，请下载失败明细后重新导入。',
	warning: '本月考勤数据将在 12-31 截止提交，请尽快处理。',
	success: '排班已发布，将在次日凌晨生效。',
	info: '打卡数据以考勤机记录为准，异常数据需在当月内处理。'
}
const tipToneLabelMap: Record<TipTone, string> = {
	danger: '错误（danger）',
	warning: '警告（warning）',
	success: '成功（success）',
	info: '信息（info）'
}
const tipToneText = computed(() => tipToneTextMap[tipTone.value])
const tipToneLabel = computed(() => tipToneLabelMap[tipTone.value])
const tipToneStyle = computed(() => ({
	background: `var(--el-color-${tipTone.value}-light-9)`,
	color: `var(--el-color-${tipTone.value})`
}))
</script>
