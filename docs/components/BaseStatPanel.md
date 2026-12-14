# BaseStatPanel 统计面板

顶部统计面板：传入统计接口 `api`、查询参数 `params` 与统计项定义 `items`，组件内统一完成取数、竞态防护、数值格式化与展示；在查询 / 重置 / 下钻等时机通过 `ref.refresh()` 刷新。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<el-radio-group
			v-model="statTextAlign"
			size="small"
			style="margin-bottom: 12px"
		>
			<el-radio-button value="left">左对齐</el-radio-button>
			<el-radio-button value="center">居中</el-radio-button>
			<el-radio-button value="right">右对齐</el-radio-button>
		</el-radio-group>
		<BaseStatPanel
			ref="panelRef"
			:api="mockStatApi"
			:params="{ month: '2026-12' }"
			:items="statItems"
			:text-align="statTextAlign"
		/>
		<div class="demo-tip">挂载后调用 refresh() 取数：总人数 128、达标率 93.75%、异常人数 7；文案对齐：{{ statTextAlign }}</div>
	</div>
</ClientOnly>

## 适用场景

- 列表页顶部的「汇总接口 + 统计卡片」模式（如各模块的 `queryTotal` 汇总统计）；
- 查询条件变化、重置、下钻后需要与列表一起刷新统计数据；
- 统计项较多、需要按项配置颜色 / 异常高亮 / 后缀（如 `%`）的看板头部。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const panelRef = ref()
const params = ref({ month: '2026-12' })
const items = [
	{ title: '总人数', field: 'totalCount' },
	{ title: '达标率', field: 'passRate', suffix: '%' },
	{ title: '异常人数', field: 'abnormalCount', danger: true }
]
</script>

<template>
	<BaseStatPanel ref="panelRef" :api="api.queryTotal" :params="params" :items="items" />
</template>
```

组件挂载后**不会自动请求**，需在首次查询时机调用 `panelRef.value?.refresh()`。统计文案默认水平居中，可通过 `text-align` 切换 `left` / `center` / `right`。

## 进阶用法

### 1. 与列表查询联动

<ClientOnly>
	<div class="demo-block">
		<BaseStatPanel
			ref="linkagePanelRef"
			:api="linkageStatApi"
			:params="linkageParams"
			:items="linkageStatItems"
		/>
		<div class="demo-row" style="margin-top: 12px">
			<div class="demo-col">
				<BaseSelect
					v-model="linkageParams.deptCode"
					:options="linkageDeptOptions"
					clearable
					placeholder="按部门筛选（清空即全部）"
				/>
			</div>
		</div>
		<div style="margin-top: 8px">
			<el-button type="primary" @click="handleLinkageQuery">查询</el-button>
			<el-button @click="handleLinkageReset">重置</el-button>
		</div>
		<BaseTable
			ref="linkageTableRef"
			:columns="linkageColumns"
			:api="linkageTableApi"
			:params="linkageParams"
			style="margin-top: 12px"
		/>
		<div class="demo-tip">{{ linkageTip }}</div>
	</div>
</ClientOnly>

把统计接口与列表接口同源参数，在查询 / 重置 / 下钻时与列表一起刷新：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const panelRef = ref()
const tableRef = ref()
const params = ref({ month: '2026-12', deptCode: '' })

async function handleQuery() {
	tableRef.value?.search() // 列表回到第一页取数（同步触发）
	await panelRef.value?.refresh() // 统计接口按当前 params 取数
}

function handleReset() {
	params.value = { month: '2026-12', deptCode: '' }
	handleQuery()
}
</script>

<template>
	<BaseStatPanel ref="panelRef" :api="api.queryTotal" :params="params" :items="items" />
	<BaseTable ref="tableRef" :columns="columns" :api="api.queryList" :params="params" />
</template>
```

> `params` 变化不会自动触发请求（组件未监听 `params`），必须在需要的时机显式调用 `refresh()`。

### 2. 按数值动态取色

