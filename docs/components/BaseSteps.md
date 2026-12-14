# BaseSteps 步骤条

轻量步骤条组件：按 `list` 渲染步骤序号、标题与可选描述，按 `index` 高亮当前及之前步骤，已完成步骤之间的连接线同步高亮。纯展示组件，不含上一步 / 下一步逻辑。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div
			class="demo-row"
			style="margin-bottom: 12px"
		>
			<el-radio-group v-model="step">
				<el-radio-button :value="1">第 1 步</el-radio-button>
				<el-radio-button :value="2">第 2 步</el-radio-button>
				<el-radio-button :value="3">第 3 步</el-radio-button>
			</el-radio-group>
		</div>
		<BaseSteps
			:index="step"
			:list="stepList"
		/>
		<div class="demo-tip">切换步骤查看高亮与已完成连接线变化；desc 展示在标题下方</div>
	</div>
</ClientOnly>

## 适用场景

- 分步表单（填写 → 确认 → 提交）的顶部进度提示；
- 审批 / 办理流程的当前节点展示，步骤数量固定、文案较短；
- 弹窗或抽屉内的多步流程（组件本身无外边距，便于嵌入容器）。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const step = ref(1)
const stepList = [{ title: '填写信息' }, { title: '确认信息' }, { title: '提交' }]
</script>

<template>
	<BaseSteps :index="step" :list="stepList" />
</template>
```

`index` 从 1 开始：`index = 1` 时第 1 步高亮；`index = 2` 时第 1、2 步高亮且第 1 步后的连线高亮。

## 进阶用法

### 1. 带描述的两行步骤

`desc` 展示在标题下方（10px 次级文字色），适合补充「录入基本信息」这类说明：

<ClientOnly>
	<div class="demo-block">
		<BaseSteps
			:index="descStep"
			:list="descStepList"
		/>
		<div style="margin-top: 8px">
			<el-button
				:disabled="descStep === 1"
				@click="descStep -= 1"
			>
				上一步
			</el-button>
			<el-button
				type="primary"
				:disabled="descStep === descStepList.length"
				@click="descStep += 1"
			>
				下一步
			</el-button>
		</div>
		<div class="demo-tip">{{ descStepTip }}</div>
	</div>
</ClientOnly>

```vue
<BaseSteps
	:index="step"
	:list="[
		{ title: '填写信息', desc: '录入基本信息' },
		{ title: '确认信息', desc: '核对无误后提交' },
		{ title: '提交', desc: '等待审批' }
	]"
/>
```

### 2. 与页面状态联动（上一步 / 下一步）

步骤切换由页面控制，`index` 变化即时生效（组件内部是 `computed`，不维护副本）：

<ClientOnly>
	<div class="demo-block">
		<BaseSteps
			:index="linkStep"
			:list="linkStepList"
		/>
		<div style="margin-top: 8px">
			<el-button
				:disabled="linkStep === 1"
				@click="prevLinkStep"
			>
				上一步
			</el-button>
			<el-button
				type="primary"
				:disabled="linkStep === linkStepList.length"
				@click="nextLinkStep"
			>
				下一步
			</el-button>
		</div>
		<div class="demo-tip">index = {{ linkStep }}；按钮只修改页面上的同一个响应式变量，步骤条即时联动。</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const step = ref(1)
const list = [{ title: '填写信息' }, { title: '确认信息' }, { title: '提交' }]

const next = () => (step.value = Math.min(step.value + 1, list.length))
const prev = () => (step.value = Math.max(step.value - 1, 1))
</script>

<template>
	<BaseSteps :index="step" :list="list" />
	<BaseAction>
		<el-button :disabled="step === 1" @click="prev">上一步</el-button>
		<el-button type="primary" :disabled="step === list.length" @click="next"> 下一步 </el-button>
	</BaseAction>
</template>
```

### 3. 动态步骤列表与越界兜底

`list` 由后端流程定义驱动时，长度可能变化；`index` 越界会被钳制到 `[0, list.length]`，不会出现「全部灰掉却没有当前步骤」的异常态：

<ClientOnly>
	<div class="demo-block">
		<BaseSteps
			:index="flowStepIndex"
			:list="flowStepList"
		/>
		<div style="margin-top: 8px">
			<el-button @click="loadMockFlow">模拟后端返回 4 步流程</el-button>
			<el-button @click="setFlowIndex(9)">index 设为 9（越界）</el-button>
			<el-button @click="setFlowIndex(0)">index 设为 0（未开始）</el-button>
		</div>
		<div class="demo-tip">
			list 长度：{{ flowStepList.length }}；index = {{ flowStepIndex }}；组件实际高亮到第
			{{ flowEffectiveStep }} 步
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const list = ref<{ title: string; desc?: string }[]>([])
const index = ref(1)

async function loadFlow() {
	const { data } = await api.getFlowNodes()
	list.value = data.map((node) => ({ title: node.nodeName, desc: node.nodeDesc }))
	// 后端返回的当前节点序号可能超过本次可见步骤数：超过时全部高亮（已完成态）
	index.value = data.filter((node) => node.finished || node.current).length
}
</script>

<template>
	<BaseSteps :index="index" :list="list" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| index | `number` | `1` | 当前步骤，**从 1 开始**；由 `computed` 钳制到 `[0, list.length]` |
| list | `{ title?: string; desc?: string; [key: string]: unknown }[]` | `[]` | 步骤列表，`title` 为步骤标题，`desc` 为可选描述（标题下方），其余字段原样透传但不渲染 |

其余属性（`class`、`style` 等）按默认行为落在组件根节点 `div.BaseSteps` 上。

## Events

无。

## Slots

无。步骤内容只能通过 `list` 配置，不支持自定义节点。

