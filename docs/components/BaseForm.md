# BaseForm 动态表单

schema 驱动的动态表单：三层配置（根级 / `formItemProp` / `componentProp`）+ 组件白名单 + 栅格布局，支持行内模式、只读/禁用、具名插槽替换控件、动态增删表单项与校验方法。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseForm v-model="formData" :schema="formSchema" :col="{ xs: 24, md: 8 }" label-width="80px" />
		<div class="demo-tip">表单数据：{{ formText }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const formRef = ref()
const formData = ref<Record<string, unknown>>({ name: '', status: 1 })

const schema = [
	{
		component: 'Input',
		formItemProp: { prop: 'name', label: '姓名', value: '' },
		componentProp: { placeholder: '请输入姓名', maxlength: 20 },
		col: { xs: 24, md: 12 }
	},
	{
		component: 'Select',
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
	await formRef.value.validate()
	const data = formRef.value.getFormData()
	// 提交 data
}
</script>

<template>
	<BaseForm ref="formRef" v-model="formData" :schema="schema" :rules="rules" :col="{ xs: 24, md: 12 }" />
</template>
```

自定义控件（插槽名 = `formItemProp.prop`）：

```vue
<BaseForm v-model="formData" :schema="schema">
	<template #dept="{ modelValue }">
		<BaseOrgTree @tree-submit="(p) => (formData.dept = p.codes)" />
	</template>
</BaseForm>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| schema | `BaseFormSchema[]` | `[]` | 表单项配置，见下方「schema 结构」 |
| modelValue | `Record<string, unknown>` | `undefined` | v-model：外部表单数据 |
| form | `Record<string, unknown>` | `undefined` | v-model:form 绑定（与 `modelValue` 等价；二者同时存在时以 `modelValue` 为准） |
| rules | `FormRules` | `{}` | `el-form` 校验规则 |
| disabled | `boolean` | `false` | 整表禁用 |
| readonly | `boolean` | `false` | 只读态：控件透传 `readonly` 并追加 `readonly` 类名 |
| inline | `boolean` | `false` | 行内表单：不渲染 `el-row/el-col`，`label-width` 传空 |
| inlineWidth | `string \| number` | `200` | 行内模式下控件宽度（px） |
| labelWidth | `string` | `'120px'` | 非行内模式标签宽度 |
| col | `Record<string, unknown>` | `{ xs: 24 }` | 表单级 `el-col` 栅格，优先级低于单项 `item.col` |
| isCol | `boolean \| string` | `false` | 声明但未参与渲染，兼容保留 |
| limit | `number` | `3` | 声明但未参与渲染（折叠由 BaseTableSearch 处理） |

## Events

| 事件名            | 参数                                  | 说明                                                     |
| ----------------- | ------------------------------------- | -------------------------------------------------------- |
| update:modelValue | `(formData: Record<string, unknown>)` | 表单数据任意变化时回写整个 formData 对象                 |
| update:form       | `(formData: Record<string, unknown>)` | 与 update:modelValue 同值同步触发（兼容 `v-model:form`） |
| change            | `(formData: Record<string, unknown>)` | 与 update:modelValue 同值同步触发                        |

## schema 结构

单项配置分三层：

```ts
interface BaseFormSchema {
	// 根级
	component?: string // 组件白名单 key；缺省回落 el-input；未命中白名单则渲染空白
	hidden?: boolean // 为 true 时不渲染该项（传函数会被视为 true）
	slot?: boolean // 标记使用同名具名插槽
	col?: Record<string, unknown> // 该项 el-col 栅格，优先于表单级 col
	disabled?: boolean // 控件禁用（与 componentProp.disabled 取或）
	listeners?: Record<string, (event: unknown) => void> // 透传给控件的事件
	// 透传给 el-form-item
	formItemProp?: {
		prop?: string // 取值键 / 校验字段 / 插槽名
		value?: unknown // 默认值（外部 modelValue 有同名键时以外层为准）
		label?: string // 其余 el-form-item 属性原样透传
		[key: string]: unknown
	}
	// 透传给具体输入组件
	componentProp?: Record<string, unknown>
}
```

**初始值优先级**：绑定对象（`modelValue` 或 `form`）中存在该键且值不为 `null` / `undefined` 时以绑定值为准（`0`、`false`、空串均保留），否则回落 `formItemProp.value`，最后回落 `''`。

## 组件白名单

`component` 字段按下表命中（`Select` 为组件库内置包装，其余为 Element Plus 组件）：

| key | 组件 | 备注 |
| --- | --- | --- |
| `Input` / 缺省 | `el-input` | 未配置 `component` 时的默认控件 |
| `InputNumber` | `el-input-number` |  |
| `Number` | BaseInputNumber | 组件库数字输入（精度 / min/max 钳制） |
| `Autocomplete` | `el-autocomplete` |  |
| `Radio` / `RadioGroup` / `RadioButton` | `el-radio*` |  |
| `Checkbox` / `CheckboxGroup` / `CheckboxButton` | `el-checkbox*` |  |
| `Switch` | `el-switch` |  |
| `Select` | 内置 Select 包装 | 通过 `componentProp.options` 传选项，支持 `labelName` / `valueName`，选中额外抛 `select` 事件 |
| `Option` / `OptionGroup` | `el-option*` |  |
| `Button` / `ButtonGroup` | `el-button*` |  |
| `DatePicker` | `el-date-picker` | 区间类型宽度固定 240px |
| `TimeSelect` / `TimePicker` | `el-time-*` |  |
| `Rate` | `el-rate` |  |
| `Cascader` | `el-cascader` |  |
| `ColorPicker` | `el-color-picker` |  |
| `Calendar` | `el-calendar` |  |
| `Tree` | `el-tree` |  |
| `Slider` | `el-slider` |  |
| `Transfer` | `el-transfer` |  |
| `CheckTag` | `el-check-tag` |  |
| `SelectV2` | BaseForm 内置 SelectV2 包装 | 基于 `el-select-v2`，支持 `multiple` 与自定义 `labelName` / `valueName` |
| `RemoteSelect` | BaseForm 内置远程搜索包装 | 基于 `el-select` 远程模式，内置 500ms 防抖与 `trim`；接口返回兼容 `data` / `contents` |
| `Money` | BaseForm 内置金额输入 | 过滤非法字符，失焦补齐小数位 |

所有短名同时支持 `El` 前缀别名（如 `ElInput`、`ElSelect`、`ElDatePicker`），与短名指向同一实现。

`component` 未命中白名单时该项渲染为空白并触发 Vue 开发期告警。

## Slots

| 插槽名 | 作用域 | 说明 |
| --- | --- | --- |
| `[formItemProp.prop]` | `{ modelValue, ...componentProp }` | 替换该项默认控件；schema 标记 `slot: true` 或存在同名插槽即生效 |
| default | — | 追加一个额外表单项（`label-width: 20px`），按 `col` 栅格排布 |

## 暴露方法

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| getFormData | — | 返回内部 formData 的**深拷贝**，调用方改动不影响表单 |
| setValues | `(params)` | 逐键写入表单数据（可新增键） |
| reset | — | 重置表单（`el-form.resetFields`，回到初始值） |
| resetFields | `(propNames?)` | 重置指定表单项；不传或传空数组时重置全部 |
| validate | — | 校验整表；通过 resolve 表单数据（深拷贝），不通过 reject（携带 Element Plus 校验失败字段信息） |
| validateSafe | — | 校验整表；通过 resolve `true`，不通过 resolve `false`（不 reject），适合查询前校验 |
| validateField | `(propNames, callback?)` | 校验指定项；不传回调时吞掉 Promise 拒绝，不抛错 |
| clearValidate | `(propNames?)` | 清空校验结果，不传清空全部 |
| addSchema | `(list, position?)` | 追加表单项并按 `formItemProp.value` 初始化数据；`position` 为数字下标或「插到该 prop 之后」的 prop 名 |
| editSchema | `(params, key)` | 按 prop 浅合并根级 / formItemProp / componentProp；`formItemProp.value` 有值时同步改数据 |
| editSchemaList | `(list)` | 批量版 editSchema，单项形如 `{ key, params }` |
| removeSchema | `(keys)` | 按 prop 移除表单项，支持单个或数组 |
| hasSlot | `(item)` | 判断该项是否使用具名插槽 |
| formItemMounted | `(item)` | 表单项挂载回调（内部使用） |

## 注意事项

- 字符串控件值自动 `trim`（还原 Vue2 的 `v-model.trim` 行为）；
- 所有控件默认 `clearable`（`componentProp.clearable` 显式设置时以它为准）；
- 只读态下控件仍可聚焦但不可编辑（依赖 Element Plus 的 readonly），需要完全不可交互请用 `disabled`；
- 外部 `modelValue` / `form` 变化按「只增改不删除」合并进内部数据；
- schema 深度监听：修改父级 schema 数组会同步表单项集合，但已输入的值不会被默认值覆盖；
- `editSchema` / `addSchema` / `removeSchema` 操作的是内部 schemaList 副本，不会反向修改父级传入的数组。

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
		component: 'Select',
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
</script>