<ClientOnly>
	<div class="demo-block">
		<BaseStatPanel
			ref="colorPanelRef"
			:api="colorStatApi"
			:params="colorParams"
			:items="colorStatItems"
		/>
		<div style="margin-top: 8px">
			<el-button @click="toggleColorData">切换数据（异常 0 / 5，环比 -3.2 / 4.8）</el-button>
		</div>
		<div class="demo-tip">{{ colorTip }}</div>
	</div>
</ClientOnly>

颜色既可传字符串，也可传函数；函数入参为 `{ value, item, data }`（原始值、统计项定义、本次统计接口返回数据）：

```vue
<script setup lang="ts">
const items = [
	{ title: '总人数', field: 'totalCount', valueColor: '#409eff', titleColor: '#606266' },
	{
		title: '异常人数',
		field: 'abnormalCount',
		// 有异常显示红色，否则绿色
		valueColor: ({ value }) => (Number(value) > 0 ? 'var(--el-color-danger)' : 'var(--el-color-success)')
	},
	{
		title: '环比',
		field: 'growthRate',
		suffix: '%',
		// 依赖整个返回数据做判断
		valueColor: ({ data }) => (Number(data.growthRate) < 0 ? 'var(--el-color-danger)' : '')
	}
]
</script>

<template>
	<BaseStatPanel :api="api.queryTotal" :params="params" :items="items" />
</template>
```

### 3. 组件级统一配色与异常基线

<ClientOnly>
	<div class="demo-block">
		<BaseStatPanel
			ref="unifiedPanelRef"
			:api="unifiedStatApi"
			:params="unifiedParams"
			:items="unifiedStatItems"
			value-color="#409eff"
			title-color="#909399"
		/>
		<div style="margin-top: 12px">
			<BaseStatPanel
				ref="singleColorPanelRef"
				:api="unifiedStatApi"
				:params="unifiedParams"
				:items="unifiedStatItems"
				color="#303133"
			/>
		</div>
		<div style="margin-top: 12px">
			<BaseStatPanel
				ref="defaultPanelRef"
				:api="unifiedStatApi"
				:params="unifiedParams"
				:items="unifiedStatItems"
			/>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="refreshUnifiedPanels">刷新三个面板</el-button>
		</div>
		<div class="demo-tip">{{ unifiedTip }}</div>
	</div>
</ClientOnly>

`valueColor` / `titleColor` 作用于所有统计项（优先于统一 `color`）；单项配置优先级最高：

