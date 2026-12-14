# BaseSearch 远程搜索下拉

基于 `el-select` 的远程搜索下拉：输入关键字后按防抖调用 `api` 取选项，内置加载态、过期响应丢弃、已选保留与卸载清理；单选存选项值，多选存选项对象数组。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseSearch v-model="empCode" :api="mockSearchApi" search-key="keyword" placeholder="输入关键字搜索（如 张）" />
		<div class="demo-tip">当前选中：{{ empCode || '（未选择）' }}</div>
	</div>
</ClientOnly>

## 适用场景

- 选项数量大、无法一次性下发：按关键字远程查询员工、工号、字典项；
- 搜索区 / 表单里需要「输入即搜」的下拉：内置 500ms 防抖、加载态与竞态保护；
- 多选场景且需要拿到完整选中项对象（如同时取工号与姓名）：多选 v-model 直接回传对象数组；
- 选项字段与默认 `value` / `label` 不一致：通过 `valueName` / `labelName` 适配接口返回。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const empCode = ref('')

/** 远程搜索接口：返回 { contents: [...] } 或 { data: [...] } */
async function searchEmp(params: Record<string, unknown>): Promise<unknown> {
	// api.searchEmp(params) —— params 已包含固定参数、分页与关键字
	return api.searchEmp(params)
}
</script>

<template>
	<BaseSearch
		v-model="empCode"
		:api="searchEmp"
		search-key="keyword"
		:params="{ companyId: 1 }"
		placeholder="请输入工号搜索"
	/>
</template>
```

接口行的字段不是 `value` / `label` 时，用 `value-name` / `label-name` 覆盖：

```vue
<BaseSearch v-model="value" :api="searchApi" value-name="code" label-name="name" />
```

## 进阶用法

### 多选 + 自定义字段

<ClientOnly>
	<div class="demo-block">
		<BaseSearch
			v-model="multiStaffSelected"
			:api="searchStaffApi"
			search-key="keyword"
			value-name="staffCode"
			label-name="staffName"
			multiple
			placeholder="搜索员工（可多选，输入 张 / 李 / 王）"
		/>
		<div class="demo-tip">已选 {{ multiStaffSelected.length }} 人：{{ multiStaffTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

/** 多选 v-model 是「选项对象数组」，不是值数组 */
const selected = ref<Array<Record<string, unknown>>>([])

/** 接口返回 contents: [{ staffCode, staffName }] */
async function searchStaff(params: Record<string, unknown>): Promise<unknown> {
	return api.searchStaff(params)
}
</script>

<template>
	<BaseSearch
		v-model="selected"
		:api="searchStaff"
		search-key="keyword"
		value-name="staffCode"
		label-name="staffName"
		multiple
		placeholder="搜索员工（可多选）"
	/>
	<div>已选 {{ selected.length }} 人</div>
</template>
```

### 编辑回显与清空处理

