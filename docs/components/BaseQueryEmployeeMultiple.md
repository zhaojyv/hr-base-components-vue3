# BaseQueryEmployeeMultiple 员工多选

固定多选的远程员工查询组件：输入关键字调用适配器 `queryUser`，选中后通过 `v-model` 回传 `{ staffCode, staffName }` 对象数组。展示值统一为「姓名-工号」文本，选中与回显都通过内部缓存反查，姓名中含 `-` 也不会错位。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseQueryEmployeeMultiple v-model="employees" />
		<div class="demo-tip">已选员工：{{ selectedText }}（输入「张」可查到张三）</div>
	</div>
</ClientOnly>

## 适用场景

- 表单 / 筛选中需要一次选择多名员工（抄送人、参与人、审批人）；
- 提交时需要员工编码 + 姓名（对象数组比纯编码数组更利于展示）；
- 编辑页需要用历史数据回显已选员工；
- 员工数据来自自定义接口（`queryUser`），与 `psncode` 体系不同。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const employees = ref<Array<{ staffCode: string; staffName: string }>>([])
</script>

<template>
	<BaseQueryEmployeeMultiple v-model="employees" @change="handleChange" />
</template>
```

- 组件固定多选、可搜索、远程查询，不支持单选；
- 输入关键字后 300ms 发起请求；选项与标签文案均为 `姓名-工号`；
- `v-model` 是**对象数组**，不是编码数组。

## 进阶用法

### 提交时取编码，回显时回填对象

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getDetail, saveDetail } from '@/api/attendance'

const employees = ref<Array<{ staffCode: string; staffName: string }>>([])

onMounted(async () => {
	const detail = await getDetail()
	// 历史数据直接回填对象数组：缓存未命中时组件按「姓名-工号」自动补齐
	employees.value = detail.staffList
})

async function submit(): Promise<void> {
	await saveDetail({
		staffList: employees.value,
		staffCodes: employees.value.map((item) => item.staffCode)
	})
}
</script>

<template>
	<BaseQueryEmployeeMultiple v-model="employees" />
</template>
```

### 组件级适配器注入

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseAdapters } from 'hr-base-components-vue3'
import { queryEmployee } from '@/api/employee'

const employees = ref<Array<{ staffCode: string; staffName: string }>>([])

const employeeAdapters: Partial<BaseAdapters> = {
	// 入参 { keyword }；返回 { data: [{ staffCode, staffName }] }
	queryUser: (params) => queryEmployee(params)
}
</script>

<template>
	<BaseQueryEmployeeMultiple v-model="employees" :adapter="employeeAdapters" />
</template>
```

### 与组织筛选联动：切换部门后清空已选

```vue
<script setup lang="ts">
import { ref } from 'vue'

const orgCodes = ref<string[]>([])
const employees = ref<Array<{ staffCode: string; staffName: string }>>([])

function handleOrgSubmit(payload: { codes: string[] }): void {
	orgCodes.value = payload.codes
	// 部门变了，已选员工可能不在范围内：置空会同时清空组件选项与缓存
	employees.value = []
}
</script>

<template>
	<div style="display: flex; flex-direction: column; gap: 8px">
		<BaseOrgTree @tree-submit="handleOrgSubmit" />
		<BaseQueryEmployeeMultiple v-model="employees" />
	</div>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `string \| EmployeeOption[] \| { staffCode, staffName }[]` | `undefined` | v-model 绑定值；**必须是 `{ staffCode, staffName }` 对象数组**（非数组值按空处理并清空已选；数组元素不含这两个字段时会生成 `undefined-undefined` 展示值） |
| placeholder | `string` | `'请选择'` | 占位提示 |
| disabled | `boolean` | `false` | 是否禁用 |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

组件固定 `multiple` / `filterable` / `remote` / `reserve-keyword: false`，没有 `multiple`、`valueName` 等开关；其余属性通过 `$attrs` 透传给内部 `el-select`（如 `size`、`popper-class`）。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| change | `(selected: Array<{ staffCode: string; staffName: string }>)` | 选中变化（清空为 `[]`） |
| update:modelValue | `(selected: Array<{ staffCode: string; staffName: string }>)` | 选中变化，与 `change` 同值；`change` 先触发 |

两个事件回传的对象只包含 `staffCode` / `staffName` 两个字段，接口行数据中的其他字段不会带出。

## Slots

无自定义插槽：选项模板固定渲染「姓名-工号」，未开放 `el-option` 插槽与标签插槽。

## 暴露方法

无。组件未定义 `defineExpose`，外部只需通过 `v-model` 与 `change` 交互。

## 适配器与数据约定

```ts
interface BaseAdapters {
	queryUser?: (params: Record<string, unknown>) => Promise<unknown>
}
```

