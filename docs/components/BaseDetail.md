# BaseDetail 详情描述

schema 驱动的详情展示组件：按 `schema` 渲染 `el-descriptions`，字段值取自 `form`，支持字段级隐藏、字段属性透传与同名插槽自定义渲染；全部字段隐藏时展示 `BaseEmpty` 空态。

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

## 适用场景

- 详情页 / 详情弹窗中展示「标签 + 值」的字段列表（员工信息、审批详情、导入结果等）；
- 字段由配置或后端下发（`schema` 驱动），不希望为每个字段手写 `el-descriptions-item`；
- 需要按权限或业务条件隐藏部分字段（`hidden`），全隐藏时自动显示空态。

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

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 1. 字段跨列与单元格属性

`schema[].props` 原样透传给 `el-descriptions-item`，可控制跨列、宽度、对齐等：

<ClientOnly>
	<div class="demo-block">
		<BaseDetail
			:schema="spanSchema"
			:form="spanForm"
			:column="3"
		/>
		<div style="margin-top: 8px">
			<el-button @click="remarkSpan = !remarkSpan">切换备注跨列</el-button>
		</div>
		<div class="demo-tip">
			备注当前{{ remarkSpan ? '跨 3 列（span: 3）且左对齐' : '不跨列（span: 1）且右对齐' }}，其余字段使用默认单元格
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
const schema = [
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'entryDate', label: '入职日期' },
	{ prop: 'remark', label: '备注', props: { span: 3, align: 'left' } }
]
</script>

<template>
	<BaseDetail :schema="schema" :form="form" :column="3" />
</template>
```

### 2. 同名插槽自定义字段渲染

插槽名就是字段的 `prop`，作用域为 `{ form }`（完整详情数据，而不是单个值）：

<ClientOnly>
	<div class="demo-block">
		<BaseDetail
			:schema="slotSchema"
			:form="slotForm"
			:column="2"
		>
			<template #staffStatus="{ form }">
				<el-tag :type="form.staffStatus === 1 ? 'success' : 'info'">
					{{ form.staffStatus === 1 ? '在职' : '离职' }}
				</el-tag>
			</template>
			<template #phone="{ form }">
				<BaseSensitive
					:sensitive-data="form.phoneMasked"
					:params="{ bizSource: 'employee', field: 'phone', uniqueId: form.id }"
				/>
			</template>
		</BaseDetail>
		<div style="margin-top: 8px">
			<el-button @click="toggleSlotStatus">切换在职状态</el-button>
			<el-button @click="changeSlotPhone">更换手机号</el-button>
		</div>
		<div class="demo-tip">
			状态：{{ slotForm.staffStatus === 1 ? '在职' : '离职' }}；脱敏手机号：{{ slotForm.phoneMasked }}；点击眼睛图标查看明文（走 mock 适配器），更换手机号会重置明文状态
		</div>
	</div>
</ClientOnly>

```vue
<BaseDetail :schema="schema" :form="form">
	<!-- 状态字段渲染为标签 -->
	<template #staffStatus="{ form }">
		<el-tag :type="form.staffStatus === 1 ? 'success' : 'info'">
			{{ form.staffStatus === 1 ? '在职' : '离职' }}
		</el-tag>
	</template>
	<!-- 敏感字段：点击后查看明文 -->
	<template #phone="{ form }">
		<BaseSensitive
			:sensitive-data="form.phoneMasked"
			:params="{ bizSource: 'employee', field: 'phone', uniqueId: form.id }"
		/>
	</template>
</BaseDetail>
```

### 3. 按权限隐藏字段与全隐藏空态

`hidden` 为真时不渲染该字段；所有字段都不可见时，组件不会再输出一个空的描述列表，而是显示 `BaseEmpty`：

<ClientOnly>
	<div class="demo-block">
		<BaseDetail
			:schema="permSchema"
			:form="permForm"
			:column="2"
		/>
		<div style="margin-top: 8px">
			<el-checkbox v-model="permStaffCode">工号</el-checkbox>
			<el-checkbox v-model="permIdCard">身份证号</el-checkbox>
			<el-checkbox v-model="permSalary">月薪</el-checkbox>
		</div>
		<div class="demo-tip">
			可见字段：{{ permVisibleCount }} 个{{ permVisibleCount ? '' : '，全部隐藏时组件改为展示 BaseEmpty 空态' }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { computed } from 'vue'

const schema = computed(() => [
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'idCard', label: '身份证号', hidden: !canViewIdCard() },
	{ prop: 'salary', label: '月薪', hidden: !canViewSalary() }
])
</script>

<template>
	<!-- 若两个字段都无权限，只剩工号时仍正常渲染；全部 hidden 时显示「暂无数据」 -->
	<BaseDetail :schema="schema" :form="form" :column="2" />
</template>
```

## Props

| 属性名 | 类型                      | 默认值 | 说明                               |
| ------ | ------------------------- | ------ | ---------------------------------- |
| schema | `DetailSchemaItem[]`      | `[]`   | 字段定义列表，见下方结构           |
| form   | `Record<string, unknown>` | `{}`   | 详情数据，按 `item.prop` 取值      |
| column | `number`                  | `3`    | 每行列数（透传 `el-descriptions`） |

`schema` 单项结构（`DetailSchemaItem`）：

| 字段   | 类型                      | 说明                                                         |
| ------ | ------------------------- | ------------------------------------------------------------ |
| prop   | `string`                  | 取值字段，**同时作为插槽名**                                 |
| label  | `string`                  | 标签文字                                                     |
| hidden | `boolean`                 | 为真时不渲染该字段                                           |
| props  | `Record<string, unknown>` | 透传给 `el-descriptions-item`（如 `span`、`width`、`align`） |

