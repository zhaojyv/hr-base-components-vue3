# BaseFuzzyMatchEmp 员工模糊查询

远程搜索下拉：按工号、姓名模糊查询在职员工，单选回传工号、多选回传工号数组。数据来自适配器 `fuzzyMatch`，输入防抖 1000ms。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseFuzzyMatchEmp
			v-model="empCode"
			:params="{ companyId: 1 }"
			placeholder="输入姓名关键字，如「张」"
		/>
		<div class="demo-tip">当前选中工号：{{ empCode || '未选择' }}（适配器 fuzzyMatch 已 mock，输入「张」可查到张三）</div>
	</div>
</ClientOnly>

## 适用场景

- 表单里按姓名 / 工号选一名员工，提交时只需要工号（`psncode`）；
- 多选人员（如抄送人、审批人），提交工号数组；
- 查询需要携带固定业务参数（公司、部门、岗位等），通过 `params` 透传给接口；
- 后端返回字段不是 `psncode` / `psnname`，需要按字段名定制。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const empCode = ref('')
</script>

<template>
	<BaseFuzzyMatchEmp v-model="empCode" :params="{ companyId: 1 }" />
</template>
```

- 输入关键字后等待 1000ms 才发起请求（防抖），下拉内展示 loading；
- 选项文案为 `工号-姓名`，选项值为工号字段（`valueName`，默认 `psncode`）；
- `v-model` 只存工号：单选是字符串，多选是数组。

## 进阶用法

### 单选：保存工号 + 用 change 取整行数据

`change` 在单选时回传命中的整行选项对象（含接口返回的所有字段），适合同时保存姓名做回显：

```vue
<script setup lang="ts">
import { reactive } from 'vue'

const form = reactive<{ psncode: string; psnname: string }>({ psncode: '', psnname: '' })

function handleChange(row?: { psncode?: string; psnname?: string }): void {
	// 清空时 row 为 undefined
	form.psnname = row?.psnname || ''
	// psncode 已由 v-model 同步
}
</script>

<template>
	<BaseFuzzyMatchEmp v-model="form.psncode" @change="handleChange" />
</template>
```

### 多选 + 透传 el-select 属性

`multiple` 是组件声明的 prop；其余属性（如 `collapse-tags`、`size`）通过 `$attrs` 透传给内部 `el-select`：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const empCodes = ref<string[]>([])
const selectedRows = ref<Array<Record<string, unknown>>>([])

function handleChange(rows: Array<Record<string, unknown>>): void {
	selectedRows.value = rows
}
</script>

<template>
	<BaseFuzzyMatchEmp
		v-model="empCodes"
		multiple
		collapse-tags
		collapse-tags-tooltip
		:params="{ companyId: 1 }"
		@change="handleChange"
	/>
</template>
```

> 多选时 `change` 回传的数组只从**当前下拉选项**中匹配，未重新搜索前的历史选中项不会包含在内（见「常见问题」）。

### 字段名定制 + 组件级适配器

后端返回 `empNo` / `empName` 时用 `valueName` / `labelName` 改名，并用组件级 `adapter` 覆盖全局数据源：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseAdapters } from 'hr-base-components-vue3'
import { searchEmployee } from '@/api/employee'

const empNo = ref('')

const empAdapters: Partial<BaseAdapters> = {
	// 返回值需为 { data: { employeeWorkListRes: [{ empNo, empName }] } }
	fuzzyMatch: (params) => searchEmployee(params)
}
</script>

<template>
	<BaseFuzzyMatchEmp
		v-model="empNo"
		value-name="empNo"
		label-name="empName"
		:params="{ companyId: 1 }"
		:adapter="empAdapters"
	/>
</template>
```

## Props

| 属性名      | 类型                            | 默认值               | 说明                                        |
| ----------- | ------------------------------- | -------------------- | ------------------------------------------- |
| modelValue  | `string \| number \| unknown[]` | `undefined`          | v-model 绑定值：单选为工号，多选为工号数组  |
| params      | `Record<string, unknown>`       | `{}`                 | 固定查询参数，与 `keyword` 合并后传给适配器 |
| placeholder | `string`                        | `'请输入姓名或工号'` | 占位提示                                    |
| disabled    | `boolean`                       | `false`              | 是否禁用                                    |
| multiple    | `boolean`                       | `false`              | 是否多选                                    |
| valueName   | `string`                        | `'psncode'`          | 选项值字段名（同时作为选项文案的前半段）    |
| labelName   | `string`                        | `'psnname'`          | 姓名 / 文本字段名（选项文案的后半段）       |
| adapter     | `Partial<BaseAdapters>`         | `null`               | 组件级适配器，优先于全局注入                |

组件设置 `inheritAttrs: false` 并把 `$attrs` 透传给内部 `el-select`，因此 `size`、`collapse-tags`、`popper-class` 等可直接写在组件上。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(value: unknown)` | 单选回传工号值（清空回传空值，Element Plus 2.14 为 `undefined`），多选回传选中值数组（清空为 `[]`） |
| change | `(value: unknown)` | 单选回传命中的整行选项对象（清空或未命中时为 `undefined`）；多选回传选项对象数组 |

单选 `change` 的对象是「接口行数据 + 计算出的 `name`」的合并结果：业务字段与接口返回一致，另多一个 `name`（`工号-姓名`）字段。

## Slots

无自定义插槽：选项模板固定渲染计算出的 `name`（`工号-姓名`），`el-option` 的默认插槽未对外开放。