<ClientOnly>
	<div class="demo-block">
		<BaseSearch
			v-model="singleEmpCode"
			:api="searchEmpApi"
			search-key="keyword"
			placeholder="输入 E001 / 张 搜索"
			@change="handleSingleChange"
		/>
		<div style="margin-top: 8px">
			<el-button @click="assignEditValue">编辑态直接赋值 E001</el-button>
			<el-button @click="clearSingleValue">父级清空绑定值</el-button>
		</div>
		<div class="demo-tip">绑定值：{{ singleEmpCode || '（空串）' }}；change：{{ singleChangeTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref, onMounted } from 'vue'

const staffCode = ref('')

/** 业务搜索接口（示例占位，返回 { contents: [...] }） */
async function searchEmp(): Promise<unknown> {
	return { contents: [] }
}

/** 选中项对象（单选未命中 / 清空时为 undefined） */
function handleChange(emp?: { value?: string; label?: string }): void {
	console.log('选中', emp)
}

onMounted(() => {
	// 编辑态直接赋值：组件不会预加载选项，需由用户搜索命中后才有 label
	staffCode.value = 'E001'
})
</script>

<template>
	<BaseSearch
		v-model="staffCode"
		:api="searchEmp"
		search-key="keyword"
		placeholder="请输入工号"
		@change="handleChange"
	/>
</template>
```

### 嵌入搜索区插槽

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch
			v-model="bsQuery"
			:schema="bsSchema"
			@search="handleBsSearch"
		>
			<template #staffCode>
				<BaseSearch
					v-model="bsQuery.staffCode"
					:api="searchEmpApi"
					search-key="keyword"
					@change="handleBsFillName"
				/>
			</template>
		</BaseTableSearch>
		<div class="demo-tip">查询参数：{{ bsQueryTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const query = ref<Record<string, unknown>>({})
const schema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } }
]

async function searchEmp(): Promise<unknown> {
	return api.searchEmp({})
}

/** 选中员工后顺带回填姓名 */
function fillName(emp?: { label?: string }): void {
	query.value.staffName = emp?.label || ''
}
</script>

<template>
	<BaseTableSearch v-model="query" :schema="schema">
		<template #staffCode>
			<BaseSearch v-model="query.staffCode" :api="searchEmp" search-key="keyword" @change="fillName" />
		</template>
	</BaseTableSearch>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| api | `(params: Record<string, unknown>) => Promise<unknown>` | — | **必填**，远程搜索接口；入参为合并后的查询条件 |
| modelValue | `string \| number \| array \| null \| undefined` | `undefined` | v-model 绑定值：单选为选项值，多选为选项对象数组 |
| searchKey | `string` | `''` | 关键字写入查询条件的字段名；为空时不向接口传关键字键 |
| keyName | `string` | `''` | 声明但未参与逻辑，兼容保留 |
| params | `Record<string, unknown>` | `{}` | 固定查询参数，与分页参数、关键字合并后传给接口 |
| placeholder | `string` | `'请选择'` | 占位提示 |
| valueName | `string` | `'value'` | 选项值字段名 |
| labelName | `string` | `'label'` | 选项文本字段名 |
| multiple | `boolean` | `false` | 是否多选 |
| disabled | `boolean` | `false` | 是否禁用 |

其余属性通过 `$attrs` 透传给 `el-select`（如 `size`、`filterable`、`clearable`、`style`）。组件内部固定开启 `filterable`、`remote`、`reserve-keyword`、`clearable` 与 `width: 100%`，透传同名属性可覆盖。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(value: unknown)` | 单选回传选中项的 `valueName` 字段值，清空回传空串；多选回传选中项**对象数组** |
| change | `(value: unknown)` | 单选回传选中项对象（清空或未命中时为 `undefined`）；多选回传选中项对象数组 |

## Slots

无。下拉选项完全由 `api` 结果渲染（按 `valueName` / `labelName` 取值），不支持注入自定义选项模板。

## 暴露方法

无。组件未通过 `defineExpose` 暴露方法或属性；如需外部触发搜索，请直接修改绑定值或让用户输入。

## 行为与状态

### 请求与防抖

- 输入关键字触发 `remote-method`，内部防抖 **500ms**；组件卸载时取消未执行的定时器；
- 关键字为空白（`trim()` 后为空）时不发请求，并**作废在途请求、清空当前选项**（多选已选标签由缓存合并保留，不受影响）；
- 请求参数固定为 `{ ...params, page: 1, rows: 10000 }`，`searchKey` 非空时再写入 `params[searchKey] = 关键字`；
- 实际传给接口的是**原始关键字**（未 `trim`），只有「是否发请求」按 `trim` 后判断；
- `searchKey` 为空串时不写关键字字段，接口无法感知输入内容，适合接口不需要关键字的特殊场景。

### 响应与竞态

- 响应兼容 `{ contents: [...] }` 与 `{ data: [...] }`，优先取 `contents`；两者都必须是数组，结构不符时可能进入失败分支或展示异常；
- 每次成功响应会**整体替换**当前选项列表（多选时再合并已选项）；
- 内部维护请求序号：快速输入时先发后到的响应会被丢弃，不会覆盖最新结果；`loading` 只由最新请求复位；
- 请求失败：`console.error` + `ElMessage.error(message || '查询失败')`，并清空当前选项；多选已选标签因缓存合并仍会保留；
- `api` 运行时缺失（如配置漏传）：`ElMessage.error('请传入 api 方法')` 后直接返回，加载态复位，不抛未捕获异常。

### 单选语义

- 选项值取 `valueName` 字段，v-model 存该值；`change` 回传选中项**对象**，清空时回传 `undefined`；
- 清空时 `update:modelValue` 收到空串 `''`；
- 组件没有内部选中态，`currentValue` 直接由 `modelValue` 计算：父级不更新 `v-model` 时，选择不会保持；
- 查找选中项只在**当前选项列表**中进行（单选不做已选缓存），接口失败 / 选项被替换后找不到对应项时，`change` 回传 `undefined`。

### 多选语义

- 多选时 `el-option` 的 `value` 传的是**选项对象**，v-model 与 `change` 都回传对象数组；渲染标签、回传值都依赖这批对象；
- `el-select` 上绑定了 `:value-key="valueName"`，多选对象按 `valueName` 字段比较与回显；`valueName` 变化后比较键同步生效，不需要选项对象额外保留 `value` 字段；
- 已选缓存：`change` 时记录选中对象；再次搜索时，新结果里不存在的已选项会被补到列表头部，保证标签回显与回传不丢失；
- `modelValue` 变化时（`watch`，非 `immediate`）会把数组同步进已选缓存：父级清空数组后，下一次搜索不会把旧选项补回。

### 回显与初始值

- 组件不预加载选项，也不根据 `modelValue` 反查 label：编辑态直接赋值的值，在选项列表命中前只能显示原始值（对象值可能显示为空）；
- 初始 `modelValue` 为多选对象数组时，挂载时不会写入已选缓存（`watch` 未设 `immediate`），需要挂载后重新赋值或搜索命中选项后才能稳定回显；
- 单选的 `modelValue` 为 `null` / `undefined` 时按空串处理。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 多选时为什么 v-model 是对象数组，而不是 `['E001']`？ | 多选 `el-option` 的 value 传选项对象，`el-select` 通过 `value-key`（即 `valueName`）比较并回显标签；事件回传的也是对象数组 |
| 自定义 `valueName` 后多选勾选态会异常吗？ | 不会，`valueName` 已作为 `el-select` 的 `value-key` 参与对象比较；只有选项对象缺少该字段时才会匹配失败 |
| 选中后下拉没有保持选中，怎么回事？ | 组件是 `modelValue` 单向驱动的，没有内部选中态；需要父级通过 `v-model` 更新绑定值 |
| 清空选择时事件参数是什么？ | 单选 `update:modelValue` 收到 `''`、`change` 收到 `undefined`；多选两者都收到空数组 |
| 输入关键字为空会请求接口吗？ | 不会。`trim()` 后为空直接返回，已有选项保留 |
| 重新搜索后已选项会丢失吗？ | 多选不会：已选但不在新结果中的对象会被补回列表；单选只保留当前选项列表 |
| 接口响应应该是什么结构？ | `{ contents: [...] }` 或 `{ data: [...] }`；选项按 `valueName` / `labelName` 取值，`disabled` 字段控制禁用 |
| 没传 `api` 会怎样？ | 提示 `请传入 api 方法` 并保持空列表；`api` 同时是必填 prop，开发期会有 Vue 警告 |
| 编辑态直接赋值为什么不显示名称？ | 组件不预加载选项，只能显示原始值；需要先搜索命中选项，或在选项中提供对应数据 |
| 清空搜索关键字后下拉为什么变空了？ | 空关键字不发请求，同时作废在途请求并清空当前选项，避免慢响应回来回填已清空的下拉；已选值（标签）不受影响 |
| 接口失败后多选标签为什么还在？ | 已选对象存在内部缓存，会合并回展示列表；选项列表本身已被清空 |

## 相关组件

- [BaseForm 动态表单](./BaseForm.md)：把 BaseSearch 放进具名插槽即可作为表单字段；
- [BaseTableSearch 表格搜索](./BaseTableSearch.md)：搜索区插槽中常用 BaseSearch 做员工 / 工号查询；
- [BaseSelect 下拉选择](./BaseSelect.md)：选项可一次性下发的普通下拉；
- [BaseFuzzyMatchEmp 员工模糊查询](./BaseFuzzyMatchEmp.md)：走适配器的员工查询下拉，无需自行传 `api`；
- [BaseQueryEmployeeMultiple 员工多选](./BaseQueryEmployeeMultiple.md)：固定的员工多选场景。

<script setup lang="ts">
import { computed, ref } from 'vue'
import { mockSearchApi } from '../.vitepress/theme/mock'

const empCode = ref('')

/** 多选 + 自定义字段演示：接口行使用 staffCode / staffName */
const staffSearchPool = [
	{ staffCode: 'S001', staffName: '张三' },
	{ staffCode: 'S002', staffName: '李四' },
	{ staffCode: 'S003', staffName: '王五' }
]

function searchStaffApi(params: Record<string, unknown>): Promise<unknown> {
	const keyword = String(params.keyword || '').trim()
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve({
				contents: staffSearchPool.filter(
					(item) =>
						!keyword || item.staffName.includes(keyword) || item.staffCode.includes(keyword)
				)
			})
		}, 200)
	})
}