其余属性通过 `$attrs` 透传给 `el-descriptions`（组件设置 `inheritAttrs: false`），如 `border`、`direction`、`size`，也可覆盖内置的 `label-width="100px"`。

## Events

无。

## Slots

| 插槽名        | 作用域     | 说明                                                 |
| ------------- | ---------- | ---------------------------------------------------- |
| `[item.prop]` | `{ form }` | 与字段 `prop` 同名的具名插槽，替换该字段的默认值渲染 |

未匹配到同名插槽的字段按 `form[prop] || '-'` 渲染。

## 暴露方法

无。

## 行为与状态

**渲染流程**：

1. `schema` 深监听并复制为内部列表（每项浅拷贝 `{ ...item }`），父级直接改数组元素也能同步刷新；`props` 等嵌套对象仍是同一引用；
2. `visibleList = list.filter((item) => !item.hidden)`；
3. `visibleList` 非空 → 渲染 `el-descriptions`（`border`、`label-width="100px"`、`:column`），每项一个 `el-descriptions-item`；
4. 可见字段为空 → 渲染 `BaseEmpty`（默认文案「暂无数据」、图片尺寸 160）。

**取值契约**：

- 默认值走 `form[item.prop] || '-'`：`0`、`false`、空串、`null`、`undefined` 都显示 `-`；
- 需要展示 `0` / `false` 或做二次格式化（日期、枚举、脱敏）时，必须用同名插槽自行渲染；
- `form` 中不存在的字段同样显示 `-`，不会报错。

**插槽判断**：`useSlots()` 中存在 `item.prop` 同名插槽即使用插槽，插槽作用域为 `{ form }`（整个 `form` 对象），因此多个字段可共用同一插槽读取其它字段。

**属性透传**：`inheritAttrs: false`，根节点是 `el-descriptions` 或 `BaseEmpty`，`class` / `style` 等非声明属性统一绑定到 `el-descriptions`（`v-bind="attrs"` 在内置属性之后，可覆盖 `border`、`label-width`）；全字段隐藏时这些属性不会作用于 `BaseEmpty`。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 字段值为 `0` 或 `false` 为什么显示 `-`？ | 默认渲染是 `form[prop] \|\| '-'`；这类值请用同名插槽自行渲染 |
| 全部字段 `hidden` 会显示什么？ | `BaseEmpty` 空态（「暂无数据」），不会渲染空描述列表 |
| 只隐藏一部分字段呢？ | 只渲染可见字段，`column` 仍按配置生效 |
| 插槽能拿到单个字段的值吗？ | 作用域只有 `{ form }`，用 `form[prop]` 取值 |
| 能否把标签也换成自定义内容？ | 不支持标签插槽；需要自定义标签时可在字段值插槽内自行排版 |
| `label-width` 能改吗？ | 能，通过透传的 `label-width` 覆盖内置的 `100px` |
| `schema` 可以直接改原数组吗？ | 可以，内部深监听并逐项浅拷贝；整体替换数组或改动某一项的 `hidden` 都会同步刷新 |
| 详情字段很多如何分栏？ | 用 `column` 控制每行列数，单字段可用 `props: { span: n }` 跨列 |

## 相关组件

- [BaseForm](./BaseForm.md)：同样 schema 驱动的表单，用于详情的编辑态；
- [BaseEmpty](./BaseEmpty.md)：组件全字段隐藏时的空态；
- [BaseDialog](./BaseDialog.md)：把详情放进弹窗展示；
- [BaseSensitive](./BaseSensitive.md)：敏感字段用同名插槽渲染为可查看明文的单元格；
- [useDialog](../hooks/useDialog.md)：命令式打开详情弹窗。

<script setup lang="ts">
import { computed, ref } from 'vue'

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

/** 字段跨列与单元格属性演示：props 原样透传给 el-descriptions-item */
const spanForm = { staffCode: 'A001', entryDate: '2026-03-01', remark: '调岗至研发部' }
const remarkSpan = ref(true)
const spanSchema = computed(() => [
	{ prop: 'staffCode', label: '工号' },
	{ prop: 'entryDate', label: '入职日期' },
	{
		prop: 'remark',
		label: '备注',
		props: remarkSpan.value ? { span: 3, align: 'left' } : { span: 1, align: 'right' }
	}
])

/** 同名插槽演示：作用域只有 { form }，插槽名就是字段 prop */
const slotForm = ref({ id: 'A001', staffStatus: 1, phoneMasked: '138****1234' })
const slotSchema = [
	{ prop: 'staffStatus', label: '在职状态' },
	{ prop: 'phone', label: '手机号' }
]

function toggleSlotStatus(): void {
	slotForm.value.staffStatus = slotForm.value.staffStatus === 1 ? 0 : 1
}

function changeSlotPhone(): void {
	// 脱敏值变化会重置 BaseSensitive 的明文状态，需要重新点击眼睛图标取数
	slotForm.value.phoneMasked = slotForm.value.phoneMasked === '138****1234' ? '139****5678' : '138****1234'
}

/** 按权限隐藏字段演示：全部 hidden 时展示 BaseEmpty 空态 */
const permForm = { staffCode: 'A001', idCard: '3301**********1234', salary: 12000 }
const permStaffCode = ref(true)
const permIdCard = ref(true)
const permSalary = ref(true)
const permSchema = computed(() => [
	{ prop: 'staffCode', label: '工号', hidden: !permStaffCode.value },
	{ prop: 'idCard', label: '身份证号', hidden: !permIdCard.value },
	{ prop: 'salary', label: '月薪', hidden: !permSalary.value }
])
const permVisibleCount = computed(() => permSchema.value.filter((item) => !item.hidden).length)
</script>