## 暴露方法

无。组件未定义 `defineExpose`，外部只需通过 `v-model` 与 `change` 交互。

## 适配器与数据约定

```ts
interface BaseAdapters {
	fuzzyMatch?: (params: Record<string, unknown>) => Promise<unknown>
}
```

- **入参**：`{ ...params, keyword }`，`keyword` 为输入关键字（已 `trim`），`params` 原样展开；
- **响应读取**：`res.data.employeeWorkListRes`（数组），缺失时按空数组处理；
- **行字段**：值字段 `valueName`（默认 `psncode`）、文本字段 `labelName`（默认 `psnname`），其余字段（含 `disabled`）原样保留在选项对象中；
- **选项文案**：`[值字段, 文本字段]` 以 `-` 拼接，任一侧为 `undefined` / `null` / 空串时跳过，不会出现 `undefined-姓名`；
- **选项值**：行数据中 `valueName` 字段的值；行的 `disabled` 字段可使该选项不可选；
- **未注入适配器**：内部 `getAdapter` 会 `console.warn` 提示缺少 `fuzzyMatch`，组件复位 loading 并展示空选项，不请求、不抛错；
- **接口异常**：Promise 拒绝时 `ElMessage.error(message || '查询失败')` 并清空选项；适配器**同步抛错**同样按失败处理（`console.error` + 错误提示 + 复位 loading）。

注入方式二选一（组件级优先）：

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		fuzzyMatch: (params) => api.fuzzyMatchEmp(params)
	}
})
```

## 行为与状态

- **远程搜索**：内部 `el-select` 固定 `filterable` + `remote` + `reserve-keyword: false`；输入触发 `remote-method` 后进入 **1000ms 防抖**，停止输入 1 秒才真正请求。
- **空关键字**：等待防抖结束后判定为空则立即清空选项、复位 loading，并递增请求序号丢弃在途响应，避免下拉残留上一次查询结果。
- **并发保护**：每次请求带自增序号，只接受最新一次响应；过期响应的成功 / 失败 / `finally` 全部丢弃，不会覆盖新结果或提前复位 loading。
- **加载态**：`loading` 传给 `el-select`，下拉区域显示加载中；无论成功、失败还是适配器缺失都会复位。
- **选中回传**：单选按 `valueName` 在**当前选项**中 `find`，命中回传整行对象，未命中回传 `undefined`；多选按选中值数组 `filter` 当前选项。两种模式都先抛 `update:modelValue` 再抛 `change`。
- **回显**：监听 `modelValue`（`deep` + `immediate`）写回内部选中值；`el-select` 展示的标签文案取自选项 `label`，回显时若选项中无对应项，只会显示原始工号值。
- **清空按钮**：内部 `el-select` 固定 `clearable`，点击清除会回传空值并触发 `change`（单选为 `undefined`，多选为 `[]`），不会清空下拉选项。
- **生命周期**：组件卸载时调用防抖的 `cancel()`，避免卸载后回调继续修改组件状态。
- **属性透传**：`$attrs` 全部挂到内部 `el-select` 上（如 `size`、`collapse-tags`、`popper-class`），根节点仍是 `el-select` 自身。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么输入后约 1 秒才发请求？ | 防抖固定 1000ms；连续输入期间不会请求，最后一次输入后 1 秒才查询。需要更快响应请用 [BaseFuzzyMatchOperateType](./BaseFuzzyMatchOperateType.md)（300ms）或自行封装 |
| 编辑回显为什么只显示工号，没有姓名？ | 标签文案来自下拉选项，回显时选项未加载就没有 `工号-姓名`；需要姓名请用 `change` 保存整行数据自行展示 |
| 选项文案出现只有姓名 / 只有工号？ | 文案由值字段与文本字段拼接，空值侧会被跳过；检查 `valueName` / `labelName` 是否与接口字段一致 |
| 多选 `change` 回传的数组为什么少了几个？ | 只从当前下拉选项中匹配；切换搜索后旧选项被替换，历史选中项不在其中。需要全量请以 `v-model` 的工号数组为准 |
| 清空输入框会发生什么？ | 防抖结束时清空选项与 loading，并丢弃在途响应；已选中的值不会被自动清空 |
| 清空选中值时 `change` 参数是什么？ | 单选清空回传 `undefined`（找不到匹配项），多选清空回传空数组 `[]`；`update:modelValue` 对应回传空值 / `[]` |
| 没注入 `fuzzyMatch` 会怎样？ | 控制台警告，输入关键字也不会有选项，loading 正常复位 |
| 接口报错后还能重试吗？ | 能。失败会提示并清空选项，再次输入即可重新查询 |
| `multiple` 是 prop 还是透传属性？ | 是组件声明的 prop，直接写 `multiple` 即可；透传属性只影响 `el-select` 的其他行为 |

## 相关组件

- [BaseFuzzyMatchOperateType](./BaseFuzzyMatchOperateType.md)：按员工类型（操作工 / 职能）模糊查询，防抖 300ms；
- [BaseQueryEmployeeMultiple](./BaseQueryEmployeeMultiple.md)：员工多选，回传 `{ staffCode, staffName }` 对象数组；
- [BaseSearch](./BaseSearch.md)：通用远程搜索下拉，可自定义请求与字段映射。

<script setup lang="ts">
import { ref } from 'vue'

const empCode = ref('')
</script>