const multiStaffSelected = ref<Array<Record<string, unknown>>>([])
const multiStaffTip = computed(() =>
	multiStaffSelected.value.length ? JSON.stringify(multiStaffSelected.value) : '（未选择）'
)

/** 编辑回显与清空演示：接口行使用 value / label */
const empSearchPool = [
	{ value: 'E001', label: '张三（E001）' },
	{ value: 'E002', label: '李四（E002）' },
	{ value: 'E003', label: '王五（E003）' }
]

function searchEmpApi(params: Record<string, unknown>): Promise<unknown> {
	const keyword = String(params.keyword || '').trim()
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve({
				contents: empSearchPool.filter(
					(item) =>
						!keyword || item.label.includes(keyword) || item.value.includes(keyword)
				)
			})
		}, 200)
	})
}

const singleEmpCode = ref('')
const singleChangeTip = ref('（未触发）')

function handleSingleChange(emp?: { value?: string; label?: string }): void {
	singleChangeTip.value = emp ? JSON.stringify(emp) : 'undefined（清空或未命中）'
}

function assignEditValue(): void {
	// 编辑态直接赋值：组件不预加载选项，搜索命中前只显示原始值
	singleEmpCode.value = 'E001'
	singleChangeTip.value = '已赋值 E001（未搜索命中前只显示原始值）'
}

function clearSingleValue(): void {
	// 父级直接清空 v-model 不会触发 change
	singleEmpCode.value = ''
	singleChangeTip.value = '父级直接清空 v-model，未触发 change'
}

/** 嵌入搜索区插槽演示 */
const bsQuery = ref<Record<string, unknown>>({ staffCode: '', staffName: '' })
const bsSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' }, slot: true },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } }
]
const bsQueryTip = ref('（未查询）')

/** 选中员工后顺带回填姓名 */
function handleBsFillName(emp?: { label?: string }): void {
	bsQuery.value.staffName = emp?.label || ''
}

function handleBsSearch(data?: Record<string, unknown>): void {
	bsQueryTip.value = JSON.stringify(data || {})
}
</script>
