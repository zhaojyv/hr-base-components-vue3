# BaseForm 动态表单

schema 驱动的动态表单：三层配置（根级 / `formItemProp` / `componentProp`）+ 组件白名单 + 栅格布局，支持行内模式、只读 / 禁用、具名插槽替换控件、动态增删表单项与校验方法。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseForm v-model="formData" :schema="formSchema" :col="{ xs: 24, md: 8 }" label-width="80px" />
		<div class="demo-tip">表单数据：{{ formText }}</div>
	</div>
</ClientOnly>

## 适用场景

- 查询区、编辑表单等「字段多、结构由配置决定」的场景：一份 schema 数组生成整张表单，不必为每个字段写模板；
- 新增 / 编辑 / 详情复用同一份 schema：通过 `readonly`、`disabled`、`hidden` 以及 `editSchema` 切换状态；
- 字段需要按业务动态增删（如「添加一条资质」）：使用 `addSchema` / `removeSchema`，不必手写 `v-if`；
- 作为 [BaseTableSearch](./BaseTableSearch.md) 的渲染内核：搜索区只维护 schema 与查询 / 重置按钮，表单细节交给 BaseForm。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { FormRules } from 'element-plus'
import type { BaseFormSchema } from 'hr-base-components-vue3'

const formRef = ref()
const formData = ref<Record<string, unknown>>({ name: '', status: 1 })

const rules: FormRules = {
	name: [{ required: true, message: '请输入姓名', trigger: 'blur' }]
}

const schema: BaseFormSchema[] = [
	{
		component: 'Input',
		formItemProp: { prop: 'name', label: '姓名', value: '' },
		componentProp: { placeholder: '请输入姓名', maxlength: 20 }
	},
	{
		component: 'ElSelect',
		formItemProp: { prop: 'status', label: '状态' },
		componentProp: {
			options: [
				{ label: '在职', value: 1 },
				{ label: '离职', value: 2 }
			]
		}
	}
]

async function handleSubmit(): Promise<void> {
	try {
		// 通过：resolve 表单数据深拷贝；不通过：reject（错误已由 el-form-item 展示）
		const data = await formRef.value.validate()
		console.log('提交数据', data)
	} catch {
		// 校验未通过，保持表单原状
	}
}
</script>

<template>
	<BaseForm ref="formRef" v-model="formData" :schema="schema" :rules="rules" :col="{ xs: 24, md: 12 }" />
	<el-button type="primary" @click="handleSubmit">提交</el-button>
</template>
```

用同名插槽替换控件（插槽名 = `formItemProp.prop`）：

```vue
<BaseForm ref="formRef" v-model="formData" :schema="schema">
	<template #dept="{ modelValue }">
		<!-- 插槽内容自行回写值：改绑定对象或调用 setValues 均可 -->
		<BaseOrgTree @tree-submit="(p) => (formData.dept = p.codes)" />
	</template>
</BaseForm>
```

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 动态增删表单项

<ClientOnly>
	<div class="demo-block">
		<BaseForm
			ref="dynamicFormRef"
			v-model="dynamicFormData"
			:schema="dynamicSchema"
		/>
		<div style="margin-top: 8px">
			<el-button @click="addDept">添加部门</el-button>
			<el-button @click="removeDept">移除部门</el-button>
			<el-button @click="hideName">隐藏姓名</el-button>
		</div>
		<div class="demo-tip">表单数据：{{ dynamicFormText }}；{{ dynamicTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseFormSchema } from 'hr-base-components-vue3'

const formRef = ref()
const formData = ref<Record<string, unknown>>({ name: '' })
const schema: BaseFormSchema[] = [{ component: 'Input', formItemProp: { prop: 'name', label: '姓名' } }]

/** 插到 name 之后；position 也可传数字下标，缺省追加到末尾 */
function addDept(): void {
	formRef.value.addSchema([{ component: 'Input', formItemProp: { prop: 'dept', label: '部门', value: '' } }], 'name')
}

function removeDept(): void {
	// 只移除表单项；formData 中的 dept 不会被删除，需要时自行赋值覆盖
	formRef.value.removeSchema('dept')
}

/** 动态改配置：隐藏某项并清空其校验结果 */
function hideName(): void {
	formRef.value.editSchema({ hidden: true }, 'name')
	formRef.value.clearValidate('name')
}
</script>

<template>
	<BaseForm ref="formRef" v-model="formData" :schema="schema" />
	<el-button @click="addDept">添加部门</el-button>
	<el-button @click="removeDept">移除部门</el-button>
	<el-button @click="hideName">隐藏姓名</el-button>
</template>
```

