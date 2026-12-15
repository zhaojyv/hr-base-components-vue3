# BaseSelect 下拉选择

基于 `el-select` 的下拉组件：支持单选 / 多选、折叠标签、选择数量限制、自定义 label / value 字段、选项级禁用；选中后额外抛出 `select` 事件并携带选中项对象。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseSelect
					v-model="status"
					:options="statusOptions"
					placeholder="单选：请选择状态"
				/>
			</div>
			<div class="demo-col">
				<BaseSelect
					v-model="statusList"
					:options="statusOptions"
					multiple
					collapse-tags
					:multiple-limit="2"
					placeholder="多选：最多 2 项"
				/>
			</div>
		</div>
		<div class="demo-tip">单选：{{ status || '未选择' }}｜多选：{{ statusList.join('、') || '未选择' }}</div>
	</div>
</ClientOnly>

## 适用场景

- 字典 / 枚举下拉：选项由接口一次性下发，只需配置 `options` 与字段名；
- 表单字段与搜索项：需要 `select` 事件拿到完整选中项做联动（如选公司后加载部门）；
- 多选且需要限制数量、折叠标签：`multiple` + `multipleLimit` + `collapseTags`；
- 选项结构与 `{ label, value }` 不一致：用 `labelName` / `valueName` 适配，无需先转换数据。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const status = ref('')
const options = [
	{ label: '在职', value: 1 },
	{ label: '离职', value: 2, disabled: true }
]

/** 选中项对象；多选为对象数组，单选未命中时为 [] */
function handleSelect(value: unknown, selected: unknown): void {
	console.log('当前值', value, '选中项', selected)
}
</script>

<template>
	<BaseSelect v-model="status" :options="options" placeholder="请选择状态" @select="handleSelect" />
</template>
```

自定义字段名（选项为 `{ dictCode, dictName }` 结构时）：

```vue
<BaseSelect v-model="status" :options="dictList" label-name="dictName" value-name="dictCode" multiple clearable />
```

## 进阶用法

### 多选 + 折叠 + 数量限制

<ClientOnly>
	<div class="demo-block">
		<BaseSelect
			v-model="multiSelected"
			:options="multiOptions"
			multiple
			collapse-tags
			:multiple-limit="3"
			filterable
			placeholder="最多选择 3 个班次"
		/>
		<div style="margin-top: 8px">
			<el-button @click="multiSelected = ['MORNING', 'NOON']">选中早班 + 中班</el-button>
			<el-button @click="multiSelected = []">清空</el-button>
		</div>
		<div class="demo-tip">已选 {{ multiSelected.length }} 项：{{ multiTip }}（「休息」选项已禁用，达到 3 项后其余不可再选）</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const selected = ref<Array<string | number>>([])
const options = [
	{ label: '早班', value: 'MORNING' },
	{ label: '中班', value: 'NOON' },
	{ label: '晚班', value: 'NIGHT' },
	{ label: '休息', value: 'REST', disabled: true }
]
</script>

<template>
	<BaseSelect
		v-model="selected"
		:options="options"
		multiple
		collapse-tags
		:multiple-limit="3"
		filterable
		placeholder="最多选择 3 个班次"
	/>
	<div>已选 {{ selected.length }} 项</div>
</template>
```

