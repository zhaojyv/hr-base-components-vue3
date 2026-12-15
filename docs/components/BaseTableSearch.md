# BaseTableSearch 表格搜索

schema 驱动的搜索区：内部组合 [BaseForm](./BaseForm.md)（栅格表单）+ 查询 / 重置按钮，可选「展开 / 收起」折叠、折叠区脏值徽标与额外按钮插槽。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch v-model="searchData" :schema="searchSchema" show-limit :limit="3" @search="handleSearch">
			<el-button>导出</el-button>
		</BaseTableSearch>
		<div class="demo-tip">查询参数：{{ searchTip }}</div>
	</div>
</ClientOnly>

## 适用场景

- 表格页顶部的查询区：搜索项由 schema 配置，查询 / 重置按钮、折叠与徽标都由组件统一处理；
- 搜索项较多、希望默认收起前几项的场景：`showLimit` + `limit`，折叠区有值时自动提示徽标；
- 需要统一「查询前校验」的查询区：配置 `rules` 后点击查询先校验，未通过不触发查询；
- 查询区需要额外的导出 / 批量操作按钮：使用默认插槽，与查询 / 重置按钮排在同一区域。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const searchData = ref<Record<string, unknown>>({})
const tableData = ref<Array<Record<string, unknown>>>([])

const schema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{
		component: 'ElSelect',
		formItemProp: { prop: 'status', label: '状态' },
		componentProp: {
			options: [
				{ label: '在职', value: 1 },
				{ label: '离职', value: 2 }
			]
		}
	},
	{
		component: 'DatePicker',
		formItemProp: { prop: 'date', label: '日期' },
		componentProp: { type: 'date', valueFormat: 'YYYY-MM-DD' }
	}
]

/** 业务查询接口（示例占位） */
async function fetchList(params: Record<string, unknown>): Promise<Array<Record<string, unknown>>> {
	console.log('查询参数', params)
	return []
}

async function handleSearch(data?: Record<string, unknown>): Promise<void> {
	tableData.value = await fetchList(data || {})
}
</script>

<template>
	<BaseTableSearch v-model="searchData" :schema="schema" @search="handleSearch" />
</template>
```

## 进阶用法

### 折叠 + 查询前校验

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch
			ref="validateSearchRef"
			v-model="validateSearchData"
			:schema="validateSearchSchema"
			:rules="validateSearchRules"
			show-limit
			:limit="2"
			@search="handleValidateSearch"
			@reset="handleValidateReset"
		>
			<template #default>
				<el-button @click="resetSearchToDefault">重置为默认条件</el-button>
			</template>
		</BaseTableSearch>
		<div class="demo-tip">{{ validateSearchTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { FormRules } from 'element-plus'

const searchRef = ref()
const searchData = ref<Record<string, unknown>>({ staffCode: 'E001' })

const rules: FormRules = {
	staffCode: [{ required: true, message: '请输入工号', trigger: 'blur' }]
}

const schema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{ component: 'Input', formItemProp: { prop: 'deptName', label: '部门' } },
	{ component: 'Input', formItemProp: { prop: 'remark', label: '备注' } }
]

async function handleSearch(data?: Record<string, unknown>): Promise<void> {
	// rules 未通过时不会进入这里；收起状态会先自动展开再校验
	console.log('查询', data)
}

/** 通过 ref 重置并附加默认查询参数（obj 只合并到抛出数据，不写入表单） */
function resetToDefault(): void {
	searchRef.value.handleReset({ status: 1 })
}
</script>

<template>
	<BaseTableSearch
		ref="searchRef"
		v-model="searchData"
		:schema="schema"
		:rules="rules"
		show-limit
		:limit="2"
		@search="handleSearch"
	>
		<template #default>
			<el-button @click="resetToDefault">重置为默认条件</el-button>
		</template>
	</BaseTableSearch>
</template>
```