### 编辑回填与安全校验

<ClientOnly>
	<div class="demo-block">
		<BaseForm
			ref="editFormRef"
			v-model="editFormData"
			:schema="editSchema"
		/>
		<div style="margin-top: 8px">
			<el-button
				type="primary"
				@click="submitEdit"
			>
				提交
			</el-button>
			<el-button @click="resetAge">重置年龄</el-button>
			<el-button @click="fillEdit">模拟回填</el-button>
		</div>
		<div class="demo-tip">表单数据：{{ editFormText }}；{{ editTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseFormSchema } from 'hr-base-components-vue3'

const formRef = ref()
const formData = ref<Record<string, unknown>>({})

const schema: BaseFormSchema[] = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{
		component: 'Number',
		formItemProp: { prop: 'age', label: '年龄', value: 18 },
		componentProp: { min: 0, max: 120 }
	},
	{ component: 'Switch', formItemProp: { prop: 'enabled', label: '启用', value: true } }
]

/** 编辑回填：外部数据按「只增改不删除」合并，0 / false / 空串会原样保留 */
function fill(row: Record<string, unknown>): void {
	formData.value = row
}

/** 查询前校验：不通过返回 false 且不 reject，避免未处理的 Promise 拒绝 */
async function submit(): Promise<void> {
	const valid = await formRef.value.validateSafe()
	if (!valid) return
	console.log('提交', formRef.value.getFormData())
}

/** 只重置年龄，其他字段保持不变 */
function resetAge(): void {
	formRef.value.resetFields('age')
}
</script>

<template>
	<BaseForm ref="formRef" v-model="formData" :schema="schema" />
	<el-button type="primary" @click="submit">提交</el-button>
	<el-button @click="resetAge">重置年龄</el-button>
	<el-button @click="fill({ staffCode: 'E001', age: 30, enabled: false })">模拟回填</el-button>
</template>
```

### 控件事件联动下级选项

<ClientOnly>
	<div class="demo-block">
		<BaseForm
			ref="linkageFormRef"
			v-model="linkageFormData"
			:schema="linkageSchema"
			:readonly="linkageReadonly"
		/>
		<div style="margin-top: 8px">
			<el-button @click="linkageReadonly = !linkageReadonly">切换只读</el-button>
		</div>
		<div class="demo-tip">表单数据：{{ linkageFormText }}；当前{{ linkageReadonly ? '只读' : '可编辑' }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseFormSchema } from 'hr-base-components-vue3'

const formRef = ref()
const formData = ref<Record<string, unknown>>({})

const deptDict: Record<string, Array<{ label: string; value: string }>> = {
	HZ: [{ label: '人事部', value: 'HZ-HR' }],
	SH: [{ label: '财务部', value: 'SH-FN' }]
}

const schema: BaseFormSchema[] = [
	{
		component: 'ElSelect',
		formItemProp: { prop: 'company', label: '公司' },
		componentProp: {
			options: [
				{ label: '杭州', value: 'HZ' },
				{ label: '上海', value: 'SH' }
			]
		},
		// listeners 原样绑定到控件；Select 包装在选中后额外抛 select(value, selected)
		listeners: {
			select: (_value: unknown, selected: unknown) => {
				const companyCode = (selected as { value?: string })?.value || ''
				formRef.value.editSchema({ componentProp: { options: deptDict[companyCode] || [] } }, 'dept')
			}
		}
	},
	{ component: 'ElSelect', formItemProp: { prop: 'dept', label: '部门' }, componentProp: { options: [] } }
]

/** 只读详情：input 类控件绑定 readonly，其余控件加 readonly-block 屏蔽指针交互 */
const readonly = ref(true)
</script>

<template>
	<BaseForm ref="formRef" v-model="formData" :schema="schema" :readonly="readonly" />
	<el-button @click="readonly = !readonly">切换只读</el-button>
</template>
```

### 行内模式与项级宽度

