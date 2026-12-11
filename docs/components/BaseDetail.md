# BaseDetail 详情描述

schema 驱动的详情展示组件：按 `schema` 渲染 `el-descriptions`，字段值取自 `form`，支持字段级隐藏、透传属性与同名插槽自定义渲染；无字段时展示 `BaseEmpty` 空态。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseDetail
			:schema="detailSchema"
			:form="detailForm"
			:column="2"
		>
			<!-- 同名插槽替换字段值的默认渲染 -->
			<template #staffName="{ form }">
				<el-tag>{{ form.staffName }}</el-tag>
			</template>
		</BaseDetail>
		<div class="demo-tip">staffName 使用同名插槽渲染为 el-tag，其余字段按 schema 默认渲染</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const form = ref({ staffCode: 'A001', staffName: '张三', deptName: '研发部' })
const schema = [
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'staffName', label: '姓名' },
	{ prop: 'deptName', label: '部门', props: { span: 2 } }
]
</script>

<template>
	<BaseDetail :schema="schema" :form="form" :column="3">
		<!-- 同名插槽替换字段值的默认渲染 -->
		<template #staffName="{ form }">
			<el-tag>{{ form.staffName }}</el-tag>
		</template>
	</BaseDetail>
</template>
```

## Props

| 属性名 | 类型                      | 默认值 | 说明                               |
| ------ | ------------------------- | ------ | ---------------------------------- |
| schema | `DetailSchemaItem[]`      | `[]`   | 字段定义，见下方「schema 结构」    |
| form   | `Record<string, unknown>` | `{}`   | 详情数据，按 `item.prop` 取值      |
| column | `number`                  | `3`    | 每行列数（透传 `el-descriptions`） |

`schema` 单项结构：

| 字段   | 类型                      | 说明                                                |
| ------ | ------------------------- | --------------------------------------------------- |
| prop   | `string`                  | 取值字段，同时作为插槽名                            |
| label  | `string`                  | 标签文字                                            |
| hidden | `boolean`                 | 为 `true` 时不渲染该字段                            |
| props  | `Record<string, unknown>` | 透传给 `el-descriptions-item`（如 `span`、`width`） |

其余属性（如 `border`、`direction`、`label-width` 覆盖）通过 `$attrs` 透传给 `el-descriptions`。

## Slots

| 插槽名        | 作用域     | 说明                                                 |
| ------------- | ---------- | ---------------------------------------------------- |
| `[item.prop]` | `{ form }` | 与字段 `prop` 同名的具名插槽，替换该字段的默认值渲染 |

## 注意事项

- 字段值沿用 `form[prop] || '-'` 语义：`0`、`false`、空串同样显示 `-`，需要展示这些值时请用同名插槽自行渲染；
- `schema` 为空或全部字段 `hidden` 时展示 `BaseEmpty`（文案「暂无数据」）。

<script setup lang="ts">
const detailForm = {
	staffCode: 'A001',
	staffName: '张三',
	deptName: '研发部',
	entryDate: '2026-03-01'
}
const detailSchema = [
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'staffName', label: '姓名' },
	{ prop: 'deptName', label: '部门' },
	{ prop: 'entryDate', label: '入职日期' }
]
</script>