### 自定义查询项与额外按钮

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch
			v-model="slotSearchData"
			:schema="slotSearchSchema"
			@search="handleSlotSearch"
			@reset="handleSlotReset"
		>
			<template #staffCode="{ modelValue }">
				<BaseSearch
					v-model="slotSearchData.staffCode"
					:api="mockSearchApi"
					search-key="keyword"
					placeholder="输入工号或姓名"
				/>
				<span class="demo-tip">当前值：{{ modelValue || '（空）' }}</span>
			</template>
			<template #default>
				<el-button
					type="primary"
					plain
					@click="handleSlotExport"
				>
					导出
				</el-button>
			</template>
		</BaseTableSearch>
		<div class="demo-tip">{{ slotSearchTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const searchData = ref<Record<string, unknown>>({})
const schema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } }
]

/** 员工远程搜索接口（示例占位） */
async function searchEmp(): Promise<unknown> {
	return { contents: [{ value: 'E001', label: '张三（E001）' }] }
}

function handleExport(): void {
	console.log('导出', searchData.value)
}
</script>

<template>
	<BaseTableSearch v-model="searchData" :schema="schema">
		<!-- 插槽名 = formItemProp.prop；作用域由 BaseForm 原样提供 -->
		<template #staffCode="{ modelValue }">
			<BaseSearch
				v-model="searchData.staffCode"
				:api="searchEmp"
				search-key="keyword"
				placeholder="输入工号或姓名"
			/>
			<span class="demo-tip">当前值：{{ modelValue || '（空）' }}</span>
		</template>
		<!-- 默认插槽：追加在查询 / 重置按钮之后 -->
		<template #default>
			<el-button type="primary" plain @click="handleExport">导出</el-button>
		</template>
	</BaseTableSearch>
</template>
```

### 非行内栅格布局

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch
			v-model="gridSearchData"
			:schema="gridSearchSchema"
			:inline="gridInline"
			label-width="90px"
			size="default"
			@search="handleGridSearch"
			@reset="handleGridReset"
		/>
		<div style="margin-top: 8px">
			<el-switch
				v-model="gridInline"
				active-text="行内布局"
				inactive-text="非行内栅格布局"
			/>
		</div>
		<div class="demo-tip">当前为{{ gridInline ? '行内' : '非行内栅格' }}布局；{{ gridSearchTip }}</div>
	</div>
</ClientOnly>

```vue
<template>
	<!-- inline 传 false：BaseForm 走栅格布局，栅格固定为 { xs: 24, sm: 12, md: 8, lg: 6 } -->
	<BaseTableSearch v-model="searchData" :schema="schema" :inline="false" label-width="90px" size="default" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| schema | `SearchSchemaItem[]` | `[]` | 搜索项配置，结构同 BaseForm schema（`component` / `formItemProp` / `componentProp` / `col` / `hidden` / `slot` / `listeners`） |
| modelValue | `Record<string, unknown>` | `undefined` | v-model：表单数据，输入时实时回写（深拷贝快照） |
| labelWidth | `string` | `'120px'` | 非行内模式的标签宽度 |
| isCol | `boolean \| string` | `true` | 透传给 BaseForm；BaseForm 中声明但未参与渲染 |
| inline | `boolean \| string` | `true` | 是否行内表单；字符串 `'false'` 与空串按 `false` 处理，其余非空字符串按 `true` |
| disabled | `boolean` | `false` | 禁用整个搜索表单；查询 / 重置 / 展开按钮位于 `el-form` 内，也会随表单一起禁用 |
| limit | `number` | `3` | `showLimit` 开启时收起状态展示的项数 |
| showLimit | `boolean` | `false` | 是否启用「展开 / 收起」折叠 |
| showHiddenDirtyBadge | `boolean` | `true` | 是否显示折叠区徽标（统计折叠区有值字段数），仅收起时渲染 |
| confirm | `boolean` | `true` | 是否显示查询按钮 |
| reset | `boolean` | `true` | 是否显示重置按钮 |
| confirmText | `string` | `'查询'` | 查询按钮文案 |
| resetText | `string` | `'重置'` | 重置按钮文案 |
| rules | `FormRules` | `{}` | 校验规则；非空时点击查询先校验，未通过不触发 `search` |
| inlineWidth | `number \| string` | `240` | 行内模式下控件宽度：数字按 px 处理，字符串（如 `'50%'`）原样使用 |