<ClientOnly>
	<div class="demo-block">
		<BaseForm
			v-model="inlineWidthFormData"
			:schema="inlineWidthSchema"
			inline
			:inline-width="160"
		/>
		<div class="demo-tip">{{ inlineWidthTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseFormSchema } from 'hr-base-components-vue3'

const formData = ref<Record<string, unknown>>({ status: 1 })

const schema: BaseFormSchema[] = [
	{
		component: 'Input',
		formItemProp: { prop: 'keyword', label: '关键字' },
		componentProp: { placeholder: '沿用表单级 160px' }
	},
	{
		component: 'ElSelect',
		formItemProp: { prop: 'status', label: '状态' },
		inlineWidth: 110,
		componentProp: {
			options: [
				{ label: '在职', value: 1 },
				{ label: '离职', value: 2 }
			]
		}
	},
	{
		component: 'DatePicker',
		formItemProp: { prop: 'dateRange', label: '日期区间' },
		inlineWidth: 280,
		componentProp: {
			type: 'daterange',
			valueFormat: 'YYYY-MM-DD',
			startPlaceholder: '开始日期',
			endPlaceholder: '结束日期'
		}
	}
]
</script>

<template>
	<BaseForm v-model="formData" :schema="schema" inline :inline-width="160" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| schema | `BaseFormSchema[]` | `[]` | 表单项配置；深度监听并按**内容指纹**比对——内容等价的重渲染不重建内部列表，内容真正变化才重建 |
| modelValue | `Record<string, unknown>` | `undefined` | v-model 绑定值（外部表单数据） |
| form | `Record<string, unknown>` | `undefined` | v-model:form 绑定值；与 `modelValue` 等价，二者同时存在时以 `modelValue` 为准 |
| rules | `FormRules` | `{}` | `el-form` 校验规则，键为 `formItemProp.prop` |
| disabled | `boolean` | `false` | 整表禁用：绑定到 `el-form`，控件经 Element Plus 表单上下文禁用 |
| readonly | `boolean` | `false` | 只读态：input 类控件绑定 `readonly`，其余控件追加 `readonly-block` 类，见「只读、禁用与行内」 |
| inline | `boolean` | `false` | 行内表单：不渲染 `el-row` / `el-col`，`label-width` 传空 |
| labelWidth | `string` | `'120px'` | 非行内模式的标签宽度；行内模式固定传空 |
| inlineWidth | `string \| number` | `200` | 行内模式控件宽度：数字按 px 处理，字符串原样使用（如 `'50%'`、`'12rem'`）；schema 项级 `inlineWidth` 优先于表单级 |
| col | `Record<string, unknown>` | `{ xs: 24 }` | 表单级 `el-col` 栅格；单项 `item.col` 会整体覆盖，而不是与表单级合并 |
| syncMode | `'merge' \| 'replace'` | `'merge'` | 外部数据同步模式：`merge` 只增改不删除（兼容存量）；`replace` 以外部对象为准，外部缺失的键会同步从表单数据中删除 |
| isCol | `boolean \| string` | `false` | 声明但未参与渲染，兼容存量调用方 |
| limit | `number` | `3` | 声明但未参与渲染（折叠由 BaseTableSearch 处理） |

其余未声明属性（`size`、`label-position`、`hide-required-asterisk` 等）通过 `$attrs` 透传给 `el-form`，`class` / `style` 同样落在表单根节点。

### schema 结构

单项配置分三层，根级字段由 BaseForm 消费，`formItemProp` 原样透传给 `el-form-item`，`componentProp` 原样透传给具体控件：

```ts
interface BaseFormSchema {
	// 根级
	component?: string // 组件白名单 key；缺省回落 el-input；未命中白名单时告警一次并回退 el-input
	hidden?: boolean // 为真值时该项不渲染（传函数会被当作真值，永久隐藏）
	slot?: boolean // 标记该项使用同名具名插槽
	col?: Record<string, unknown> // 该项 el-col 栅格，整体覆盖表单级 col
	disabled?: boolean // 控件禁用（与 componentProp.disabled 取或）
	listeners?: Record<string, (event: unknown) => void> // 透传给控件的事件，如 { input: fn }
	formItemProp?: {
		prop?: string // 取值键 / 校验字段 / 插槽名；缺省时该项不渲染
		value?: unknown // 默认值（绑定对象有同名键且有值时以绑定值为准）
		label?: string // 其余 el-form-item 属性原样透传
		[key: string]: unknown
	}
	componentProp?: Record<string, unknown> // 透传给具体输入组件
	[key: string]: unknown
}
```

**初始值优先级**：绑定对象（`modelValue` 或 `form`）中存在该键且值不为 `null` / `undefined` 时以绑定值为准（`0`、`false`、空串均保留），否则回落 `formItemProp.value`，最后回落 `''`。schema 默认值同样会保留 `0` / `false`。

### 组件白名单

`component` 按 key 命中（`ElSelect`（兼容 `Select`）/ `SelectV2` / `RemoteSelect` / `Number` / `Money` 为组件库内置包装，其余为 Element Plus 组件）：

| key | 组件 | 备注 |
| --- | --- | --- |
| `Input` / 缺省 | `el-input` | 未配置 `component`（或为空串）时的默认控件 |
| `InputNumber` | `el-input-number` |  |
| `Number` | BaseInputNumber | 组件库数字输入（精度 / min/max 钳制，回传字符串） |
| `Autocomplete` | `el-autocomplete` |  |
| `RadioGroup` | `el-radio-group` | 选项用 `componentProp` 的 `el-radio` 子项或具名插槽传入 |
| `CheckboxGroup` | `el-checkbox-group` | 选项用 `componentProp` 的 `el-checkbox` 子项或具名插槽传入 |
| `Switch` | `el-switch` |  |
| `ElSelect`（兼容 `Select`） | 内置 Select 包装 | `componentProp.options` 传选项，支持 `labelName` / `valueName`；`filterable` 默认 `true`；选项 `style` 原样透传到 `el-option`；选中额外抛 `select` 事件（多选回传对象数组，单选未命中回传 `undefined`） |
| `DatePicker` | `el-date-picker` | 宽度同其他控件，由 schema 项 `inlineWidth` / 表单 `inlineWidth` 控制（区间类型不再固定 240px） |
| `TimeSelect` / `TimePicker` | `el-time-select` / `el-time-picker` |  |
| `Rate` | `el-rate` |  |
| `Cascader` | `el-cascader` |  |
| `ColorPicker` | `el-color-picker` |  |
| `Calendar` | `el-calendar` |  |
| `Tree` | `el-tree` |  |
| `Slider` | `el-slider` |  |
| `Transfer` | `el-transfer` |  |
| `CheckTag` | `el-check-tag` |  |
| `SelectV2` | 内置 SelectV2 包装 | 基于 `el-select-v2`，固定 `filterable` / `clearable` / `collapse-tags`，支持 `multiple` 与自定义 `labelName` / `valueName`；选中抛 `change` 事件 |
| `RemoteSelect` | 内置远程搜索包装 | 基于 `el-select` 远程模式，500ms 防抖 + `trim`；接口返回兼容 `data` / `contents` / `data.contents`；关键字清空后选项恢复为 `options` 传入的回显项；选项 `style` 原样透传到 `el-option` |
| `Money` | 内置金额输入 | 过滤非法字符、只保留一个小数点，失焦按 `precision` 补齐小数位 |

Element Plus 字段组件额外支持 `El` 前缀别名（`ElInput`、`ElDatePicker`、`ElRadioGroup` 等），与短名指向同一实现。内置包装中 `ElSelect`（推荐）与 `Select` 同时可用且指向同一实现；其余内置包装（`Number` / `Money` / `SelectV2` / `RemoteSelect`）**不生成** `El` 前缀别名，`ElRemoteSelect` 等写法不会命中。

需要父容器才能工作的子项（`Radio` / `Checkbox` / `Option` / `OptionGroup` / `Button` / `ButtonGroup` 等）已从白名单移除：它们不能独立作为表单项，请改用对应的 `*Group` 控件 + `componentProp` 子项或具名插槽。`component` 写了未收录的 key 时，该项回退渲染为 `el-input`，并在开发期对该 key 告警一次（同一 key 不重复刷屏）。

### 内置包装参数

以下属性写在 schema 的 `componentProp` 中：

| 包装 | 关键参数 | 事件 | 说明 |
| --- | --- | --- | --- |
| `ElSelect`（兼容 `Select`） | `options`、`labelName`、`valueName`、`multiple`、`filterable`（默认 `true`）、`clearable`（默认 `true`）、`placeholder`、`disabled` | `select(value, selected)` | 选项按 `labelName` / `valueName` 映射，选项上的 `disabled: true` 禁用该项；`value-key` 取 `valueName`；选项 `style` 原样透传到 `el-option` |
| `SelectV2` | `options`、`labelName`、`valueName`、`multiple`、`placeholder`、`disabled` | `change(value, selected)` | 适合大列表虚拟滚动；固定开启 `filterable` / `clearable` / `collapse-tags`（含折叠 tooltip） |
| `RemoteSelect` | `api`（必填）、`params`、`searchKey`（默认 `'keyword'`）、`options`（回显项）、`labelName`、`valueName`、`multiple`、`placeholder`、`disabled` | `change(value, selected)` | v-model 存选项 value；`params` 与关键字合并后传给 `api`，分页参数由调用方放在 `params` 中；多选时已选项有内部缓存，换关键字/清空后标签不丢，`change` 的 `selected` 包含历史已选项；选项 `style` 原样透传到 `el-option` |
| `Money` | `precision`（默认 `2`）、`placeholder` | — | v-model 固定回传字符串；过滤非法字符并在失焦时补齐小数位 |

其余控件（`el-*` 与 `Number`）的 `componentProp` 直接透传对应组件属性，例如 `Input` 的 `maxlength`、`DatePicker` 的 `type` / `valueFormat`、`Tree` 的 `data` / `props`。

## Events

| 事件名            | 参数                                  | 说明                                                   |
| ----------------- | ------------------------------------- | ------------------------------------------------------ |
| update:modelValue | `(formData: Record<string, unknown>)` | 内部数据变化时回写整个表单数据（深拷贝快照）           |
| update:form       | `(formData: Record<string, unknown>)` | 与 update:modelValue 同值同步触发，兼容 `v-model:form` |
| change            | `(formData: Record<string, unknown>)` | 与 update:modelValue 同值同步触发                      |

- 同一次变化按 `change` → `update:modelValue` → `update:form` 的顺序触发，三个事件拿到的是同一个深拷贝快照；
- 外部 `modelValue` / `form` 合并进内部数据的这一次变化不会再次回写，避免「父级深拷贝回写 → 再 emit」的循环；
- 快照是深拷贝，父级修改收到的对象不会影响表单内部值。

## Slots

| 插槽名 | 作用域 | 说明 |
| --- | --- | --- |
| `[formItemProp.prop]` | `{ modelValue, ...componentProp }` | 替换该项默认控件；schema 标记 `slot: true` 或存在同名插槽即生效 |
| default | — | 追加一个额外表单项（`label-width: 20px`）：非行内时按表单级 `col` 参与栅格排布，行内时直接追加为行内表单项 |

- 插槽内容不会被 BaseForm 主动绑定宽度、`readonly` 或 `disabled`：Element Plus 控件仍会通过 `el-form` 的禁用上下文继承表单级 `disabled`，非 Element Plus 内容需要自行控制；
- 插槽不会自动双向绑定：请在插槽内写回 `v-model` 绑定对象，或调用 `formRef.value.setValues({ [prop]: value })`；
- schema 标记 `slot: true` 但没有提供同名插槽时，该项渲染为空（默认控件已被插槽分支跳过）。

## 暴露方法

通过模板 ref 或 `$refs` 调用，名称与签名保持与 Vue2 版一致：

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| getFormData | — | 返回内部 formData 的**深拷贝**，调用方改动不影响表单 |
| setValues | `(params)` | 逐键写入表单数据（可新增键），会触发 `update:modelValue` 等事件 |
| reset | — | 重置整表（`el-form.resetFields`），回到表单项挂载时记录的初值 |
| resetFields | `(propNames?)` | 重置指定表单项；不传或传空数组时重置全部 |
| validate | — | 校验整表：通过 resolve 表单数据深拷贝；不通过 reject（携带 Element Plus 校验失败字段信息）；表单未挂载时 reject 无参数 |
| validateSafe | — | 校验整表：通过 resolve `true`，不通过 resolve `false`（不 reject），适合查询前校验 |
| validateField | `(propNames, callback?)` | 校验指定项；Element Plus 返回的拒绝会被吞掉，不向外抛错 |
| clearValidate | `(propNames?)` | 清空校验结果；不传清空全部 |
| addSchema | `(list, position?)` | 追加表单项并初始化缺失数据；`position` 为数字下标或「插到该 prop 之后」的 prop 名 |
| editSchema | `(params, key)` | 按 prop 浅合并根级 / `formItemProp` / `componentProp`；显式给出 `formItemProp.value`（非 `undefined`，含 `null`）时同步改数据 |
| editSchemaList | `(list)` | 批量版 editSchema，单项形如 `{ key, params }` |
| removeSchema | `(keys)` | 按 prop 移除表单项，支持单个或数组；不会修改 formData |
| hasSlot | `(item)` | 判断该项是否使用具名插槽（内部使用） |
| formItemMounted | `(item)` | 非行内表单项挂载后补齐外部值（内部使用） |

## 行为与状态

### 初始值与 v-model

- **初始值**：绑定对象中该键有值（`0` / `false` / `''` 都算）→ `formItemProp.value`（同样保留 `0` / `false`）→ `''`；
- **外部变化（merge，默认）**：只增改不删除地合并进内部数据，外部删除某个键不会清空表单里的值；
- **外部变化（replace）**：`syncMode="replace"` 时以外部对象为准，外部缺失的键会同步删除（适合「父级置 `{}` 即清空表单」「切换记录整体替换」的场景）；
- **不覆盖已录入值**：schema 内容变化重新初始化时，内部已存在的键保持原值；
- **双绑定**：`modelValue` 与 `form` 都可用，同时存在时 `modelValue` 优先；两个 `update:` 事件都会抛出，任选一个绑定即可。

### 校验与重置

- `validate()` 保持旧契约：通过时 resolve 深拷贝数据，不通过时 reject（`catch` 中可拿到失败字段信息）；
- `validateSafe()` 只回传布尔结论，不产生未处理的 Promise 拒绝，适合「校验通过才查询」；
- `validateField()` 无论是否传回调都会吞掉拒绝，失败信息由 `el-form-item` 自行展示；
- `reset()` / `resetFields()` 回到**表单项挂载时记录的初值**（即 schema 默认值 / 首次绑定值），不是清空成 `undefined`；
- `clearValidate()` 只清校验结果，不动数据。

### schema 同步与动态增删

- schema 深度监听（`immediate`）：父级数组深变化时按**内容指纹**判断——内容与上次生效的 schema 一致（如模板内联 schema 仅因父级重渲染换了数组引用）时跳过重建，`addSchema` / `editSchema` / `removeSchema` 的结果不会被冲掉；内容真正变化时才按新数组整体重建，并按「不覆盖已录入值」补齐缺失初始值；
- `addSchema` / `editSchema` / `removeSchema` 只操作内部副本，不反向修改父级 schema 数组；
- 父级 schema **内容**一旦真正变化，内部此前的增删改结果会被重置（例如 `addSchema` 新增的项消失），需要持久化的字段请在父级 schema 中同步维护；
- `addSchema` 的 `position`：数字为下标（超出长度时插到末尾，负数视为追加），字符串为「插到该 prop 之后」（锚点不存在时追加到末尾）；
- `removeSchema` 只移除表单项，`formData` 中的键与值保留，`getFormData()` / 提交数据仍会包含它；
- 缺 `formItemProp.prop` 的项不参与渲染（避免多项共用 `formData[undefined]`），但仍保留在内部列表中，可被 `editSchema` / `removeSchema` 定位；
- 表单项以 `formItemProp.prop` 作为渲染 key，增删表单项时不会复用错节点；
- schema 置空只清空表单项集合，不清空已存在的表单数据。

### 只读、禁用与行内

- `readonly` 只对 input 类控件绑定真实的 `readonly`：`Input` / `InputNumber` / `Number` / `Money` / `Autocomplete` / `DatePicker` / `TimePicker`（`El` 前缀别名等价，如 `ElInput`）；
- 其余控件（`Select` / `Switch` / `Rate` / `Tree` 等）没有 `readonly` 语义，追加 `readonly readonly-block` 类：`pointer-events: none` + 透明度 `0.7`，只能屏蔽指针交互，键盘仍可能操作，需要完全不可交互请用 `disabled`；
- 单项 `componentProp.readonly: true` 也会触发同样的只读处理（与表单级 `readonly` 取或）；
- 表单级 `disabled` 绑定到 `el-form`，经 Element Plus 表单上下文禁用控件（包括具名插槽里的 `el-*` 控件）；单项 `disabled` 或 `componentProp.disabled` 为真时同样禁用该项；
- 具名插槽内容不会被 BaseForm 主动追加 `readonly` 类或宽度样式，`disabled` 则仍由表单上下文控制，非 Element Plus 内容需要自行处理。

### 行内模式与尺寸

- `inline: true` 时不渲染 `el-row` / `el-col`，`label-width` 传空，控件宽度取 schema 项 `inlineWidth`（优先）或表单 `inlineWidth`（数字按 px，字符串原样），两者均未配置时默认 `200px`，表单项之间保留 20px 间距（末项不留白）；
- 非行内模式下控件宽度 `100%`；`DatePicker` 区间类型同样按上述 `inlineWidth` 规则控制宽度；
- 行内模式的宽度样式只作用于默认控件，不作用于具名插槽内容。

### 值处理细节

- 字符串控件值在**失焦时**裁掉首尾空格（还原 Vue2 的 `v-model.trim` 行为）；输入过程中不裁剪，中间空格与 textarea 换行可正常输入；
- 默认控件均会传入 `clearable`（默认 `true`），`componentProp.clearable` 显式设置时以它为准；
- `SelectV2` / `RemoteSelect` 的选项 label 会转成字符串，`ElSelect`（兼容 `Select`）不做 String 转换；三者的 `disabled` 都转成布尔值；
- `Number`（BaseInputNumber）v-model 回传字符串，提交前请自行 `Number()`；`Money` 同样固定回传字符串。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 绑定对象里字段值是 `0` / `false` / `''`，会被 schema 默认值覆盖吗？ | 不会。只有键缺失或值为 `null` / `undefined` 才回落 `formItemProp.value` |
| 为什么改了父级 schema 后，之前 `addSchema` 的项消失了？ | 只有 schema **内容真正变化**才会重建；内容一致的重渲染（如模板内联 schema 换数组引用）不会冲掉本地增删改。动态项如需长期保留，请在父级 schema 中维护 |
| `syncMode="replace"` 和默认 `merge` 怎么选？ | 父级只做局部更新（如补字段）用 `merge`；父级把绑定对象整体替换 / 置空来表达「全量重置」时用 `replace`，否则外部删掉的键会残留在表单里 |
| `readonly` 下输入框还能聚焦、能选中文字？ | input 类控件用的是原生 `readonly` 语义（可聚焦不可编辑）；需要完全不可交互请改用 `disabled` |
| 为什么 `readonly` 下 Select 完全点不动，但键盘仍可能操作？ | 非 input 控件用 `readonly-block` 屏蔽指针交互，没有禁用键盘；完全禁用请用 `disabled` |
| `component` 写 `Radio` / `Button` 为什么不渲染？ | 这类需要父容器的子项已从白名单移除；请用 `RadioGroup` / `CheckboxGroup` + `componentProp` 子项或具名插槽 |
| 为什么 `ElRemoteSelect` 无效？ | `El` 前缀别名只为真实 Element Plus 字段组件生成（`ElSelect` 与 `Select` 均支持）；内置包装 `RemoteSelect` / `SelectV2` 不支持 `El` 前缀 |
| `removeSchema` 后为什么提交数据里还有该字段？ | `removeSchema` 只移除表单项，不删除 `formData` 中的键值；需要时用 `setValues` 覆盖 |
| `validate` 与 `validateSafe` 怎么选？ | 需要数据用 `validate`（不通过会 reject）；查询前只关心是否通过用 `validateSafe`（不 reject） |
| 插槽里改了值，表单数据为什么没同步？ | 插槽不自动双向绑定，需要在插槽内写回 `v-model` 绑定对象或调用 `setValues` |
| 为什么 `v-model` 收到的对象改了，表单没变化？ | 事件抛出的是深拷贝快照，父级改快照不会影响内部态 |
| `hidden` 传函数为什么不生效？ | 内部按真值判断，函数会被当作 `true` 而永久隐藏，请传布尔值 |
| 为什么日期区间宽度不是 240px？ | 控件宽度取 schema 项 `inlineWidth`（优先）或表单 `inlineWidth`，如 DatePicker 区间可在 schema 项设置 `inlineWidth: 360` |
| 为什么控件输入的内容首尾空格被去掉了？ | 字符串值在**失焦时**统一 `trim`（输入过程不裁剪，中间空格与换行不受影响），与 Vue2 版 `v-model.trim` 行为一致 |
| `component` 拼错会怎样？ | 该项回退渲染为 `el-input` 并在控制台对错误 key 告警一次，不再静默空白 |

## 相关组件

- [BaseTableSearch 表格搜索](./BaseTableSearch.md)：以 BaseForm 为内核的查询区，自带查询 / 重置 / 折叠；
- [BaseSelect 下拉选择](./BaseSelect.md)：表单外的独立下拉组件，支持自定义字段与 `select` 事件；
- [BaseInputNumber 数字输入](./BaseInputNumber.md)：schema 中 `Number` 对应的独立数字输入组件；
- [BaseUnitSearch 单位选择](./BaseUnitSearch.md)：适配器取数的单位下拉，可放进表单插槽；
- [BaseOrgTree 组织架构树](./BaseOrgTree.md)：常用作「部门」等字段的自定义插槽控件。

<script setup lang="ts">
import { computed, ref } from 'vue'

const formData = ref<Record<string, unknown>>({ name: '', status: 1, entryDate: '' })

const formSchema = [
	{
		component: 'Input',
		formItemProp: { prop: 'name', label: '姓名', value: '' },
		componentProp: { placeholder: '请输入姓名', maxlength: 20 }
	},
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
		formItemProp: { prop: 'entryDate', label: '入职日期' },
		componentProp: { type: 'date', valueFormat: 'YYYY-MM-DD', placeholder: '请选择日期' }
	}
]

