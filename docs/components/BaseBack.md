# BaseBack 返回按钮

基于 `el-button` 的返回按钮：默认按 `delta` 操作路由历史（负数后退 / 正数前进）；传入 `to` 时跳转到指定页面，可配合 `replace` 不新增历史记录。没有可用历史时按钮自动禁用，不猜测跳转目标。依赖宿主项目已安装并处于路由上下文的 `vue-router`（peer 依赖，见 `package.json`）。

## 在线预览

<ClientOnly>
	<div class="demo-block" @click="backTopTip = lastRouterCall">
		<div class="demo-row">
			<BaseBack />
			<BaseBack text="返回列表" />
			<BaseBack
				text="返回上一页"
				type="primary"
				plain
			/>
		</div>
		<div class="demo-tip">默认文字为「返回」；预览通过 mock router 记录调用（不真实跳转），点击后显示：{{ backTopTip || '（未点击）' }}；按钮其余属性经 $attrs 透传给 el-button。</div>
	</div>
</ClientOnly>

## 适用场景

- 详情页 / 表单页左上角的「返回列表」；
- 多步流程的「上一步 / 下一步」（`delta` 正负切换）；
- 提交成功后回到列表且不希望用户再退回到表单页（`to` + `replace`）；
- 需要固定返回目标（不依赖浏览器历史）的场景，一律推荐传 `to`；
- 不适合：应用内前进后退之外的导航（面包屑、菜单跳转请用 `router-link` 或 `el-button`）。

## 基础用法

```vue
<template>
	<BaseBack />
	<!-- 自定义文字与步数 -->
	<BaseBack text="返回列表" :delta="-2" />
	<!-- 跳转到指定页面：路由地址 -->
	<BaseBack text="返回列表" to="/attendance/list" />
	<!-- 跳转到指定页面：命名路由 / 带参数 -->
	<BaseBack :to="{ name: 'AttendanceList', query: { month: '2026-12' } }" />
	<!-- 跳转并替换当前历史记录（返回时不会回到本页） -->
	<BaseBack to="/attendance/list" replace />
</template>
```

## 进阶用法

### 1. 详情页返回列表并带上查询条件

