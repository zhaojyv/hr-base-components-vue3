# BaseTable 自定义表格

`columns` 驱动的表格组件：列配置支持多级表头、索引列、自定义渲染（`render` / `headerRender`）、`formatter`、必填星号、行内预警以及与列 `prop` 同名的具名插槽；传入 `api` 时内置分页、请求防乱序与可选防抖，不传时只展示 `data`（不渲染分页）；同时支持单选 / 多选、列显隐设置（含 localStorage 缓存）与 `toolbar` 插槽。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTable
			ref="tableRef"
			:api="mockTableApi"
			:columns="columns"
			:setting="setting"
			storage-key="docs-demo-table"
			show-selection
			show-columns-setting
			@select="handleSelect"
			@select-all="handleSelectAll"
		>
			<template #toolbar>
				<el-button
					type="primary"
					plain
					@click="tableRef?.refresh()"
				>
					刷新数据
				</el-button>
			</template>
			<template #operate="{ row }">
				<el-button
					link
					type="primary"
					@click="handleView(row)"
				>
					查看
				</el-button>
			</template>
		</BaseTable>
		<div class="demo-tip">已选 {{ selectionCount }} 行；工具栏可刷新数据，末尾「设置显示列」可调整列显隐。</div>
	</div>
</ClientOnly>

## 适用场景

- 后台列表页：`BasePage` 内放 `BaseTableSearch`（搜索区）+ `BaseTable`（表格区），搜索区固定高度、表格区自动撑满；
- 数据来自接口分页（传 `api`）或前端静态数据（只传 `data`，或直接改 `v-model`）；
- 需要列级定制：多级表头、序号列、操作列插槽、格式化展示、必填表头星号、行内异常预警；
- 需要让用户自定义显示列，并把结果按页面缓存到 `localStorage`；
- 需要单选（如选择一条记录后操作）或多选（批量操作）语义。

## 基础用法

传入 `columns` + `api` 即可启用分页和请求。**组件不会自动请求**：首屏需调用 `refresh()` / `getList()` / `search()` 之一（预览页通过 `watch(tableRef)` 触发）。

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import * as api from '@/api/attendance'

const tableRef = ref()

const columns = [
	{ type: 'index', label: '序号' },
	{ prop: 'staffCode', label: '工号', width: 120 },
	{ prop: 'staffName', label: '姓名' },
	{ prop: 'deptName', label: '部门', minWidth: 160 },
	{ prop: 'status', label: '状态', formatter: (row, column, value) => (value === 1 ? '在职' : '离职') },
	{ prop: 'operate', label: '操作', slot: true, fixed: 'right', width: 140 }
]

onMounted(() => {
	tableRef.value?.refresh()
})
</script>

<template>
	<BaseTable ref="tableRef" :columns="columns" :api="api.getList" :params="{ month: '2026-12' }">
		<template #operate="{ row }">
			<el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
		</template>
	</BaseTable>
</template>
```

静态数据场景：不传 `api`，只传 `data`（深度监听，改数组内容即时刷新），此时不渲染分页。

## 进阶用法

### 单选模式：选中一行后操作

`selectionMode="single"` 会隐藏表头全选框，并在勾选新行时逐行取消其它行；父级通过 `select` 事件只会拿到当前行。

<ClientOnly>
	<div class="demo-block">
		<BaseTable
			ref="singleTableRef"
			:api="mockTableApi"
			:columns="columns"
			show-selection
			selection-mode="single"
			@select="handleSingleSelect"
		>
			<template #toolbar>
				<el-button :disabled="!singleSelectedRow" @click="clearSingleSelection">清空选择</el-button>
				<el-button type="primary" :disabled="!singleSelectedRow" @click="editSingleRow">编辑选中行</el-button>
			</template>
			<template #operate="{ row }">
				<el-button link type="primary" @click="viewSingleRow(row)">查看</el-button>
			</template>
		</BaseTable>
		<div class="demo-tip">{{ singleTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const tableRef = ref()
const selectedRow = ref<Record<string, unknown> | null>(null)

function handleSelect(selection: unknown[]): void {
	selectedRow.value = (selection[0] as Record<string, unknown>) || null
}

function clearSelection(): void {
	tableRef.value?.getTable()?.clearSelection()
	selectedRow.value = null
}
</script>

<template>
	<BaseTable
		ref="tableRef"
		:columns="columns"
		:api="api.getList"
		show-selection
		selection-mode="single"
		@select="handleSelect"
	>
		<template #toolbar>
			<el-button :disabled="!selectedRow" @click="clearSelection">清空选择</el-button>
			<el-button type="primary" :disabled="!selectedRow">编辑选中行</el-button>
		</template>
	</BaseTable>
</template>
```