const formText = computed(() => JSON.stringify(formData.value))

/** 动态增删表单项演示 */
const dynamicFormRef = ref()
const dynamicFormData = ref<Record<string, unknown>>({ name: '' })
const dynamicSchema = [{ component: 'Input', formItemProp: { prop: 'name', label: '姓名' } }]
const dynamicTip = ref('')
const dynamicFormText = computed(() => JSON.stringify(dynamicFormData.value))

function addDept(): void {
	dynamicFormRef.value?.addSchema(
		[{ component: 'Input', formItemProp: { prop: 'dept', label: '部门', value: '' } }],
		'name'
	)
	dynamicTip.value = '已添加部门字段'
}

function removeDept(): void {
	dynamicFormRef.value?.removeSchema('dept')
	dynamicTip.value = '已移除部门字段（formData 中 dept 仍保留）'
}

function hideName(): void {
	dynamicFormRef.value?.editSchema({ hidden: true }, 'name')
	dynamicFormRef.value?.clearValidate('name')
	dynamicTip.value = '已隐藏姓名字段'
}

/** 编辑回填与安全校验演示 */
const editFormRef = ref()
const editFormData = ref<Record<string, unknown>>({})
const editSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Number', formItemProp: { prop: 'age', label: '年龄', value: 18 }, componentProp: { min: 0, max: 120 } },
	{ component: 'Switch', formItemProp: { prop: 'enabled', label: '启用', value: true } }
]
const editTip = ref('')
const editFormText = computed(() => JSON.stringify(editFormData.value))

