# BaseTable 自定义表格

`columns` 驱动的表格组件：列配置支持多级表头、索引列、自定义渲染、formatter、必填星号、行内预警与具名插槽；传入 `api` 时内置分页与请求防乱序，不传时只展示 `data`（无分页）；可选列显隐设置与工具栏插槽。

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
		<div class="demo-tip">已选 {{ selectionCount }} 行；工具栏可刷新数据，右侧「设置显示列」可调整列显隐。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const tableRef = ref()

const columns = [
	{ type: 'index', label: '序号' },
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'staffName', label: '姓名' },
	{ prop: 'deptName', label: '部门', minWidth: 160 },
	{ prop: 'status', label: '状态', formatter: (row, col, value) => (value === 1 ? '在职' : '离职') },
	{ prop: 'operate', label: '操作', slot: true, fixed: 'right', width: 140 }
]
</script>

<template>
	<BaseTable ref="tableRef" :columns="columns" :api="api.getList" :params="{ month: '2026-12' }">
		<template #operate="{ row }">
			<el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
		</template>
	</BaseTable>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| columns | `TableColumnConfig[]` | `[]` | 列配置，见下方「列配置」 |
| data | `unknown[]` | `[]` | 静态数据源（不传 `api` 时使用） |
| api | `(params) => Promise<unknown>` | `undefined` | 列表接口；不传时无分页，仅展示 `data` |
| params | `Record<string, unknown>` | `{}` | 查询固定参数，与分页参数合并后传给 `api` |
| modelValue | `unknown[]` | `undefined` | 列表数据的 v-model（列表变化时回写） |
| showSelection | `boolean` | `false` | 是否展示多选列（`type="selection"`，宽 55，fixed left） |
| selectionMode | `'multiple' \| 'single'` | `'multiple'` | 选择模式：`single` 只保留最后一次勾选的行，并隐藏表头全选框 |
| stripe | `boolean` | `true` | 斑马纹 |
| rowHover | `boolean` | `true` | 行悬停高亮；关闭后覆盖 el-table 默认 hover 背景 |
| highlightCurrent | `boolean` | `false` | 点击行高亮（`highlight-current-row`） |
| debounceWait | `number` | `0` | 取数防抖毫秒数；`0` 关闭（调用即请求） |
| showColumnsSetting | `boolean` | `false` | 是否展示「设置显示列」入口（需同时提供 `setting` 预设） |
| setting | `{ simple?: string[]; default?: string[] }` | `{}` | 列显隐预设：`simple` 为最简预设（锁定不可取消），`default` 为默认显示 |
| storageKey | `string` | `''` | 列设置 localStorage 键，完全由调用方决定；为空不持久化 |
| emptyText | `string` | `'-'` | 单元格空值（`null` / `undefined` / `''`）占位文案 |
| showOverflowTooltip | `boolean` | `true` | 列内容溢出省略；有自定义内容（插槽/render/formatter）的列强制关闭 |
| autoHeight | `boolean` | `false` | 为 `false` 时表格带 `flex: 1`（配合 BasePage 撑满剩余高度）；`true` 时不加 |
| rowKey | `string` | `'id'` | 行数据主键字段；行无 id 时传空串关闭 row-key |
| pageNoKey | `string` | `'pageNum'` | 分页页码参数名 |
| pageSizeKey | `string` | `'pageSize'` | 分页条数参数名 |
| dataPath | `string` | `'resultData'` | 响应中列表数据的路径，支持 `a.b.c` 嵌套 |
| totalPath | `string` | `'total'` | 响应中总条数的路径，支持 `a.b.c`；非数字按 0 处理 |
| pageSize | `number` | `20` | 初始每页条数；`refresh` / `reset` 时回归此值 |
| pageSizes | `number[]` | `[10, 20, 30, 50, 100]` | 每页条数可选项 |

## Events

| 事件名            | 参数                | 说明                                                               |
| ----------------- | ------------------- | ------------------------------------------------------------------ |
| update:modelValue | `(list: unknown[])` | 列表数据变化回写（接口结果、data 变化均会触发）                    |
| totalChange       | `(total: number)`   | 每次接口成功后抛出总条数（可用于角标、导出按钮显隐）               |
| select            | `(selection, row)`  | 勾选行变化（透传 el-table `select`，单选模式下为只含当前行的数组） |
| select-all        | `(selection)`       | 表头全选变化（透传 el-table `select-all`）                         |

## Slots

| 插槽名          | 作用域                  | 说明                                                                   |
| --------------- | ----------------------- | ---------------------------------------------------------------------- |
| toolbar         | —                       | 表格上方工具栏（左侧自定义操作区；开启列设置时右侧显示「设置显示列」） |
| `[column.prop]` | `{ scope, row, index }` | 与列 `prop` 同名的具名插槽，自定义该列单元格内容；优先级最高           |