列表页状态（月份、部门）放在 query 里，详情页返回时原样带回，避免用户重新筛选：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-select
				v-model="backMonth"
				style="width: 140px"
			>
				<el-option
					label="2026-11"
					value="2026-11"
				/>
				<el-option
					label="2026-12"
					value="2026-12"
				/>
			</el-select>
			<el-select
				v-model="backDeptId"
				style="width: 160px"
			>
				<el-option
					label="人力资源部"
					value="D001"
				/>
				<el-option
					label="财务部"
					value="D002"
				/>
			</el-select>
			<span @click="handleListBackClick">
				<BaseBack
					text="返回列表"
					:to="backListTarget"
				/>
			</span>
		</div>
		<div class="demo-tip">{{ backListTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

/** 把当前详情页携带的筛选条件带回列表页 */
const listTarget = computed(() => ({
	path: '/attendance/list',
	query: {
		month: route.query.month as string,
		deptId: route.query.deptId as string
	}
}))
</script>

<template>
	<BaseBack text="返回列表" :to="listTarget" />
</template>
```

### 2. 提交成功后 `replace` 回列表

保存成功后如果用户再点浏览器后退，`replace` 可以避免回到已提交的表单页：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-button
				type="primary"
				:loading="backSaveLoading"
				@click="simulateBackSave"
			>
				模拟保存
			</el-button>
			<span @click="handleReplaceBackClick">
				<BaseBack
					text="完成"
					to="/attendance/list"
					replace
				/>
			</span>
		</div>
		<div class="demo-tip">{{ backReplaceTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

async function handleSubmit(): Promise<void> {
	await save()
	// 替换当前历史记录，用户后退不会回到本表单页
	await router.replace('/attendance/list')
}
</script>

<template>
	<!-- 页面内的返回按钮同样使用 replace，行为保持一致 -->
	<BaseBack text="完成" to="/attendance/list" replace />
</template>
```

### 3. 多步流程的「上一步 / 下一步」

`delta` 为正数表示前进，与浏览器历史对应；如果流程步骤是靠 `router.push` 进入的，可以用它回退 / 前进：

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseAction>
				<span @click.capture="handlePrevStepClick">
					<BaseBack
						text="上一步"
						:delta="-1"
						:disabled="false"
					/>
				</span>
				<span @click.capture="handleNextStepClick">
					<BaseBack
						text="下一步"
						:delta="1"
						type="primary"
						:disabled="false"
					/>
				</span>
				<span>流程步骤：第 {{ backStep }} / 3 步</span>
			</BaseAction>
		</div>
		<div class="demo-tip">
			delta 预览由页面模拟 router.go 的步骤变化（文档页无真实历史链，组件内部跳转需在业务页验证）；{{ backStepTip }}
		</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseAction>
		<BaseBack text="上一步" :delta="-1" />
		<BaseBack text="下一步" :delta="1" type="primary" />
	</BaseAction>
</template>
```

> 步骤页如果支持直接刷新 / 分享链接，历史里没有「下一步」记录，前进会无效；这类场景建议改用显式 `to` 或页面自己的步骤切换逻辑。

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| text | `string` | `'返回'` | 按钮文字 |
| delta | `number` | `-1` | 路由历史步数：负数后退，正数前进（未传 `to` 时生效） |
| to | `string \| Record<string, unknown>` | `undefined` | 指定返回目标（路由地址字符串或路由对象）；传入后忽略 `delta`，改用 `push` 跳转 |
| replace | `boolean` | `false` | 指定 `to` 时改用 `router.replace` 跳转（替换当前历史记录）；未传 `to` 时无效 |

其余属性（`type`、`size`、`plain`、`round`、`icon`、`loading`、`class`、`style` 等）通过 `$attrs` 透传给内部 `el-button`。

## Events

无自定义事件。组件未声明 `click`，`@click` 会随 `$attrs` 透传到内部按钮，与内置的跳转逻辑同时触发；需要「跳转前保存草稿」这类逻辑时在宿主监听即可。

## Slots

无。按钮只渲染 `text` 文字，不支持内容插槽；需要「图标 + 文字」时用 `icon` 属性（`el-button` 的图标组件）。

## 暴露方法

无。组件没有 `defineExpose`，返回逻辑只能通过点击按钮触发。

## 行为与状态

**跳转分支**（点击时按以下顺序判断）：

| 条件 | 行为 |
| --- | --- |
| 拿不到 router 实例 | `console.warn('[hr-base-components-vue3] BaseBack: 未找到 vue-router 实例，无法跳转')` 并返回，不跳转 |
| 传了 `to` | `replace` 为 `true` 时 `router.replace(to)`，否则 `router.push(to)`；忽略 `delta` |
| 未传 `to` 且无历史 | 按钮为禁用态，正常点击不会触发；若被程序触发则 `console.warn` 提示传 `to` |
| 未传 `to` 且可后退 | `router.go(delta)`（`delta` 为 0 时即刷新当前页） |

**禁用判定**：`!to && historyLength <= 1`。`historyLength` 是 `window.history.length` 的快照，在 `onMounted` 与 `onActivated`（keep-alive 复用）时采样；不传 `to` 时，直接新开标签页访问本页（历史条数为 1）按钮即为禁用态。禁用时按钮带 `title="没有可返回的页面历史"` 悬停提示。

**历史条数不等于应用内可返回**：`window.history.length` 统计的是浏览器全部历史（含站外来源），只能作为保守判断；需要确定的返回目标时传 `to`。

**透传**：组件根节点是 `el-button`，未声明的属性与原生监听都会落在按钮上，可直接使用 `type`、`size`、`plain`、`icon` 等。

**状态**：组件不维护加载中状态，也没有内部 loading；需要防重复跳转时可透传 `loading`，或在 `onBeforeRouteLeave` 中处理。

**生命周期**：`onMounted` / `onActivated` 时读取历史条数；不注册全局监听与定时器，无需手动清理。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么按钮一直是灰色不可点？ | 未传 `to` 且 `window.history.length <= 1`（如直接新标签页打开、或页面是会话中的第一个页面）。传 `to` 指定固定返回目标即可 |
| 明明有上一页，为什么还是禁用？ | 判定只采样挂载 / `onActivated` 时的 `window.history.length`；首次进入且历史只有 1 条时就会禁用，与当前页面是否从站内跳转无关 |
| 为什么点击后离开了系统 / 回到了站外页面？ | 未传 `to` 时执行的是浏览器历史后退，历史里包含站外页面；需要固定目标请传 `to` |
| `to` 和 `delta` 同时传，以哪个为准？ | `to` 优先，`delta` 被忽略 |
| 只传 `replace` 不传 `to` 会怎样？ | `replace` 只在 `to` 存在时生效，否则仍按 `delta` 后退 |
| `delta: 0` 会怎样？ | 等价于 `router.go(0)`，刷新当前页 |
| 如何加图标 / 改样式？ | 图标用 `icon` 属性（Element Plus 图标组件），样式用 `type`、`size`、`plain`、`class` 等透传属性 |
| 项目没装 `vue-router` 或组件不在路由上下文内会怎样？ | `useRouter()` 取不到实例，点击只打印警告、不跳转（控制台可能同时出现注入缺失提示）；`vue-router` 是必需的 peer 依赖 |
| 页面被 keep-alive 缓存后禁用态会过期吗？ | 不会，`onActivated` 时会重新采样历史条数 |
| 能在按钮里放自定义内容（图标 + 文字）吗？ | 没有插槽，只能通过 `text` 改文字；复杂内容请用 `el-button` 自己写 |

## 相关组件

- [BaseDetail](./BaseDetail.md)：详情页主体，通常与本组件同页使用；
- [BasePage](./BasePage.md)：返回按钮所在的页面容器；
- [BaseAction](./BaseAction.md)：把返回按钮与其他操作按钮放进同一操作栏。

<script setup lang="ts">
import { computed, provide, ref } from 'vue'
import { routerKey } from 'vue-router'

/** 预览用 mock router：记录 BaseBack 的 push / replace / go 调用，不真实跳转 */
const lastRouterCall = ref('')
const backTopTip = ref('')
provide(routerKey, {
	go: (delta: number) => {
		lastRouterCall.value = `router.go(${delta})`
	},
	push: (to: unknown) => {
		lastRouterCall.value = `router.push(${JSON.stringify(to)})`
	},
	replace: (to: unknown) => {
		lastRouterCall.value = `router.replace(${JSON.stringify(to)})`
	}
} as never)

/** 进阶 1：详情页返回列表并带上查询条件 */
const backMonth = ref('2026-12')
const backDeptId = ref('D001')
const backListTarget = computed(() => ({
	path: '/attendance/list',
	query: { month: backMonth.value, deptId: backDeptId.value }
}))
const backListTip = ref('选择月份 / 部门后点击「返回列表」：mock router 会记录跳转目标，不真实跳转')

function handleListBackClick(): void {
	backListTip.value = `${lastRouterCall.value}（mock router 记录，未真实跳转）`
}

/** 进阶 2：提交成功后 replace 回列表 */
const backSaveLoading = ref(false)
const backReplaceTip = ref('点击「模拟保存」查看提交成功后 replace 回列表的流程')

async function simulateBackSave(): Promise<void> {
	backSaveLoading.value = true
	backReplaceTip.value = '保存中…'
	await new Promise((resolve) => setTimeout(resolve, 400))
	backSaveLoading.value = false
	backReplaceTip.value = '保存成功：router.replace("/attendance/list")，历史中不再保留表单页（模拟）'
}

function handleReplaceBackClick(): void {
	backReplaceTip.value = `${lastRouterCall.value}（mock router 记录，未真实跳转）`
}

/** 进阶 3：多步流程的上一步 / 下一步 */
const backStep = ref(2)
const backStepTip = ref('当前第 2 / 3 步；点击按钮模拟 router.go(delta)')

function handlePrevStepClick(event: MouseEvent): void {
	event.preventDefault()
	event.stopPropagation()
	if (backStep.value <= 1) {
		backStepTip.value = '已在第 1 步：继续 router.go(-1) 会离开流程页（真实项目可禁用按钮）'
		return
	}
	backStep.value -= 1
	backStepTip.value = `router.go(-1)：回到第 ${backStep.value} / 3 步（预览未真实跳转）`
}

function handleNextStepClick(event: MouseEvent): void {
	event.preventDefault()
	event.stopPropagation()
	if (backStep.value >= 3) {
		backStepTip.value = '已在第 3 步：历史中没有后续步骤时前进无效，建议改用 to 或页面步骤切换'
		return
	}
	backStep.value += 1
	backStepTip.value = `router.go(1)：前进到第 ${backStep.value} / 3 步（预览未真实跳转）`
}
</script>