其余未声明属性（`size`、`label-position` 等）透传给内部 BaseForm，最终落到 `el-form`；`class` / `style` 留在根容器 `.BaseTableSearch` 上。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| search | `(data: Record<string, unknown> \| undefined)` | 点击查询（或调用 `handleSearch`）后触发，携带表单当前数据的深拷贝 |
| reset | `(data: Record<string, unknown>)` | 点击重置后触发，携带重置后的数据（可与 `handleReset(obj)` 的 `obj` 合并） |
| update:modelValue | `(data: Record<string, unknown>)` | BaseForm 数据变化时实时同步整份表单数据（深拷贝） |

## Slots

| 插槽名 | 作用域 | 说明 |
| --- | --- | --- |
| `[formItemProp.prop]` | `{ modelValue, ...componentProp }` | 与搜索项 `prop` 同名的具名插槽，替换该项默认控件；作用域由 BaseForm 原样转发 |
| default | — | 追加在展开 / 查询 / 重置按钮之后的按钮区（如导出、批量操作） |

所有非 `default` 插槽都会转发给 BaseForm，因此插槽名必须与某个搜索项的 `formItemProp.prop` 一致才会生效。默认插槽渲染在 BaseForm 的「额外表单项」中，与按钮同处一个栅格单元。

## 暴露方法

| 方法              | 参数     | 说明                                                           |
| ----------------- | -------- | -------------------------------------------------------------- |
| handleSearch      | —        | 触发查询（与点击查询按钮等效，包含 rules 校验与自动展开）      |
| handleReset       | `(obj?)` | 重置表单后触发 `reset`；`obj` 合并进抛出的数据，不写入表单字段 |
| handleLimit       | —        | 切换展开 / 收起                                                |
| refreshSchemaList | —        | 按当前 `showLimit` / `limit` 重新计算展示项                    |

## 行为与状态

### 布局与行内

- 默认 `inline: true`：BaseForm 不渲染栅格，标签宽度传空，控件按行内宽度排列；
- `inline: false` 时使用固定栅格 `{ xs: 24, sm: 12, md: 8, lg: 6 }`，标签宽度取 `labelWidth`；
- `inline` 支持字符串：`'false'` 与空串按 `false` 处理，其余非空字符串按 `true` 处理，便于配置表直接传值；
- `label-width` 与布局判断共用归一化后的 `inlineValue`：字符串 `'false'` 按非行内渲染时同样应用 `labelWidth`；
- 查询 / 重置 / 展开按钮与默认插槽都渲染在 BaseForm 的额外表单项里；`disabled` 会经 `el-form` 上下文同时禁用表单控件与 `el-button`（按钮也处于 `el-form` 内）。

### 折叠与徽标

- 折叠按钮仅在 `showLimit && schema.length > limit` 时出现；收起时只把前 `limit` 项交给 BaseForm，展开时传完整 schema；
- `showLimit` / `limit` / `schema` 变化都会重新计算展示项；schema 深变化（包括改某行的 `componentProp.options`）会让列表回到收起态；
- `limit <= 0` 时不做裁剪（一次性展示全部），但按钮显隐仍按 `schema.length > limit` 判断，可能出现「收起」按钮，建议 `limit` 传正整数；
- 折叠区脏值徽标：统计 `schema.slice(limit)` 中「有值且与 `formItemProp.value` 不同」的项数，显示在「展开」文字右上角；仅收起时显示，可通过 `showHiddenDirtyBadge`（默认 `true`）关闭；
- 「有值」判定：`''`、`null`、`undefined`、空数组视为空，`0` / `false` / 非空数组视为有值；默认值也是空值时，只要有值就算改动；
- 数组值按长度与逐元素 `===` 比较（顺序敏感），对象值按引用比较；
- 收起状态下、从未展开过的折叠项不会被 BaseForm 渲染，其 schema 默认值也不会初始化进表单数据；展开后才补齐。

### 查询与校验