## 暴露方法

无。

## 行为与状态

**步骤值推导**：组件不维护内部状态，`step` 是 `computed(() => Math.min(Math.max(props.index, 0), props.list.length))`。

| `index` 取值          | 实际 `step`   | 渲染结果                                           |
| --------------------- | ------------- | -------------------------------------------------- |
| `< 1`（如 `0`、`-1`） | `0`           | 所有步骤置灰，无高亮                               |
| `1 ~ list.length`     | 原值          | 序号 ≤ `step` 的步骤高亮，序号 < `step` 的连线高亮 |
| `> list.length`       | `list.length` | 所有步骤高亮（全部视为已完成）                     |
| 小数（如 `1.5`）      | 原值          | 按数值比较：第 1 步高亮且其后连线高亮              |

**类名与样式**：

- `active`：第 n 步（n = 循环下标 + 1）满足 `n <= step` 时添加，序号与标题使用 `var(--el-color-primary)`；
- `lineActive`：第 n 步满足 `n < step` 时添加，其右侧连接线使用主色；其余步骤连接线为 `var(--el-text-color-disabled)`；
- 连接线由 `.step-item::after` 实现（`left: 100%`、`width: 1000000px`、`height: 2px`、`top: 10px`），父级 `.step` 用 `overflow: hidden` 裁掉溢出部分，因此**不需要手动计算线宽**；
- `:last-child` 的伪元素高度置 0（不画尾线）；
- 序号为斜体加粗 20px 数字，标题居中；`desc` 为 10px、`var(--el-text-color-secondary)`；
- 步骤沿一行两端分布（`justify-content: space-between`），单项宽度随内容，中间空隙由连接线伪元素填充；根容器仅左右内边距 `15px`，**无底部外边距**，与下方内容的间距由父级或相邻组件控制；
- 颜色全部走 Element Plus CSS 变量，`setTheme()` 换主题色后自动跟随。

## 常见问题（FAQ）

| 问题                                   | 结论                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------ |
| `index` 从 0 还是 1 开始？             | 从 1 开始；传 0 表示「还没进入任何步骤」，全部置灰                       |
| 当前步骤传「已完成」还是「进行中」？   | 传进行中的步骤序号：序号 ≤ `index` 的步骤高亮，序号 < `index` 的连线高亮 |
| 组件会自己切换步骤吗？                 | 不会，纯展示；上一步 / 下一步由页面改 `index`                            |
| 传 `index` 超过 `list.length` 会怎样？ | 钳制为 `list.length`，所有步骤高亮                                       |
| 连接线宽度要手动设置吗？               | 不需要，内部用 `overflow: hidden` + 超宽伪元素实现                       |
| 能自定义步骤节点（图标 / 插槽）吗？    | 不支持，只有 `title` + `desc` 两种文案                                   |
| 接入新主题色后颜色会变吗？             | 会，高亮色与灰线均使用 Element Plus CSS 变量                             |

## 相关组件

- [BaseForm](./BaseForm.md)：分步表单的每步表单体；
- [BaseAction](./BaseAction.md)：放置「上一步 / 下一步」按钮的操作区；
- [BaseTitle](./BaseTitle.md)：步骤条上方的区块标题；
- [BaseDialog](./BaseDialog.md)：弹窗内的分步流程。

<script setup lang="ts">
import { computed, ref } from 'vue'

const step = ref(2)
const stepList = [
	{ title: '填写信息', desc: '录入基本信息' },
	{ title: '确认信息', desc: '核对无误后提交' },
	{ title: '提交', desc: '等待审批' }
]

/** 带描述的两行步骤演示 */
const descStep = ref(1)
const descStepList = [
	{ title: '填写信息', desc: '录入基本信息' },
	{ title: '确认信息', desc: '核对无误后提交' },
	{ title: '提交', desc: '等待审批' }
]
const descStepTip = computed(() => {
	const current = descStepList[descStep.value - 1]
	return current
		? `index = ${descStep.value}：${current.title}（${current.desc}）`
		: `index = ${descStep.value}：越界（无对应步骤）`
})

/** 与页面状态联动演示 */
const linkStep = ref(1)
const linkStepList = [{ title: '填写信息' }, { title: '确认信息' }, { title: '提交' }]

function prevLinkStep(): void {
	linkStep.value = Math.max(linkStep.value - 1, 1)
}

function nextLinkStep(): void {
	linkStep.value = Math.min(linkStep.value + 1, linkStepList.length)
}

/** 动态步骤列表与越界兜底演示 */
const flowStepList = ref<{ title: string; desc?: string }[]>([
	{ title: '发起申请', desc: '员工提交' },
	{ title: '部门审批', desc: '直属主管审批' },
	{ title: '归档', desc: '自动归档' }
])
const flowStepIndex = ref(2)
const flowEffectiveStep = computed(() =>
	Math.min(Math.max(flowStepIndex.value, 0), flowStepList.value.length)
)
const flowMockNodes: Array<{
	nodeName: string
	nodeDesc: string
	finished?: boolean
	current?: boolean
}> = [
	{ nodeName: '发起申请', nodeDesc: '员工提交', finished: true },
	{ nodeName: '部门审批', nodeDesc: '直属主管审批', finished: true },
	{ nodeName: '人事复核', nodeDesc: 'HR 复核材料', current: true },
	{ nodeName: '归档', nodeDesc: '自动归档' }
]

function loadMockFlow(): void {
	flowStepList.value = flowMockNodes.map((node) => ({ title: node.nodeName, desc: node.nodeDesc }))
	flowStepIndex.value = flowMockNodes.filter((node) => node.finished || node.current).length
}

function setFlowIndex(value: number): void {
	flowStepIndex.value = value
}
</script>