function fillEdit(): void {
	editFormData.value = { staffCode: 'E001', age: 30, enabled: false }
	editTip.value = '已回填工号 E001 / 年龄 30 / 停用'
}

async function submitEdit(): Promise<void> {
	const valid = await editFormRef.value?.validateSafe()
	editTip.value = valid
		? `校验通过：${JSON.stringify(editFormRef.value?.getFormData())}`
		: '校验未通过'
}

function resetAge(): void {
	editFormRef.value?.resetFields('age')
	editTip.value = '已重置年龄为默认值'
}

/** 控件事件联动下级选项演示 */
const linkageFormRef = ref()
const linkageFormData = ref<Record<string, unknown>>({})
const linkageReadonly = ref(false)
const linkageDeptDict: Record<string, Array<{ label: string; value: string }>> = {
	HZ: [{ label: '人事部', value: 'HZ-HR' }],
	SH: [{ label: '财务部', value: 'SH-FN' }]
}
const linkageSchema = [
	{
		component: 'ElSelect',
		formItemProp: { prop: 'company', label: '公司' },
		componentProp: {
			options: [
				{ label: '杭州', value: 'HZ' },
				{ label: '上海', value: 'SH' }
			]
		},
		listeners: {
			select: (_value: unknown, selected: unknown) => {
				const companyCode = (selected as { value?: string })?.value || ''
				linkageFormRef.value?.editSchema(
					{ componentProp: { options: linkageDeptDict[companyCode] || [] } },
					'dept'
				)
			}
		}
	},
	{ component: 'ElSelect', formItemProp: { prop: 'dept', label: '部门' }, componentProp: { options: [] } }
]
const linkageFormText = computed(() => JSON.stringify(linkageFormData.value))