- 配置了非空 `rules` 时：点击查询 → 若处于收起状态先展开全部搜索项 → `nextTick` 等待渲染 → 调用 BaseForm 校验；
- 优先使用 `validateSafe()`；旧版 BaseForm 没有该方法时退回 `validate()` 并 `try/catch`，保持兼容；
- 校验未通过直接返回，不触发 `search`，且**保持展开状态**（折叠项已渲染，便于用户看到错误）；
- 未配置 `rules`（空对象）时不校验，直接抛出 `form.getFormData()`；
- `search` 载荷是深拷贝；只有 BaseForm 尚未挂载时才会是 `undefined`；
- 收起状态下查询（无 rules）时，仍在表单内的历史值会一起抛出，但从未展开过的折叠项默认值不会出现在载荷里。

### 重置与数据同步

- 重置先调用 BaseForm 的 `reset()`（回到表单项挂载时记录的初值，即 schema 默认值 / 首次绑定值），再抛出 `reset`；
- `handleReset(obj)` 的 `obj` 只合并进事件载荷，不会写入表单字段（例如传 `{ status: 1 }` 只影响查询参数）；
- 点击重置按钮等价于 `handleReset()`，不带额外参数；
- v-model 同步为「只增改不删除」：外部对象的新键会合并进来、同名键覆盖，外部删除键不会清空表单；
- BaseForm 每次变化都会回写深拷贝快照，因此 `searchData` 始终与表单一致（包括隐藏项的历史值）。

### 其他

- schema 项的 `hidden` 建议用布尔值：BaseForm 直接读取真值判断，传函数会被当作 `true` 而永久隐藏；
- `isCol` 为存量契约，当前不影响渲染；
- 根容器固定使用主题背景色、`padding: 16px 16px 0`、`margin-bottom: 10px`，适合直接放在表格上方。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 收起状态下点查询，折叠项会参与校验吗？ | 配置了 `rules` 时会先自动展开全部项、等渲染完成再校验；校验失败保持展开，失败项错误可见 |
| 校验失败后为什么列表没有收回？ | 有意保持展开，避免用户看不到折叠区的错误；需要收起可手动点「收起」 |
| `inline` 传字符串 `'false'` 是什么效果？ | 按非行内（栅格）渲染，`label-width` 正常应用 `labelWidth` 配置 |
| 为什么没有「展开」按钮？ | 需要同时满足 `showLimit` 为真且 `schema.length > limit`；`limit <= 0` 时虽不裁剪但按钮可能出现「收起」 |
| 折叠区明明有值，徽标为什么不显示？ | `showHiddenDirtyBadge` 为 `false`，或非收起状态；值需「有值且与 schema 默认值不同」，且字段必须位于 `schema.slice(limit)` 中 |
| 重置后为什么不是空表单？ | `reset()` 回到表单项挂载时的初值（schema 默认值 / 首次绑定值），不是清空成 `undefined` |
| `handleReset({ status: 1 })` 为什么表单里没变成 1？ | `obj` 只合并进 `reset` 事件的载荷，不写入表单；需要改值请用 `searchData.value.status = 1` |
| 为什么 `search` 的 `data` 是 `undefined`？ | 只有 BaseForm 实例尚未挂载时才会出现（如极早期调用），正常点击查询都会携带深拷贝数据 |
| 为什么改了一下 schema，展开的列表自动收起了？ | schema 深度变化会触发重新计算并回到收起态，这是现有行为 |
| 额外按钮怎么加？ | 使用默认插槽，按钮会排在展开 / 查询 / 重置之后；查询按钮可用 `:confirm="false"` 隐藏 |
| 为什么查询参数里包含折叠项的值？ | 表单数据是整份回写，历史上录入过的折叠项值仍在 `formData` 中，会一起提交 |
| `disabled` 后为什么查询 / 重置按钮也点不了？ | 按钮渲染在 `el-form` 内，Element Plus 表单禁用上下文同样作用于 `el-button` |
| `isCol` 有用吗？ | 仅透传兼容，BaseForm 中未参与渲染 |

## 相关组件