### 选中联动加载下级选项

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseSelect
					v-model="linkCompany"
					:options="linkCompanyOptions"
					clearable
					placeholder="请选择公司"
					@select="loadDeptOptions"
				/>
			</div>
			<div class="demo-col">
				<BaseSelect
					v-model="linkDept"
					:options="linkDeptOptions"
					:disabled="linkDeptLoading"
					placeholder="请选择部门"
				/>
			</div>
		</div>
		<div class="demo-tip">
			公司：{{ linkCompany || '未选择' }}；部门：{{ linkDept || '未选择' }}；{{ linkDeptTip }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const company = ref('')
const dept = ref('')
const companyOptions = [
	{ label: '杭州分公司', value: 'HZ' },
	{ label: '上海分公司', value: 'SH' }
]
const deptOptions = ref<Array<Record<string, unknown>>>([])

/** 第二个参数才是选中项对象（单选清空 / 未命中时为 []），先取值再查下级 */
async function loadDept(_value: unknown, selected: unknown): Promise<void> {
	const companyCode = (selected as { value?: string })?.value || ''
	if (!companyCode) {
		deptOptions.value = []
		dept.value = ''
		return
	}
	deptOptions.value = await api.getDeptOptions(companyCode)
}
</script>

<template>
	<BaseSelect v-model="company" :options="companyOptions" clearable @select="loadDept" />
	<BaseSelect v-model="dept" :options="deptOptions" placeholder="请选择部门" />
</template>
```

### 异步选项与禁用状态

<ClientOnly>
	<div class="demo-block">
		<BaseSelect
			v-model="asyncValue"
			:options="asyncOptions"
			:disabled="asyncLoading"
			filterable
			placeholder="请选择状态"
		/>
		<div style="margin-top: 8px">
			<el-button :loading="asyncLoading" @click="reloadAsyncOptions">重新加载选项</el-button>
			<el-button @click="asyncValue = ''">清空</el-button>
		</div>
		<div class="demo-tip">{{ asyncTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const value = ref('')
const options = ref<Array<Record<string, unknown>>>([])
const loading = ref(false)

onMounted(async () => {
	loading.value = true
	try {
		options.value = await api.getStatusOptions()
	} finally {
		loading.value = false
	}
})
</script>

<template>
	<!-- size / style 等未声明属性透传给 el-select -->
	<BaseSelect v-model="value" :options="options" :disabled="loading" filterable placeholder="请选择状态" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `string \| boolean \| array \| number` | `''` | v-model 绑定值：单选为选项值，多选为值数组 |
| options | `Record<string, unknown>[]` | `[]` | 选项数据源，字段名由 `labelName` / `valueName` 决定 |
| labelName | `string` | `'label'` | 选项文本字段名 |
| valueName | `string` | `'value'` | 选项值字段名 |
| multiple | `boolean` | `false` | 是否多选 |
| collapseTags | `boolean` | `false` | 多选时是否将选中值按文字形式折叠展示 |
| multipleLimit | `number` | `0` | 多选时最多可选数量，`0` 不限制 |
| disabled | `boolean` | `false` | 是否禁用整个下拉 |
| clearable | `boolean` | `true` | 是否可清空 |
| filterable | `boolean` | `false` | 是否可搜索过滤（本地过滤，非远程） |
| placeholder | `string` | `'请选择'` | 占位提示 |

其余属性（`size`、`style`、`value-on-clear` 等）通过 `$attrs` 透传给 `el-select`。组件宽度固定 `100%`，`value-key` 固定为 `'value'`。选项对象上的 `disabled: true` 会禁用该选项。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(value: unknown)` | 选中 / 清空时回写：单选为 `valueName` 字段值，多选为值数组 |
| select | `(value, selected)` | 选中后触发，晚于 `update:modelValue`：`value` 为当前选中值；`selected` 多选为对象数组，单选为对象，未命中（如清空）为 `[]` |

## Slots

无。选项完全由 `options` 渲染，不支持注入自定义选项模板；需要自定义选项内容时请直接使用 `el-select`。

## 暴露方法

无。组件未通过 `defineExpose` 暴露方法或属性。

## 行为与状态

### 值同步与事件顺序

- 组件内部用 `currentData` 承接 `el-select` 的 v-model，`modelValue` 变化时同步到内部（按引用监听，非深监听）；
- `update:modelValue` 只在 `change` 时触发，不在每次输入过滤时触发；
- `select` 在 `change` 处理中触发，因此晚于 `update:modelValue`，可以安全地在 `select` 中基于新值做联动；
- 单选未命中（清空、选项被替换）时 `selected` 为 `[]`，不是 `undefined`——与 BaseForm 内置 Select 包装不同，判断时请用 `Array.isArray` 或长度。

### 选项映射

- 每项按 `labelName` / `valueName` 取值：label 转字符串、value 原样透传、`disabled` 转布尔；
- 选项 key 为 `BaseSelect${value}`；同值选项会 key 冲突，请保证 `valueName` 取值唯一；
- `labelName` 配错时 label 会显示字符串 `undefined`，value 仍按 `valueName` 取；
- `value-key` 固定为 `'value'`：选项值是对象时，Element Plus 按对象上的 `value` 字段比较选中态，需要对象值自带 `value` 字段；标记 `disabled: true` 的选项仍会显示，但不可选。

### 清空与多选

- 默认 `clearable: true`；清空单选时回传 `undefined`（Element Plus 默认 `value-on-clear`），可通过透传 `:value-on-clear="''"` 改成空串；清空多选时回传空数组；
- 多选 `multipleLimit > 0` 时达到上限后其余选项不可再选；`collapseTags` 只影响标签展示，不影响值；
- 父级就地修改数组（`push` / `splice`）不会同步到内部展示，请整体替换 `modelValue` 引用；
- 选项异步更新后，已选值保留；能显示 label 的前提是当前 `options` 中存在同值选项。

### 其他

- `filterable` 是 `el-select` 的本地过滤，不发起请求；远程搜索请用 [BaseSearch](./BaseSearch.md)；
- `disabled` 禁用整个下拉；单项禁用请配置选项的 `disabled` 字段；
- 选项由模板直接遍历 `options` 渲染：父级整体替换数组，或修改响应式数组，都会更新选项；已选值不受影响。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 选项字段不是 `label` / `value` 怎么办？ | 用 `label-name` / `value-name` 指定，例如 `label-name="dictName" value-name="dictCode"` |
| 清空后 v-model 是什么值？ | 单选默认 `undefined`（可由 `value-on-clear` 改为空串），多选为空数组 |
| `select` 的第二个参数为什么是 `[]` 而不是 `undefined`？ | 组件实现固定用 `[]` 表示「单选中未命中选中项」，清空时即为此情况；判空请用长度 |
| 多选时 v-model 是对象数组吗？ | 不是。多选回传的是值数组（`valueName` 的集合），对象由 `select` 事件第二个参数提供 |
| 为什么父级 `push` 了值但下拉没变化？ | `modelValue` 按引用监听，就地修改不会触发同步；请整体替换数组 |
| 为什么对象作为选项值时选中态异常？ | `value-key` 固定为 `value`，对象需自带 `value` 字段供比较；普通标量值不受影响 |
| `clearable` 默认开启，怎么关闭？ | 传 `:clearable="false"`；同时 `clearable` 也是组件 prop，可直接关闭 |
| `filterable` 会请求接口吗？ | 不会，它只是本地过滤；远程搜索请用 BaseSearch |
| 选项何时不可选？ | 选项对象带 `disabled: true` 时禁用该项；整个下拉用 `disabled` |
| 选项异步返回后已选值会丢吗？ | 不会，值仍保留；但只有当前选项列表存在同值项时才能正确显示 label |
| `label` 显示 `undefined` 是怎么回事？ | `labelName` 与选项字段不匹配，或该字段为空；请检查字段名 |

## 相关组件

- [BaseForm 动态表单](./BaseForm.md)：schema 中 `component: 'ElSelect'` 使用内置 Select 包装（`select` 事件语义略有差异）；
- [BaseTableSearch 表格搜索](./BaseTableSearch.md)：下拉搜索项的常用组合；
- [BaseSearch 远程搜索下拉](./BaseSearch.md)：选项需要按关键字远程加载时使用；
- [BaseUnitSearch 单位选择](./BaseUnitSearch.md)：适配器取数的单位下拉。

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const status = ref<string | number>('')
const statusList = ref<Array<string | number>>([])
const statusOptions = [
	{ label: '在职', value: 1 },
	{ label: '离职', value: 2 },
	{ label: '休假', value: 3 },
	{ label: '试用', value: 4 }
]

/** 多选 + 折叠 + 数量限制演示 */
const multiSelected = ref<Array<string | number>>([])
const multiOptions = [
	{ label: '早班', value: 'MORNING' },
	{ label: '中班', value: 'NOON' },
	{ label: '晚班', value: 'NIGHT' },
	{ label: '休息', value: 'REST', disabled: true }
]
const multiTip = computed(() => multiSelected.value.join('、') || '未选择')

/** 选中联动加载下级选项演示：页面内局部 mock，模拟 300ms 异步请求 */
const linkCompany = ref('')
const linkDept = ref('')
const linkDeptLoading = ref(false)
const linkCompanyOptions = [
	{ label: '杭州分公司', value: 'HZ' },
	{ label: '上海分公司', value: 'SH' }
]
const linkDeptMap: Record<string, Array<{ label: string; value: string }>> = {
	HZ: [
		{ label: '人事部', value: 'HZ-HR' },
		{ label: '财务部', value: 'HZ-FN' }
	],
	SH: [
		{ label: '运营部', value: 'SH-OP' },
		{ label: '技术部', value: 'SH-TECH' }
	]
}
const linkDeptOptions = ref<Array<Record<string, unknown>>>([])
const linkDeptTip = ref('选择公司后按选中值异步加载部门（局部 mock）')
let linkDeptSeq = 0

function loadDeptOptions(_value: unknown, selected: unknown): void {
	const seq = ++linkDeptSeq
	const companyCode = (selected as { value?: string })?.value || ''
	linkDept.value = ''
	if (!companyCode) {
		linkDeptOptions.value = []
		linkDeptLoading.value = false
		linkDeptTip.value = '已清空公司，部门选项同步清空'
		return
	}
	linkDeptLoading.value = true
	linkDeptTip.value = `正在加载 ${companyCode} 的部门…`
	setTimeout(() => {
		if (seq !== linkDeptSeq) return
		linkDeptOptions.value = linkDeptMap[companyCode] || []
		linkDeptLoading.value = false
		linkDeptTip.value = `已加载 ${linkDeptOptions.value.length} 个部门选项`
	}, 300)
}

/** 异步选项与禁用状态演示 */
const asyncValue = ref('')
const asyncOptions = ref<Array<Record<string, unknown>>>([])
const asyncLoading = ref(false)
const asyncTip = ref('正在加载状态选项…')
let asyncLoadSeq = 0

function reloadAsyncOptions(): void {
	const seq = ++asyncLoadSeq
	asyncLoading.value = true
	asyncTip.value = '加载中：整个下拉被禁用，加载完成后恢复可交互'
	setTimeout(() => {
		if (seq !== asyncLoadSeq) return
		asyncOptions.value = [
			{ label: '在职', value: 1 },
			{ label: '休假', value: 3 },
			{ label: '离职', value: 2, disabled: true }
		]
		asyncLoading.value = false
		asyncTip.value = '已加载 3 个选项：「离职」选项自身 disabled，置灰不可选'
	}, 600)
}

onMounted(reloadAsyncOptions)
</script>
