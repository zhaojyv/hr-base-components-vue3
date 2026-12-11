# BaseTableSearch 表格搜索

schema 驱动的搜索区：内部组合 [BaseForm](./BaseForm.md)（栅格表单）+ 查询 / 重置按钮，可选「展开 / 收起」折叠与额外按钮插槽。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch v-model="searchData" :schema="searchSchema" show-limit :limit="3" @search="handleSearch">
			<el-button>导出</el-button>
		</BaseTableSearch>
		<div class="demo-tip">查询参数：{{ searchTip }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const tableRef = ref()
const searchData = ref<Record<string, unknown>>({})

const schema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	// Select 走 BaseForm 内置的 Select 包装（选项从 componentProp.options 传入）
	{
		component: 'Select',
		formItemProp: { prop: 'status', label: '状态' },
		componentProp: { options: [{ label: '在职', value: 1 }] }
	},
	{ component: 'DatePicker', formItemProp: { prop: 'date', label: '日期' }, componentProp: { type: 'date' } }
]
</script>

<template>
	<BaseTableSearch
		v-model="searchData"
		:schema="schema"
		show-limit
		:limit="3"
		@search="handleSearch"
		@reset="handleReset"
	>
		<el-button type="primary">导出</el-button>
	</BaseTableSearch>
</template>
```

## Props

| 属性名      | 类型                      | 默认值      | 说明                                                |
| ----------- | ------------------------- | ----------- | --------------------------------------------------- |
| schema      | `SearchSchemaItem[]`      | `[]`        | 搜索项配置，结构与 BaseForm schema 一致             |
| modelValue  | `Record<string, unknown>` | `undefined` | v-model：表单数据，随输入实时回写                   |
| labelWidth  | `string`                  | `'100px'`   | 非 inline 模式下标签宽度                            |
| isCol       | `boolean \| string`       | `true`      | 透传给 BaseForm（BaseForm 中声明但未参与渲染）      |
| inline      | `boolean \| string`       | `true`      | 是否行内表单；行内模式下不渲染栅格、标签宽度传空    |
| disabled    | `boolean`                 | `false`     | 禁用整个搜索表单                                    |
| limit       | `number`                  | `3`         | `showLimit` 开启时收起状态下展示的项数              |
| showLimit   | `boolean`                 | `false`     | 是否启用「展开 / 收起」折叠                         |
| confirm     | `boolean`                 | `true`      | 是否显示查询按钮                                    |
| reset       | `boolean`                 | `true`      | 是否显示重置按钮                                    |
| confirmText | `string`                  | `'查询'`    | 查询按钮文案                                        |
| resetText   | `string`                  | `'重置'`    | 重置按钮文案                                        |
| rules       | `FormRules`               | `{}`        | 校验规则；配置后点击查询先校验，未通过不触发 search |

## Events

| 事件名            | 参数                                           | 说明                           |
| ----------------- | ---------------------------------------------- | ------------------------------ |
| search            | `(data: Record<string, unknown> \| undefined)` | 点击「查询」，携带表单当前数据 |
| reset             | `(data: Record<string, unknown>)`              | 点击「重置」，表单重置后的数据 |
| update:modelValue | `(data: Record<string, unknown>)`              | 表单数据变化实时同步           |

## Slots

| 插槽名 | 作用域 | 说明 |
| --- | --- | --- |
| `[formItemProp.prop]` | `{ modelValue, ...componentProp }` | 与搜索项 `prop` 同名的具名插槽，替换该项默认控件（透传给 BaseForm） |
| default | — | 追加在「查询 / 重置」按钮之后的按钮区（如导出、批量操作） |

## 行为细节

- 栅格：`{ xs: 24, sm: 12, md: 8, lg: 6 }`，行内模式（默认 `inline`）下按行内表单渲染；
- 展开 / 收起：仅当 `showLimit && schema.length > limit` 时显示；收起时只渲染前 `limit` 项；schema 变化后重置为收起态；
- 折叠脏值角标：收起状态下，折叠区内「有值且与 schema 默认值不同」的字段数量会以红色角标显示在「展开」右上角；
- 查询校验：配置了 `rules` 时先调用 BaseForm 校验，未通过则中止，不会触发 `search`；
- 重置：先重置 BaseForm（回到初始值），再抛出 `reset`；通过 ref 调用 `handleReset(obj)` 可额外合并参数。

## 暴露方法

| 方法              | 参数     | 说明                                    |
| ----------------- | -------- | --------------------------------------- |
| handleSearch      | —        | 触发查询（与点击查询按钮等效）          |
| handleReset       | `(obj?)` | 触发重置，`obj` 合并进抛出的数据        |
| handleLimit       | —        | 切换展开 / 收起                         |
| refreshSchemaList | —        | 按当前 `showLimit` / `limit` 重算展示项 |

## 注意事项

- v-model 在挂载时会把外部数据合并进表单；后续外部变化按键覆盖，不会删除已有键；
- schema 项的 `hidden` 建议使用布尔值：BaseForm 直接读取真值判断，传函数会被视为 `true` 而永久隐藏；
- `isCol` 为存量契约，当前不影响渲染；
- 查询 / 重置按钮可通过 `confirm` / `reset` 隐藏、通过 `confirmText` / `resetText` 改写文案；
- `class` / `style` 留在根容器，其余透传属性（如 `size`、`label-position`）交给内部 BaseForm 表单；

<script setup lang="ts">
import { ref } from 'vue'

const searchData = ref<Record<string, unknown>>({ staffCode: 'E001', status: 1 })
const searchTip = ref('尚未查询')

const searchSchema = [
	{ component: 'Input', formItemProp: { prop: 'staffCode', label: '工号' } },
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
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
		formItemProp: { prop: 'date', label: '日期' },
		componentProp: { type: 'date', valueFormat: 'YYYY-MM-DD' }
	}
]

function handleSearch(data: Record<string, unknown> | undefined): void {
	searchTip.value = JSON.stringify(data ?? {})
}
</script>