- [BaseForm 动态表单](./BaseForm.md)：BaseTableSearch 的渲染内核，schema、校验与动态表单项都在这里；
- [BaseTable 自定义表格](./BaseTable.md)：常与 BaseTableSearch 上下组合，查询结果直接喂给表格；
- [BaseSelect 下拉选择](./BaseSelect.md)：搜索项常用下拉控件，支持自定义字段；
- [BaseInputNumber 数字输入](./BaseInputNumber.md)：数值区间类搜索项；
- [BaseUnitSearch 单位选择](./BaseUnitSearch.md)：单位筛选项，适配器取数。

<script setup lang="ts">
import { ref } from 'vue'
import type { FormRules } from 'element-plus'
import { mockSearchApi } from '../.vitepress/theme/mock'

const searchData = ref<Record<string, unknown>>({ staffCode: 'E001', status: 1 })
const searchTip = ref('尚未查询')

const searchSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{
		component: 'ElSelect',
		formItemProp: { prop: 'status', label: '状态' },
		componentProp: {
			options: [
				{ label: '在职', value: 1 },
				{ label: '离职', value: 2 }
			]
		}
	},
	{
		component: 'DatePicker',
		formItemProp: { prop: 'date', label: '日期' },
		componentProp: { type: 'date', valueFormat: 'YYYY-MM-DD' }
	}
]

function handleSearch(data: Record<string, unknown> | undefined): void {
	searchTip.value = JSON.stringify(data ?? {})
}

/** 折叠 + 查询前校验演示 */
const validateSearchRef = ref()
const validateSearchData = ref<Record<string, unknown>>({ staffCode: 'E001' })
const validateSearchRules: FormRules = {
	staffCode: [{ required: true, message: '请输入工号', trigger: 'blur' }]
}
const validateSearchSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{ component: 'Input', formItemProp: { prop: 'deptName', label: '部门' } },
	{ component: 'Input', formItemProp: { prop: 'remark', label: '备注' } }
]
const validateSearchTip = ref('尚未查询；清空工号后点击「查询」可看到校验拦截与自动展开')

function handleValidateSearch(data?: Record<string, unknown>): void {
	validateSearchTip.value = `search 载荷：${JSON.stringify(data || {})}`
}

function handleValidateReset(data: Record<string, unknown>): void {
	validateSearchTip.value = `reset 载荷：${JSON.stringify(data)}`
}

/** 通过 ref 重置并附加默认查询参数（obj 只合并到抛出数据，不写入表单） */
function resetSearchToDefault(): void {
	validateSearchRef.value?.handleReset({ status: 1 })
}

/** 自定义查询项与额外按钮演示 */
const slotSearchData = ref<Record<string, unknown>>({ staffCode: '' })
const slotSearchSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' }, slot: true },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } }
]
const slotSearchTip = ref('输入关键字远程搜索员工并选择；点击「导出」查看当前条件')

function handleSlotSearch(data?: Record<string, unknown>): void {
	slotSearchTip.value = `search 载荷：${JSON.stringify(data || {})}`
}

function handleSlotReset(data: Record<string, unknown>): void {
	slotSearchTip.value = `reset 载荷：${JSON.stringify(data)}`
}

function handleSlotExport(): void {
	slotSearchTip.value = `导出条件：${JSON.stringify(slotSearchData.value)}`
}

/** 非行内栅格布局演示 */
const gridInline = ref(false)
const gridSearchData = ref<Record<string, unknown>>({})
const gridSearchSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{ component: 'Input', formItemProp: { prop: 'deptName', label: '部门' } },
	{ component: 'Input', formItemProp: { prop: 'remark', label: '备注' } }
]
const gridSearchTip = ref('点击查询 / 重置查看载荷；切换开关对比两种布局')

function handleGridSearch(data?: Record<string, unknown>): void {
	gridSearchTip.value = `search 载荷：${JSON.stringify(data || {})}`
}

function handleGridReset(data: Record<string, unknown>): void {
	gridSearchTip.value = `reset 载荷：${JSON.stringify(data)}`
}
</script>