- **入参**：`{ keyword }`（已 `trim`），不支持额外业务参数；
- **响应读取**：`res.data`（数组），行字段需包含 `staffCode` 与 `staffName`，其余字段（含 `disabled`）会保留在选项对象上；
- **展示值 / 选项值**：统一为 `${staffName}-${staffCode}`，仅用于展示与 `el-select` 的选中标识；
- **缓存反查**：搜索结果与回显都会写入内部缓存（`展示值 → { staffCode, staffName }`）；选中变化时按选项值从缓存反查员工信息，**不拆分展示字符串**，因此姓名含 `-` 也不会出现工号 / 姓名错位；
- **未注入适配器**：内部 `getAdapter` 会 `console.warn` 提示缺少 `queryUser`，组件复位 loading 并展示空选项，不请求、不抛错；
- **接口异常**：Promise 拒绝时 `ElMessage.error(message || '查询失败')` 并清空选项（已选值与缓存保留）；适配器**同步抛错**同样按失败处理（`console.error` + 错误提示 + 复位 loading）。

注入方式二选一（组件级优先）：

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		queryUser: (params) => api.queryUser(params)
	}
})
```

## 行为与状态

- **远程搜索**：内部 `el-select` 固定 `filterable` + `remote` + `reserve-keyword: false`，输入触发 `remote-method` 后进入 **300ms 防抖**。
- **空关键字**：`handleSearch` 在关键字为空时直接 `return`——不请求，也**不清空已有选项**、不递增序号（在途请求的响应仍会写入选项）；与模糊查询两个组件的处理不同。
- **并发保护**：每次请求带自增序号，只接受最新一次响应；过期响应的成功 / 失败 / `finally` 全部丢弃。
- **选中回传**：从选中值数组逐个走缓存反查，过滤掉查不到的项后抛出 `change` 与 `update:modelValue`（对象数组）。
- **v-model 回显**：监听 `modelValue`（`deep` + `immediate`）。非空数组在 `nextTick` 中重建选中值（缓存未命中则按 `姓名-工号` 补齐并写入缓存）；空数组 / 非数组会同时清空选中值、**选项列表与缓存**。
- **标签展示**：已选标签显示的就是选中值文本（`姓名-工号`），不依赖当前选项是否仍在列表中；后续搜索结果替换不会影响已选标签。
- **生命周期**：组件卸载时调用防抖的 `cancel()`，避免卸载后回调继续修改组件状态。
- **属性透传**：`$attrs` 挂到内部 `el-select` 上（如 `size`、`popper-class`），根节点仍是 `el-select` 自身。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 清空搜索关键字后下拉为什么还有上次结果？ | 空关键字直接返回：不请求、不清空已有结果，也不丢弃在途响应；下次输入时列表才会被替换 |
| 员工姓名里带 `-` 会错位吗？ | 不会。选中与回显都通过缓存按「姓名-工号」整串反查，不拆分字符串 |
| 提交时想要工号数组怎么办？ | 自行 `employees.map((item) => item.staffCode)`；组件只回传对象数组 |
| 能改成单选吗？ | 不能，组件固定多选（`multiple` 硬编码为 `true`） |
| v-model 直接传工号数组（`string[]`）为什么显示 `undefined-undefined`？ | 回显按元素的 `staffCode` / `staffName` 生成展示值，传字符串数组取不到字段；绑定值必须是对象数组 |
| `change` 里为什么拿不到部门等字段？ | 回传对象由缓存反查生成，只含 `staffCode` / `staffName`；需要更多字段请以接口行为准自行查询 |
| 编辑回显历史数据会丢失姓名吗？ | 不会。回显时按对象中的 `staffCode` / `staffName` 生成展示值并写入缓存，标签正常显示 |
| 重新搜索后已选员工的标签还在吗？ | 在。标签由选中值驱动，与当前选项无关；再次触发 `change` 时也能从缓存反查到员工信息 |
| 接口失败后已选值会丢吗？ | 不会。只清空下拉选项并提示错误，已选值与缓存保留，可继续输入重试 |

## 相关组件

- [BaseFuzzyMatchEmp](./BaseFuzzyMatchEmp.md)：员工单选 / 多选模糊查询，`v-model` 为工号（防抖 1000ms）；
- [BaseFuzzyMatchOperateType](./BaseFuzzyMatchOperateType.md)：按员工类型模糊查询，`v-model` 为工号（防抖 300ms）；
- [BaseOrgTree](./BaseOrgTree.md)：组织架构树，常与人员多选组合成筛选条件。

<script setup lang="ts">
import { computed, ref } from 'vue'

const employees = ref<Array<{ staffCode: string; staffName: string }>>([])

const selectedText = computed(() => employees.value.map((item) => item.staffName).join('、') || '未选择')
</script>