> 表头不支持插槽自定义，表头自定义请使用列配置的 `headerRender`。

## 列配置（TableColumnConfig）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| type | `'selection' \| 'expand' \| 'index'` | 特殊列；省略为普通数据列 |
| prop | `string` | 字段名，支持 `a.b.c` 嵌套取值；同时作为插槽名 |
| label | `string` | 列标题 |
| width / minWidth | `number \| string` | 列宽；缺省 `minWidth = width \|\| 100`；索引列宽度缺省 70 |
| align | `string` | 对齐，默认 `center` |
| fixed | `string \| boolean` | 固定列（透传 `el-table-column`） |
| hidden | `boolean` | 为 `true` 时不渲染该列 |
| slot | `boolean` | 标记该列使用父组件同名具名插槽 |
| render | `(ctx) => unknown` | 自定义渲染函数；`ctx = { row, column, $index, scope, h, createElement }` |
| headerRender | `(ctx) => unknown` | 自定义表头；`ctx = { column, $index, h, createElement }` |
| formatter | `(row, column, cellValue, index) => unknown` | Element Plus 标准 formatter；返回值空时替换为 `emptyText` |
| required | `boolean` | 表头渲染红色必填星号（`headerRender` 优先） |
| warningKey | `string` | 行内预警数组字段（支持 `a.b.c` 路径）；该行有预警时展示预警图标与提示，优先于插槽 / render |
| warningMsgKey | `string` | 预警项为对象时的文案字段，默认 `msg`；元素为字符串时直接使用 |
| children | `TableColumnConfig[]` | 子列，递归渲染为多级表头 |
| 其他字段 | — | 原样透传给 `el-table-column`（如 `selectable`、`sortable`、`className`） |

单元格内容优先级：**行内预警 > 父组件具名插槽 > render > formatter > 默认渲染**（默认渲染时空值显示 `emptyText`，插槽 / render 的返回值不做空值替换）。

## 分页

- 仅传入 `api` 时渲染分页，布局固定 `total, sizes, prev, pager, next, jumper`；
- 请求参数：`{ ...params, [pageNoKey]: page, [pageSizeKey]: rows, ...obj }`；
- 每页条数变化回到第 1 页；翻页按新页码请求；
- 快速翻页 / 重复查询时按请求序号丢弃过期响应。

## 暴露方法

通过模板 `ref` 调用：

| 方法        | 参数     | 说明                                                                     |
| ----------- | -------- | ------------------------------------------------------------------------ |
| refresh     | —        | 重置页码与每页条数（回归 `pageSize` 初始值）后重新请求                   |
| search      | —        | 回到第 1 页并按当前条数请求                                              |
| reset       | `(obj?)` | 回到第 1 页、条数回归初始值、清空列表后请求；`obj` 合并优先级最高        |
| getList     | `(obj?)` | 按当前页码请求；`obj` 合并优先级最高                                     |
| getTable    | —        | 返回内部 `el-table` 实例，可调 `clearSort` / `clearSelection` 等原生方法 |
| scrollToTop | —        | 表格滚动到顶部                                                           |

## 列设置

开启 `showColumnsSetting` 并传入 `setting` 后，工具栏右侧出现「设置显示列」入口：

- 抽屉内按列树勾选显隐，提供「最简 / 默认 / 全部」预设快捷切换；
- `simple` 预设中的列同时被锁定：始终显示且不可取消；
- 显隐结果按 `storageKey` 写入 `localStorage`（组件不拼 userCode / 路由等业务键）；未传 `storageKey` 时只在本次会话生效；
- 缓存按列 prop 序列校验：列增删改后自动回落到预设，避免新列被旧缓存隐藏。

## 注意事项

- `data` 与 v-model 都可作为数据源：初始化同时传入时 v-model 生效，之后任一变化都会覆盖内部列表；一般静态表格用 `data`、接口表格用 `api` 即可；
- 请求失败只打印 `console.error`，不弹默认提示（页面可在接口层自行提示并 reject）；
- 接口响应按 `dataPath` / `totalPath` 取嵌套值，取不到列表时置 `[]`、取不到数字总数时置 0；
- 内置空态为 `BaseEmpty`（文案「暂无数据」）；
- 行无唯一主键时传 `:row-key="''"`，按对象引用识别行；
- 启用列设置（`showColumnsSetting`）时建议同时传入稳定的 `storageKey`：未传时抽屉确认结果会被 `columns` / `setting` 变化触发的重算覆盖，且不持久化。

<script setup lang="ts">
import { ref, watch } from 'vue'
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

// ClientOnly 在挂载后的下一轮才渲染内容，组件实例就绪后再触发首屏取数
watch(tableRef, (instance) => instance?.refresh())
</script>