```vue
<!-- 全部数值蓝色、全部标题灰色；异常人数项用 danger 保持红色 -->
<BaseStatPanel :api="api.queryTotal" :params="params" :items="items" value-color="#409eff" title-color="#909399" />
<!-- 只想要一个统一色（数字与标题同色）时用 color -->
<BaseStatPanel :api="api.queryTotal" :params="params" :items="items" color="#303133" />
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| api | `(params) => Promise<{ status?; message?; data? }>` | —（必填） | 统计接口；约定 `status === 0` 为成功 |
| params | `Record<string, unknown>` | `{}` | 查询参数（与列表查询同源），调用 `refresh()` 时按当前值请求 |
| items | `StatPanelItem[]` | `[]` | 统计项定义，见下表 |
| textAlign | `'left' \| 'center' \| 'right'` | `'center'` | 统计文案（标题与数值）水平对齐方式 |
| color | `string \| ((ctx) => string)` | `undefined` | 统一颜色：同时作为数字与标题颜色的兜底 |
| valueColor | `string \| ((ctx) => string)` | `undefined` | 全局数字颜色，优先于 `color` |
| titleColor | `string \| ((ctx) => string)` | `undefined` | 全局标题颜色，优先于 `color` |

`items` 单项结构（`StatPanelItem`）：

| 字段       | 类型                          | 说明                                                        |
| ---------- | ----------------------------- | ----------------------------------------------------------- |
| title      | `string`                      | 展示名称                                                    |
| field      | `string`                      | 取数字段（对齐接口返回数据），重复也允许（渲染 key 含下标） |
| suffix     | `string`                      | 数值后缀（如 `%`）；数值为空时不展示                        |
| danger     | `boolean`                     | 按异常（`var(--el-color-danger)`）样式展示                  |
| valueColor | `string \| ((ctx) => string)` | 该统计项数字颜色（优先级最高）                              |
| titleColor | `string \| ((ctx) => string)` | 该统计项标题颜色（优先级最高）                              |

颜色函数上下文 `ctx`：`{ value: unknown; item: StatPanelItem; data: Record<string, unknown> }`。

## Events

无。

## Slots

无。

## 暴露方法

| 方法    | 签名                  | 说明                                                 |
| ------- | --------------------- | ---------------------------------------------------- |
| refresh | `() => Promise<void>` | 按当前 `params` 请求统计数据；连续调用会丢弃过期响应 |

`refresh()` 内部已捕获异常并提示，返回值不会 reject，可在 `await` 后直接继续后续逻辑。

## 行为与状态

**取数与竞态**：

- `refresh()` 每次自增 `statsRequestId`，响应回来时若序号已过期则直接丢弃（快速切换月份 / 部门不会被旧结果覆盖）；
- 成功判定复用 `src/utils` 的 `isResSuccess`（`!!res && res.status === 0`），成功后 `statsData = res.data || {}`；
- 失败：`status !== 0` 时提示 `res.message || '统计数据加载失败'`；请求抛错时提示 `统计数据加载失败`；
- 组件**没有内置 loading / 空态展示**，需要反馈时由页面自行控制（如 `v-loading` 包一层）；
- 首次渲染不请求，`statsData` 为空对象，所有统计项显示 `-`。

**数值格式化**（`fmtStatValue`）：

| 原始值                 | 展示                                        |
| ---------------------- | ------------------------------------------- |
| `null` / `undefined`   | `-`                                         |
| 整数（如 `128`）       | `128`（不补小数）                           |
| 小数（如 `93.75`）     | 固定两位小数，如 `93.75`（`0.5` → `0.50`）  |
| 字符串（如 `'1,024'`） | 原样展示                                    |
| 其它类型               | `String(value)`                             |
| 空串 `''`              | 原样展示（空白），既不显示 `-` 也不显示 `0` |

数值为空（`null` / `undefined` / `''`）时 `suffix` 一并隐藏，避免出现「- %」。

**颜色优先级**（高 → 低）：

1. 单项 `valueColor` / `titleColor`；
2. 组件级 `valueColor` / `titleColor`；
3. 组件级统一 `color`；
4. 默认：数字为 `var(--el-text-color-primary)`（`danger` 项为 `var(--el-color-danger)`），标题不注入内联样式（沿用 Element Plus 默认标题色）。

颜色函数返回空串、返回 `undefined` 或执行抛错（`console.error` + 返回空串）时，按下一优先级继续回退，不会中断渲染。数字始终带 `font-weight: 700`。

**布局**：

- 面板为白底（`var(--el-bg-color)`）容器：内边距 `16px`、圆角 `4px`；
- 统计项 `flex: 1 1 120px` 整行均分（窄屏按 120px 基准折行，行内继续均分）、`gap: 24px`、`align-items: flex-end`（底部对齐）；
- 统计文案（标题与数值）默认水平居中，通过 `textAlign` 配置 `left` / `center` / `right`；
- 每个统计项是一个 `el-statistic`：标题走 `title` 插槽、后缀走 `suffix` 插槽（后缀沿用与数值相同的颜色 / 字重）；
- 渲染 key 为 `${field}-${index}`，同一 `field` 配置多次不会互相覆盖；
- `formatter` 按项下标缓存复用，避免模板内联函数导致重复渲染。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 挂载后为什么是 `-`？ | 组件不自动请求，需在首次查询时机调用 `refresh()` |
| 修改 `params` 会自动请求吗？ | 不会，必须显式调用 `refresh()` |
| 某项一直是 `-`？ | 检查该项 `field` 与接口 `data` 字段是否一致；字段缺失时取到 `undefined` 显示 `-` |
| 小数为什么固定两位？ | 内置格式化：小数 `toFixed(2)`，整数原样；需要其它格式请在 `api` 层预处理 |
| `suffix` 不显示？ | 该项数值为空（`null` / `undefined` / 空串）时后缀会隐藏 |
| 快速切换查询条件会串数据吗？ | 不会，`refresh()` 有请求序号防护，旧响应会被丢弃 |
| `danger` 与 `valueColor` 同时设置谁生效？ | `valueColor` 优先；`danger` 只作为无自定义颜色时的默认异常色 |
| 颜色函数报错会怎样？ | 捕获后 `console.error` 并按下一优先级取色，面板不会白屏 |
| 接口失败会抛错到页面吗？ | 不会，`refresh()` 内部提示并吞掉异常（不 reject） |

## 相关组件

- [BaseTable](./BaseTable.md)：与统计面板共用查询参数，查询 / 重置时一起刷新；
- [BaseTableSearch](./BaseTableSearch.md)：顶部搜索区，触发查询后调用 `refresh()`；
- [BaseDetail](./BaseDetail.md)：下钻后的明细展示；
- [BaseSensitive](./BaseSensitive.md)：同样依赖适配器 / 接口取数的展示组件。

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { mockStatApi } from '../.vitepress/theme/mock'

/** 统计文案对齐演示 */
const statTextAlign = ref<'left' | 'center' | 'right'>('center')

/** 统计项：suffix 后缀、danger 异常色、valueColor / titleColor 单项颜色 */
const statItems = [
	{ title: '总人数', field: 'totalCount', valueColor: '#409eff' },
	{ title: '达标率', field: 'passRate', suffix: '%', titleColor: '#909399' },
	{ title: '异常人数', field: 'abnormalCount', danger: true }
]

const panelRef = ref()

// 组件挂载后不会自动请求：ClientOnly 内组件渲染完成（ref 赋值）后调用 refresh() 完成首次取数
watch(panelRef, (instance) => {
	instance?.refresh()
})

/** 与列表查询联动演示：页面内局部 mock 接口，统计与列表共用 params */
const linkageRows = [
	{ id: 1, staffCode: 'E001', staffName: '张三', deptCode: 'HR', deptName: '人力资源部' },
	{ id: 2, staffCode: 'E002', staffName: '李四', deptCode: 'RD', deptName: '研发中心' },
	{ id: 3, staffCode: 'E003', staffName: '王五', deptCode: 'OP', deptName: '运营中心' },
	{ id: 4, staffCode: 'E004', staffName: '赵六', deptCode: 'HR', deptName: '人力资源部' }
]
const linkageDeptOptions = [
	{ label: '人力资源部', value: 'HR' },
	{ label: '研发中心', value: 'RD' },
	{ label: '运营中心', value: 'OP' }
]
const linkageColumns = [
	{ label: '工号', prop: 'staffCode' },
	{ label: '姓名', prop: 'staffName' },
	{ label: '部门', prop: 'deptName' }
]
const linkageStatItems = [
	{ title: '总人数', field: 'totalCount' },
	{ title: '达标率', field: 'passRate', suffix: '%' },
	{ title: '异常人数', field: 'abnormalCount', danger: true }
]
const linkageParams = ref({ month: '2026-12', deptCode: '' })
const linkagePanelRef = ref()
const linkageTableRef = ref()
const linkageTip = ref('挂载后自动查询一次；切换部门后点击「查询」，统计与列表按同一份 params 一起刷新')

function delayDemo<T>(data: T, ms = 200): Promise<T> {
	return new Promise((resolve) => setTimeout(() => resolve(data), ms))
}

function linkageTableApi(params: Record<string, unknown>): Promise<unknown> {
	const deptCode = String(params.deptCode || '')
	const rows = linkageRows.filter((row) => !deptCode || row.deptCode === deptCode)
	const pageNum = Number(params.pageNum || 1)
	const pageSize = Number(params.pageSize || 20)
	return delayDemo({ resultData: rows.slice((pageNum - 1) * pageSize, pageNum * pageSize), total: rows.length })
}

function linkageStatApi(params: Record<string, unknown>): Promise<unknown> {
	const deptCode = String(params.deptCode || '')
	const rows = linkageRows.filter((row) => !deptCode || row.deptCode === deptCode)
	return delayDemo({
		status: 0,
		data: {
			totalCount: rows.length,
			passRate: deptCode === 'RD' ? 88.5 : 93.75,
			abnormalCount: rows.filter((row) => row.deptCode === 'HR').length
		}
	})
}

function handleLinkageQuery(): void {
	linkageTableRef.value?.search()
	linkagePanelRef.value?.refresh()
	const scope = linkageParams.value.deptCode || '全部部门'
	linkageTip.value = `已按 ${scope} 刷新：统计与列表使用同一份 params（month=${linkageParams.value.month}）`
}

function handleLinkageReset(): void {
	linkageParams.value.deptCode = ''
	handleLinkageQuery()
	linkageTip.value = '已重置部门筛选，统计与列表回到全量数据'
}

watch(linkagePanelRef, (instance) => {
	instance?.refresh()
})
watch(linkageTableRef, (instance) => {
	instance?.search()
})

/** 按数值动态取色演示 */
const colorPositive = ref(false)
const colorParams = ref({ month: '2026-12' })
const colorPanelRef = ref()
const colorStatApi = () =>
	delayDemo({
		status: 0,
		data: colorPositive.value
			? { totalCount: 128, abnormalCount: 5, growthRate: 4.8 }
			: { totalCount: 128, abnormalCount: 0, growthRate: -3.2 }
	})
const colorStatItems = [
	{
		title: '总人数',
		field: 'totalCount',
		valueColor: ({ value }: { value: unknown }) =>
			Number(value) > 0 ? 'var(--el-color-success)' : 'var(--el-color-danger)'
	},
	{
		title: '异常人数',
		field: 'abnormalCount',
		valueColor: ({ value }: { value: unknown }) =>
			Number(value) > 0 ? 'var(--el-color-danger)' : 'var(--el-color-success)'
	},
	{
		title: '环比',
		field: 'growthRate',
		suffix: '%',
		valueColor: ({ data }: { data: Record<string, unknown> }) =>
			Number(data.growthRate) < 0 ? 'var(--el-color-danger)' : 'var(--el-color-success)'
	}
]
const colorTip = computed(() =>
	colorPositive.value
		? '当前数据：异常人数 5（红）、环比 4.8%（绿）'
		: '当前数据：异常人数 0（绿）、环比 -3.2%（红）'
)

function toggleColorData(): void {
	colorPositive.value = !colorPositive.value
	colorPanelRef.value?.refresh()
}

watch(colorPanelRef, (instance) => {
	instance?.refresh()
})

/** 组件级统一配色与异常基线演示 */
const unifiedParams = ref({ month: '2026-12' })
const unifiedStatApi = () =>
	delayDemo({ status: 0, data: { totalCount: 128, passRate: 93.75, abnormalCount: 7 } })
const unifiedStatItems = [
	{ title: '总人数', field: 'totalCount' },
	{ title: '达标率', field: 'passRate', suffix: '%' },
	{ title: '异常人数', field: 'abnormalCount', danger: true }
]
const unifiedPanelRef = ref()
const singleColorPanelRef = ref()
const defaultPanelRef = ref()
const unifiedTip = ref(
	'上：value-color / title-color 统一作用于全部统计项（value-color 优先级高于 danger，异常人数同样显示蓝色）；中：color 让数字与标题同色；下：不传颜色时异常人数按 danger 红色基线展示'
)

function refreshUnifiedPanels(): void {
	unifiedPanelRef.value?.refresh()
	singleColorPanelRef.value?.refresh()
	defaultPanelRef.value?.refresh()
}

watch(unifiedPanelRef, (instance) => {
	instance?.refresh()
})
watch(singleColorPanelRef, (instance) => {
	instance?.refresh()
})
watch(defaultPanelRef, (instance) => {
	instance?.refresh()
})
</script>