### 多级表头 + 必填星号 + 行内预警

`children` 递归渲染为多级表头；`required` 在表头渲染红色星号；`warningKey` 指向行内的预警数组字段（支持 `a.b.c` 路径），有预警时该单元格展示预警图标，提示文案由 `warningMsgKey`（默认 `msg`）提取。

<ClientOnly>
	<div class="demo-block">
		<BaseTable
			:columns="warningColumns"
			:data="warningTableRows"
		/>
		<div style="margin-top: 8px">
			<el-button @click="warningEnabled = !warningEnabled">
				{{ warningEnabled ? '清除行内预警' : '恢复行内预警' }}
			</el-button>
		</div>
		<div class="demo-tip">{{ warningTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
const columns = [
	{
		label: '员工信息',
		children: [
			{ prop: 'staffCode', label: '工号', required: true },
			{ prop: 'staffName', label: '姓名', required: true }
		]
	},
	{
		label: '考勤',
		children: [
			{ prop: 'attendanceDate', label: '日期' },
			{
				prop: 'clockTime',
				label: '打卡时间',
				// 行数据：{ clockTime: '09:12', warnings: [{ type: 'late', msg: '迟到 12 分钟' }] }
				warningKey: 'warnings',
				warningMsgKey: 'msg'
			}
		]
	}
]
</script>

<template>
	<BaseTable :columns="columns" :data="rows" />
</template>
```

### 自定义分页参数 + 嵌套响应路径 + 列显隐缓存

后端分页参数名、响应结构不统一时，用 `pageNoKey` / `pageSizeKey` / `dataPath` / `totalPath` 适配；开启 `showColumnsSetting` 并传入 `setting` 后，列显隐按页面持久化（传 `storageKey` 时直接作为缓存键，未传时按原宿主规则由 `userCode + 路由 + setting.id` 自动生成）。

<ClientOnly>
	<div class="demo-block">
		<BaseTable
			ref="nestedTableRef"
			:columns="nestedColumns"
			:api="mockNestedPageApi"
			page-no-key="pageIndex"
			page-size-key="limit"
			data-path="data.records"
			total-path="data.total"
			:page-size="5"
			:page-sizes="[5, 10]"
			show-columns-setting
			:setting="nestedSetting"
			storage-key="docs-demo-attendance-columns"
			@total-change="handleNestedTotal"
		>
			<template #toolbar>
				<el-button type="primary" plain @click="nestedTableRef?.refresh()">刷新数据</el-button>
			</template>
		</BaseTable>
		<div class="demo-tip">
			接口返回 { data: { records, total } }，分页参数名为 pageIndex / limit；当前总数：{{ nestedTotal }}；列显隐会写入
			storageKey 缓存。
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const tableRef = ref()
const total = ref(0)

// 接口响应示例：{ data: { records: [...], total: 128 } }
</script>

<template>
	<BaseTable
		ref="tableRef"
		:columns="columns"
		:api="api.getPage"
		:params="{ keyword: keyword }"
		page-no-key="pageIndex"
		page-size-key="limit"
		data-path="data.records"
		total-path="data.total"
		:page-size="50"
		:page-sizes="[20, 50, 100]"
		show-columns-setting
		:setting="{ simple: ['staffCode'], default: ['staffCode', 'staffName', 'deptName'] }"
		storage-key="attendance-list-columns"
		@total-change="total = $event"
	/>
</template>
```

## Props

共 25 个 props。

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| columns | `TableColumnConfig[]` | `[]` | 列配置，见下方「列配置」；深度监听，外部更新后重算渲染列 |
| data | `unknown[]` | `[]` | 静态数据源；**仅在不传 `api` 时**生效（深度监听并即时同步列表） |
| modelValue | `unknown[]` | `undefined` | `v-model`：外部列表注入，列表变化时通过 `update:modelValue` 回写（接口结果也会回写） |
| api | `(params) => Promise<unknown>` | `undefined` | 列表接口；不传时无分页，仅展示 `data`，`getList` 不会发起请求 |
| formatterData | `(list: unknown[]) => unknown[]` | `null` | 列表结果转换函数：接口返回的列表经此函数转换后再展示 / 回写（仅传 `api` 时生效，静态 `data` 不经过） |
| params | `Record<string, unknown>` | `{}` | 查询固定参数，与分页参数合并后传给 `api` |
| dataPath | `string` | 全局配置，缺省 `'resultData'` | 响应中列表数据的路径，支持 `a.b.c`；取不到或非数组时列表置 `[]` |
| totalPath | `string` | 全局配置，缺省 `'total'` | 响应中总条数的路径，支持 `a.b.c`；非数字时总数置 `0` |
| pageNoKey | `string` | 全局配置，缺省 `'pageNum'` | 页码参数名 |
| pageSizeKey | `string` | 全局配置，缺省 `'pageSize'` | 每页条数参数名 |
| pageSize | `number` | `20` | 初始每页条数；变化时同步内部条数，`refresh` / `reset` 时回归此值 |
| pageSizes | `number[]` | `[10, 20, 30, 50, 100]` | 每页条数可选项 |
| debounceWait | `number` | `0` | 取数防抖毫秒数；`0` 关闭（调用即请求）；`> 0` 时立即置加载态、请求按静默窗口收敛 |
| emptyText | `string` | `'-'` | 单元格空值（`null` / `undefined` / `''`）占位文案 |
| showOverflowTooltip | `boolean` | `true` | 列内容溢出省略；列级 `showOverflowTooltip` 可单独覆盖；未配置时 `prop` 为 `action` / `operate` 的列关闭（避免截断按钮），其余列（含插槽/formatter 自定义内容列）沿用本配置；多级表头的分组列固定开启 |
| autoHeight | `boolean` | `false` | 为 `false` 时表格带 `flex: 1`（配合 BasePage 撑满剩余高度）；为 `true` 时不加 |
| rowKey | `string` | `'id'` | 行数据主键字段；行无唯一主键时传空串（按对象引用识别行） |
| showSelection | `boolean` | `false` | 是否渲染多选列（宽 55、居中、`fixed="left"`） |
| selectionMode | `'multiple' \| 'single'` | `'multiple'` | 选择模式；`single` 只保留最后一次勾选的行，并隐藏表头全选框 |
| stripe | `boolean` | `true` | 斑马纹 |
| rowHover | `boolean` | `true` | 行悬停高亮；关闭后覆盖 el-table 默认 hover 背景 |
| highlightCurrent | `boolean` | `false` | 点击行高亮（`highlight-current-row`）；默认关闭，传 `true` 开启 |
| showColumnsSetting | `boolean` | `false` | 是否展示「设置显示列」入口；还需 `setting.simple` / `setting.default` 至少一项非空 |
| setting | `{ simple?: string[]; default?: string[]; id?: string }` | `{}` | 列显隐预设：`default` 为默认显示；`simple` 为最简预设（锁定不可取消）；未提供 `simple` 时 `default` 中的列同样会被锁定；`id` 是可选的缓存标识后缀（未传 `storageKey` 时生效） |
| storageKey | `string` | `''` | 外部列设置 localStorage 键：传入时直接作为缓存键（兼容旧用法）；未传时按原宿主规则生成 `${userCode}_${route.path}${setting.id ? '_' + setting.id : ''}`（`userCode` 取自 `sessionStorage.system-userInfo`）；`userCode` 与路由均不可用时为空键、不持久化 |

其余属性（如 `row-class-name`、`default-sort`、`span-method`）经 `$attrs` 透传给内部 `el-table`。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(list: unknown[])` | 列表变化回写：接口成功、`data` 变化、`reset` 清空/恢复时触发 |
| totalChange | `(total: number)` | 每次接口成功后抛出总条数（可用于角标、导出入口显隐） |
| select | `(selection: unknown[], row: Record<string, unknown>)` | 勾选行变化；单选模式下 `selection` 固定为只含当前行的数组（取消当前行时为空数组） |
| select-all | `(selection: unknown[])` | 表头全选变化（单选模式表头选框被隐藏，用户无法触发） |
| selection-change（透传） | `(selection: unknown[])` | 组件**未声明**该事件，监听器经 `$attrs` 落到内部 `el-table`，拿到 el-table 原始负载。多选模式下与当前勾选一致；单选模式下会先收到仅含新行、随后收到含旧行的过期数组（内部取消其它行发生在 el-table 派发之后），请改用 `select` 判断单选结果 |

其余 `el-table` 事件（`row-click`、`sort-change`、`expand-change` 等）同样经 `$attrs` 透传，不属于组件自身事件签名。

## Slots

| 插槽名 | 作用域 | 说明 |
| --- | --- | --- |
| toolbar | — | 表格上方工具栏（左侧自定义操作区）；开启列设置时在自定义操作区之后追加「设置显示列」按钮（左侧最后一个）；两者都没有时整个工具栏不渲染 |
| `[column.prop]` | `{ scope, row, index }` | 与列 `prop` 同名的具名插槽，自定义该列单元格；`scope` 为 el-table-column 的作用域（含 `row` / `column` / `$index`） |

> 空态固定为 `BaseEmpty`（「暂无数据」），没有对外空态插槽；表头不支持插槽自定义，请使用列配置的 `headerRender`。

## 暴露方法

通过模板 `ref` 调用：

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| refresh | — | 重置页码为 1、每页条数回归 `pageSize` 初始值后取数 |
| getList | `(obj?)` | 按当前页码 / 条数取数；`obj` 合并进请求参数且优先级最高 |
| search | — | 回到第 1 页并按当前条数取数（不重置条数） |
| reset | `(obj?)` | 回到第 1 页、条数回归 `pageSize`；有 `api` 时清空列表，无 `api` 时恢复 `props.data`；立即回写 `v-model` 后取数 |
| getTable | — | 返回内部 `el-table` 实例，可调用 `clearSort()` / `clearSelection()` / `getSelectionRows()` 等原生方法 |
| scrollToTop | — | 表格滚动回顶部（依次查找 `.el-scrollbar__wrap` 与 `.el-table__body-wrapper`） |

## 列配置（TableColumnConfig）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| type | `'selection' \| 'expand' \| 'index'` | 特殊列；省略为普通数据列 |
| prop | `string` | 字段名，支持 `a.b.c` 嵌套取值；同时作为父组件插槽名 |
| label | `string` | 列标题 |
| width / minWidth | `number \| string` | 列宽；普通列缺省 `minWidth = width \|\| 100`，索引列缺省 70 |
| align | `string` | 对齐，默认 `center` |
| fixed | `string \| boolean` | 固定列（透传 `el-table-column`） |
| selectable | `(row, index) => boolean` | 是否允许勾选（多选列） |
| slot | `boolean` | 标记该列使用父组件同名具名插槽渲染单元格 |
| render | `(ctx) => unknown` | 自定义单元格；`ctx = { row, column, $index, scope, h, createElement }` |
| headerRender | `(ctx) => unknown` | 自定义表头；`ctx = { column, $index, h, createElement }`，优先于 `required` 星号 |
| formatter | `(row, column, cellValue, index) => unknown` | Element Plus 标准 formatter；返回值空时替换为 `emptyText` |
| required | `boolean` | 表头渲染红色必填星号 |
| warningKey | `string` | 行内预警数组字段（支持 `a.b.c` 路径）；有预警时优先展示预警图标 |
| warningMsgKey | `string` | 预警项为对象时的文案字段，默认 `msg`；元素为字符串时直接使用 |
| children | `TableColumnConfig[]` | 子列，递归渲染为多级表头 |
| hidden | `boolean` | 为 `true` 时不渲染该列（列设置内部标记） |
| disabled | `boolean` | 列设置内部标记：锁定列会同时写入 `disabled` 与 `noSetColumn`；面板是否禁用实际由 `noSetColumn` 决定 |
| noSetColumn | `boolean` | 锁定列：列设置面板中始终勾选且不可取消（面板节点的 `disabled` 绑定此字段） |
| 其他字段 | — | 原样透传给 `el-table-column`（如 `sortable`、`className`、`filters`） |

**内部字段不透传**：`slot`、`render`、`headerRender`、`formatter`、`hidden`、`disabled`、`noSetColumn`、`required`、`warningKey`、`warningMsgKey`、`children`（以及 ColumnRender 的 `childrenKey`）由组件消费，不会传给 `el-table-column`，避免 Element Plus 收到未知 prop。

**单元格内容优先级**：行内预警 > 父组件同名具名插槽 > `render` > `formatter` > 默认渲染。默认渲染与 `formatter` 分支会把空值替换为 `emptyText`；插槽 / `render` 的返回值不做空值替换。

**索引列**：序号跨页连续，值为 `(page - 1) * rows + $index + 1`（`page` / `rows` 为当前分页状态）；宽度缺省 70、默认居中、关闭溢出提示。`type: 'selection'` / `'expand'` 直接透传列配置；若同时开启 `showSelection` 又配置 `type: 'selection'` 列，会出现两列多选框，按需二选一。

## 行为与状态

### 数据源与优先级

- **不传 `api`**：`data` 深度监听并立即同步到列表，改数组内容即时刷新（静态表格）；
- **传 `api`**：`data` 不参与列表维护（避免请求结果被父级静态数据覆盖）；列表由接口结果维护，`reset` 时清空；
- `v-model`（`modelValue`）始终可注入初始列表，接口成功后回写覆盖；无 `api` 时 `data` 变化、以及接口成功时都会触发 `update:modelValue`；
- 组件挂载后不会自动请求，需主动调用暴露方法。

### 分页与请求

- 仅传入 `api` 时渲染分页，布局固定 `total, sizes, prev, pager, next, jumper`（无背景色）；
- 请求参数：`{ ...params, [pageNoKey]: page, [pageSizeKey]: rows, ...obj }`；分页参数会覆盖 `params` 中的同名键，`obj` 优先级最高；
- 每页条数变化 → 回到第 1 页请求；翻页 → 按新页码请求；
- 通过分页切换的条数只改内部状态，不会回写 `pageSize`；`pageSize` 变化时会同步内部条数，`refresh` / `reset` 时回归最新的 `pageSize`；
- 响应按 `dataPath` 取列表（取不到置 `[]`）、按 `totalPath` 取总数（非数字置 `0`）；路径传空串时直接取响应本身；
- `dataPath` / `totalPath` / `pageNoKey` / `pageSizeKey` 支持全局统一配置，优先级：组件 props > 全局配置 > 默认值：

```ts
// main.ts：通过 install options 统一配置（也可后续调用 setBaseTableConfig 增量更新）
app.use(BaseComponentsVue3, {
	adapters,
	table: {
		dataPath: 'data.records',
		totalPath: 'data.total',
		pageNoKey: 'pageIndex',
		pageSizeKey: 'limit'
	}
})
// 或
import { setBaseTableConfig } from 'hr-base-components-vue3'
setBaseTableConfig({ pageNoKey: 'pageIndex', pageSizeKey: 'limit' })
// 单个表格单独配置：直接传组件 props 即可覆盖全局配置
// <BaseTable :data-path="'data.records'" :total-path="'data.total'" page-no-key="pageIndex" page-size-key="limit" />
```

- 每次请求自增序号，快速翻页 / 重复查询时丢弃过期响应，旧结果不会覆盖新数据；
- 接口同步抛错与 Promise 拒绝都只 `console.error`（页面可在接口层自行提示并 reject，组件兜底消费避免 unhandled rejection）；失败不会更新总数。

### 防抖 loading

- `debounceWait` 为 `0`：调用即请求，loading 随请求生命周期；
- `debounceWait > 0`：`getList` 被调用时**立即**置 loading 给出反馈，实际请求在最后一次调用静默 `debounceWait` 毫秒后发出（尾部防抖，窗口内多次调用只发最后一次）；
- 防抖窗口内切换 `debounceWait` 或组件卸载会取消挂起请求并复位 loading；若窗口内 `api` 被移除，触发时不会再请求并会复位 loading，不会卡在加载态；
- 防抖只作用于 `getList` 链路（翻页、`refresh`、`search`、`reset` 内部同样走 `getList`），请求序号仍保证过期响应被丢弃。

### 单选 / 多选与 selection-change

- `showSelection` 渲染多选列（宽 55、居中、左固定）；
- `multiple`：`select` 原样转发 el-table 的勾选数组；`select-all` 转发全选数组；
- `single`：勾选新行后内部逐个取消其它行（不使用 `clearSelection`），父级 `select` 只收到当前行；允许取消当前行，此时 `select` 收到空数组；
- `single` 通过 CSS 隐藏表头全选框（保留占位，避免表头错位）；
- `selection-change` 未声明为组件事件，经 `$attrs` 透传给 `el-table`。单选模式切换行时，el-table 先派发含新旧两行的数组，内部取消旧行又会派发一次，最后还会派发一次 el-table 计算好的过期数组，因此**单选请监听 `select`**；多选可直接监听 `selection-change`，也可用 `getTable().getSelectionRows()` 主动读取。

### 列显隐设置与缓存

- 入口条件：`showColumnsSetting` 为 `true`，且 `setting.simple` / `setting.default` 至少一项非空；两者都没有时按钮不渲染（`all` 预设由当前列自动生成，不能单独开启入口）；
- 抽屉内容：按列树勾选显示列（多级表头保留层级、分组列不可单独隐藏），提供「最简 / 默认 / 全部」预设快捷切换；
- 预设语义：`default` 为默认显示的叶子列（缺省时全部显示）；锁定列来源为 `simple`，`simple` 为空时改取 `default`（即只传 `default` 时这些列也不可取消）；锁定列同时写入 `hidden=false`、`disabled=true`、`noSetColumn=true`；
- 缓存键：外部传入 `storageKey` 时直接使用该键（兼容旧用法，此时忽略 `setting.id`）；未传时按原宿主规则生成 `${userCode}_${route.path}${setting.id ? '_' + setting.id : ''}`（`userCode` 取自 `sessionStorage.getItem('system-userInfo')`，`route.path` 取自当前路由，传入 `setting.id` 时追加为后缀）；`userCode` 与当前路由均不可用时键为空，不持久化；
- 读取净化：只接受「`prop` 为非空字符串 + `hidden` 为布尔」的缓存项，未知列、字符串 `"true"`、数字、`null` 等脏数据一律丢弃，最坏情况回落预设，不影响渲染；
- 列结构校验：按列 `prop` 序列（含子列、顺序敏感）比较缓存与当前列，列增删改后缓存失效并回落预设，同时覆盖旧缓存，避免新列被旧缓存隐藏；
- 缓存只用于恢复显隐标记，列定义始终取当前 `columns`（JSON 缓存不带 `render` / `formatter` 等函数）；写入失败（隐私模式、配额超限）仅告警，不影响本次显隐；
- `columns` / `setting` / `showColumnsSetting` / 解析后的缓存键任一变化都会按预设重算（有可用缓存时恢复显隐），覆盖之前的手动勾选结果。

### 空态、高度与样式

- 空态固定渲染 `BaseEmpty`（默认「暂无数据」）；
- 工具栏独立渲染为白底操作条（`.BaseTableAction`：`padding: 10px 16px`、`margin-bottom: 10px`、`gap: 8px`，背景 `#ffffff`）；无 `toolbar` 插槽且未开启列设置入口时不渲染；开启列设置时「设置显示列」按钮位于自定义操作区之后（不再右对齐，间距由 `gap: 8px` 与按钮自身样式共同提供）；
- `autoHeight` 为 `false`（默认）时根表格加 `flex: 1`，需外层为有确定高度的 flex 容器（如 `BasePage`）才能撑满；显式固定高度时传 `auto-height`；内部 `el-table` 默认 `height="100%"`，父容器必须有确定高度；
- `stripe` 默认 `true`；`rowHover` 关闭时同时覆盖 CSS `:hover` 与 `hover-row` 类，斑马纹行保留原底色；
- 主题色跟随 Element Plus 变量（`--el-bg-color` / `--el-fill-color-lighter` / `--el-color-danger`），接入暗色或品牌主题无需改组件。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 传了 `api`，为什么表格没有自动加载？ | 组件不会自动请求；首屏调用 `refresh()` / `getList()` / `search()`，或用 `watch(tableRef)` 在实例就绪后触发 |
| 传了 `api` 后修改 `data`，为什么表格不更新？ | 有 `api` 时 `data` 不参与列表维护；改查询条件后调用 `search()`，或直接改 `v-model` / 接口返回 |
| 单选模式监听 `selection-change` 为什么拿到两行？ | 该事件经 `$attrs` 透传自 `el-table`，单选时内部取消旧行发生在派发之后，负载存在中间态/过期值；请监听 `select` |
| 开启了 `showColumnsSetting`，为什么没有「设置显示列」按钮？ | 还需提供 `setting.simple` 或 `setting.default`；两者都为空时没有可切换的预设 |
| 只配了 `setting.default`，为什么这些列在面板里无法取消？ | 未提供 `simple` 时锁定列会改取 `default`，这些列被锁定为始终显示；如需只锁定少量列，请提供一个非空的 `simple` 预设，锁定范围就只取 `simple` |
| 列设置确认后刷新页面又恢复了？ | 列结构发生变化导致缓存按 `prop` 序列校验失效并回落预设；或外部传入的 `storageKey` 与确认时不一致（未传 `storageKey` 时检查 `sessionStorage.system-userInfo` 的 `userCode` 与当前路由） |
| 缓存被写坏会导致表格渲染失败吗？ | 不会；读取时按白名单净化，解析失败或类型不符时按无缓存处理并回落预设 |
| `slot: true` 的列为什么是空白？ | 声明了 `slot` 但没有提供同名列插槽时，单元格内容为空；请补齐 `<template #propName>` |
| 行没有 `id` 或 `id` 重复，勾选错乱怎么办？ | 传业务唯一字段给 `rowKey`；确实无主键时传空串（按对象引用识别行） |
| 如何获取当前全部勾选行？ | 监听 `select` / `select-all` 保存，或调用 `getTable().getSelectionRows()` |
| 表格没有撑满页面高度？ | 默认 `autoHeight=false` 会给表格加 `flex: 1`，需要祖先为 flex 布局且有确定高度（如 `BasePage`）；也可显式传 `auto-height` 后自行控制高度 |
| 刷新后想回到顶部？ | `refresh()` 后调用 `scrollToTop()`（内部兼容 `.el-scrollbar__wrap`） |
| 接口失败为什么没有提示？ | 组件只 `console.error` 并丢弃结果；业务提示请在接口层统一处理 |

## 相关组件

- [BaseTableSearch](./BaseTableSearch.md)：搜索区，查询 / 重置后调用 `tableRef.search()`；
- [BasePage](./BasePage.md)：页面容器，为表格提供 `flex: 1` 撑高环境；
- [BaseExport](./BaseExport.md)：导出当前查询条件的数据，常与 `totalChange` 配合控制入口显隐；
- [BaseBatchImport](./BaseBatchImport.md)：批量导入，`success` 后刷新表格；
- [BaseImport](./BaseImport.md)：单文件导入按钮，导入完成后刷新表格；
- [BaseEmpty](./BaseEmpty.md)：表格内置的空态组件。

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { mockTableApi } from '../.vitepress/theme/mock'

const tableRef = ref()
const selectionCount = ref(0)

const columns = [
	{ type: 'index', label: '序号' },
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'staffName', label: '姓名' },
	{ prop: 'deptName', label: '部门', minWidth: 160 },
	{
		prop: 'status',
		label: '状态',
		formatter: (row: unknown, col: unknown, value: unknown) => (value === 1 ? '在职' : '离职')
	},
	{ prop: 'operate', label: '操作', slot: true, fixed: 'right', width: 140 }
]

const setting = {
	simple: ['staffCode', 'staffName'],
	default: ['staffCode', 'staffName', 'deptName', 'status', 'operate']
}

function handleSelect(selection: unknown[]): void {
	selectionCount.value = selection.length
}

function handleSelectAll(selection: unknown[]): void {
	selectionCount.value = selection.length
}

function handleView(row: Record<string, unknown>): void {
	ElMessage.success(`查看：${row.staffName}`)
}

/** 单选模式演示 */
const singleTableRef = ref()
const singleSelectedRow = ref<Record<string, unknown> | null>(null)
const singleTip = computed(() =>
	singleSelectedRow.value
		? `已选 1 行：${singleSelectedRow.value.staffName}（${singleSelectedRow.value.staffCode}）`
		: '未选择行；勾选一行后其它行会自动取消'
)

function handleSingleSelect(selection: unknown[]): void {
	singleSelectedRow.value = (selection[0] as Record<string, unknown>) || null
}

function clearSingleSelection(): void {
	singleTableRef.value?.getTable()?.clearSelection()
	singleSelectedRow.value = null
}

function editSingleRow(): void {
	if (singleSelectedRow.value) ElMessage.success(`编辑：${singleSelectedRow.value.staffName}`)
}

function viewSingleRow(row: Record<string, unknown>): void {
	ElMessage.success(`查看：${row.staffName}`)
}

/** 多级表头 + 必填星号 + 行内预警演示 */
const warningEnabled = ref(true)
const warningColumns = [
	{
		label: '员工信息',
		children: [
			{ prop: 'staffCode', label: '工号', required: true },
			{ prop: 'staffName', label: '姓名', required: true }
		]
	},
	{
		label: '考勤',
		children: [
			{ prop: 'attendanceDate', label: '日期' },
			{ prop: 'clockTime', label: '打卡时间', warningKey: 'warnings', warningMsgKey: 'msg' }
		]
	}
]
const warningSourceRows = [
	{
		id: 1,
		staffCode: 'E001',
		staffName: '张三',
		attendanceDate: '2026-12-01',
		clockTime: '09:12',
		warnings: [{ type: 'late', msg: '迟到 12 分钟' }]
	},
	{
		id: 2,
		staffCode: 'E002',
		staffName: '李四',
		attendanceDate: '2026-12-01',
		clockTime: '08:55',
		warnings: [] as Array<{ type: string; msg: string }>
	},
	{
		id: 3,
		staffCode: 'E003',
		staffName: '王五',
		attendanceDate: '2026-12-01',
		clockTime: '',
		warnings: [{ type: 'missing', msg: '缺少下班打卡' }]
	}
]
const warningTableRows = computed(() =>
	warningSourceRows.map((row) => ({ ...row, warnings: warningEnabled.value ? row.warnings : [] }))
)
const warningTip = computed(() =>
	warningEnabled.value
		? 'E001 迟到、E003 缺少打卡：打卡时间单元格显示预警图标；工号 / 姓名表头带红色星号'
		: '预警已清除，单元格按普通内容（空值展示 -）渲染'
)

/** 自定义分页参数 + 嵌套响应路径 + 列显隐缓存演示 */
const nestedTableRef = ref()
const nestedTotal = ref(0)
const nestedSetting = {
	simple: ['staffCode'],
	default: ['staffCode', 'staffName', 'deptName']
}
const nestedColumns = [
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'staffName', label: '姓名' },
	{ prop: 'deptName', label: '部门', minWidth: 160 },
	{
		prop: 'status',
		label: '状态',
		formatter: (row: unknown, col: unknown, value: unknown) => (value === 1 ? '在职' : '离职')
	}
]
const nestedSourceRows = Array.from({ length: 12 }, (_, index) => ({
	id: index + 1,
	staffCode: `E${String(index + 1).padStart(3, '0')}`,
	staffName: ['张三', '李四', '王五', '赵六'][index % 4],
	deptName: ['人力资源部', '研发中心', '运营中心'][index % 3],
	status: index % 4 === 0 ? 0 : 1
}))

/** 局部 mock：分页参数为 pageIndex / limit，列表与总数在 data.records / data.total */
function mockNestedPageApi(params: Record<string, unknown>): Promise<unknown> {
	const pageIndex = Number(params.pageIndex || 1)
	const limit = Number(params.limit || 5)
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve({
				data: {
					records: nestedSourceRows.slice((pageIndex - 1) * limit, pageIndex * limit),
					total: nestedSourceRows.length
				}
			})
		}, 200)
	})
}

function handleNestedTotal(value: number): void {
	nestedTotal.value = value
}

// ClientOnly 在挂载后的下一轮才渲染内容，组件实例就绪后再触发首屏取数
watch(tableRef, (instance) => instance?.refresh())
watch(singleTableRef, (instance) => instance?.refresh())
watch(nestedTableRef, (instance) => instance?.refresh())
</script>