/** 行内模式与项级宽度演示：表单级 160px，项级 inlineWidth 优先于表单级 */
const inlineWidthFormData = ref<Record<string, unknown>>({ keyword: '', status: 1, dateRange: [] })
const inlineWidthSchema = [
	{
		component: 'Input',
		formItemProp: { prop: 'keyword', label: '关键字', value: '' },
		componentProp: { placeholder: '沿用表单级 160px' }
	},
	{
		component: 'ElSelect',
		formItemProp: { prop: 'status', label: '状态' },
		inlineWidth: 110,
		componentProp: {
			options: [
				{ label: '在职', value: 1 },
				{ label: '离职', value: 2 }
			]
		}
	},
	{
		component: 'DatePicker',
		formItemProp: { prop: 'dateRange', label: '日期区间' },
		inlineWidth: 280,
		componentProp: {
			type: 'daterange',
			valueFormat: 'YYYY-MM-DD',
			startPlaceholder: '开始日期',
			endPlaceholder: '结束日期'
		}
	}
]
const inlineWidthTip = computed(
	() =>
		`表单级 inlineWidth = 160px；项级覆盖：状态 110px、日期区间 280px（区间类型不再固定 240px）；当前数据：${JSON.stringify(inlineWidthFormData.value)}`
)
</script>
