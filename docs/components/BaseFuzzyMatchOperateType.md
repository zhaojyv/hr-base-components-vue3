# BaseFuzzyMatchOperateType 员工模糊查询（按员工类型）

远程搜索下拉：按员工类型（操作工 / 职能）+ 工号、姓名模糊查询在职员工，查询时会把 `type` 作为 `operateType` 传给接口。数据来自适配器 `fuzzyMatchOperateType`，输入防抖 300ms。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseFuzzyMatchOperateType
					v-model="operateEmpCode"
					:type="1"
					placeholder="操作工：输入姓名关键字"
				/>
			</div>
			<div class="demo-col">
				<BaseFuzzyMatchOperateType
					v-model="officeEmpCode"
					:type="2"
					placeholder="职能：输入姓名关键字"
				/>
			</div>
		</div>
		<div class="demo-tip">操作工选中：{{ operateEmpCode || '未选择' }}；职能选中：{{ officeEmpCode || '未选择' }}</div>
	</div>
</ClientOnly>

## 适用场景

- 查询范围限定为操作工或职能员工（例如排班选人、考勤异常处理人）；
- 同一页面同时需要两类员工的两个选择器；
- 接口需要 `operateType` 区分人群，且按姓名 / 工号模糊匹配；
- 需要较短防抖（300ms）以提升输入响应速度。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const operateEmpCode = ref('')
const officeEmpCode = ref('')
</script>

<template>
	<!-- 查操作工 -->
	<BaseFuzzyMatchOperateType v-model="operateEmpCode" :type="1" />

	<!-- 查职能员工 -->
	<BaseFuzzyMatchOperateType v-model="officeEmpCode" :type="2" />
</template>
```

- `type` 只影响查询参数 `operateType`，不会做本地过滤；
- 输入关键字后 300ms 内无新输入才发起请求，下拉内展示 loading；
- 选项文案为 `工号-姓名`，`v-model` 只存工号。

## 进阶用法

### 员工类型切换：主动清空已选值

切换 `type` 不会自动清空已选值、也不会自动重新请求，需要在页面侧处理：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const type = ref(1)
const empCode = ref('')

function handleTypeChange(): void {
	// 类型变了，原工号可能不属于新类型，必须先清空
	empCode.value = ''
}
</script>

<template>
	<div style="display: flex; gap: 8px">
		<el-radio-group v-model="type" @change="handleTypeChange">
			<el-radio :value="1">操作工</el-radio>
			<el-radio :value="2">职能</el-radio>
		</el-radio-group>
		<BaseFuzzyMatchOperateType v-model="empCode" :type="type" />
	</div>
</template>
```

### 单选：change 取整行 + 多选

`change` 单选回传命中的整行选项对象，多选回传选项对象数组：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const empCode = ref('')
const empName = ref('')
const empCodes = ref<string[]>([])

function handleSingle(row?: { psncode?: string; psnname?: string }): void {
	empName.value = row?.psnname || ''
}

function handleMultiple(rows: Array<Record<string, unknown>>): void {
	console.log(rows.map((row) => row.psncode))
}
</script>

<template>
	<div style="display: flex; flex-direction: column; gap: 8px">
		<BaseFuzzyMatchOperateType v-model="empCode" :type="1" @change="handleSingle" />
		<BaseFuzzyMatchOperateType
			v-model="empCodes"
			:type="2"
			multiple
			collapse-tags
			collapse-tags-tooltip
			@change="handleMultiple"
		/>
	</div>
</template>
```

### 组件级适配器注入（覆盖全局数据源）

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { BaseAdapters } from 'hr-base-components-vue3'
import { searchOperateEmployee } from '@/api/employee'

const empCode = ref('')

const operateAdapters: Partial<BaseAdapters> = {
	// 入参为 { ...params, keyword, operateType }，返回值需为 { data: { employeeWorkListRes } }
	fuzzyMatchOperateType: (params) => searchOperateEmployee(params)
}
</script>

<template>
	<BaseFuzzyMatchOperateType v-model="empCode" :type="1" :adapter="operateAdapters" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| type | `number` | `1` | 员工类型：`1` 操作工、`2` 职能；原样作为 `operateType` 传给适配器（无取值校验） |
| modelValue | `string \| number \| unknown[]` | `undefined` | v-model 绑定值：单选为工号，多选为工号数组 |
| params | `Record<string, unknown>` | `{}` | 固定查询参数；合并时 `keyword` 与 `operateType` 会覆盖 `params` 中的同名字段 |
| placeholder | `string` | `'请选择'` | 占位提示 |
| disabled | `boolean` | `false` | 是否禁用 |
| multiple | `boolean` | `false` | 是否多选 |
| valueName | `string` | `'psncode'` | 选项值字段名（同时作为选项文案的前半段） |
| labelName | `string` | `'psnname'` | 姓名 / 文本字段名（选项文案的后半段） |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

组件设置 `inheritAttrs: false` 并把 `$attrs` 透传给内部 `el-select`，`size`、`collapse-tags`、`popper-class` 等可直接写在组件上。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(value: unknown)` | 单选回传工号值（清空回传空值，Element Plus 2.14 为 `undefined`），多选回传选中值数组（清空为 `[]`） |
| change | `(value: unknown)` | 单选回传命中的整行选项对象（清空或未命中时为 `undefined`）；多选回传选项对象数组 |

单选 `change` 的对象是「接口行数据 + 计算出的 `name`」的合并结果；两个事件都是先 `update:modelValue`、后 `change`。

## Slots

无自定义插槽：选项模板固定渲染计算出的 `name`（`工号-姓名`），`el-option` 的默认插槽未对外开放。

## 暴露方法

无。组件未定义 `defineExpose`，外部只需通过 `v-model` 与 `change` 交互。

## 适配器与数据约定

```ts
interface BaseAdapters {
	fuzzyMatchOperateType?: (params: Record<string, unknown>) => Promise<unknown>
}
```

- **入参**：`{ ...params, keyword, operateType: type }`，`keyword` 为输入关键字（已 `trim`）；`operateType` 与 `keyword` 固定覆盖 `params` 中的同名字段；
- **响应读取**：`res.data.employeeWorkListRes`（数组），缺失时按空数组处理；
- **行字段**：值字段 `valueName`（默认 `psncode`）、文本字段 `labelName`（默认 `psnname`），其余字段（含 `disabled`）原样保留在选项对象中；
- **选项文案**：`[值字段, 文本字段]` 以 `-` 拼接，任一侧为 `undefined` / `null` / 空串时跳过；
- **未注入适配器**：内部 `getAdapter` 会 `console.warn` 提示缺少 `fuzzyMatchOperateType`，组件复位 loading 并展示空选项，不请求、不抛错；
- **接口异常**：Promise 拒绝时 `ElMessage.error(message || '查询失败')` 并清空选项；适配器**同步抛错**同样按失败处理。

注入方式二选一（组件级优先）：

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		fuzzyMatchOperateType: (params) => api.fuzzyMatchOperateTypeEmp(params)
	}
})
```

## 行为与状态

- **防抖 300ms**：比 [BaseFuzzyMatchEmp](./BaseFuzzyMatchEmp.md)（1000ms）更短，输入停止 300ms 即请求；其余搜索链路一致。
- **远程搜索**：内部 `el-select` 固定 `filterable` + `remote` + `reserve-keyword: false`。
- **空关键字**：防抖结束后关键字为空则立即清空选项、复位 loading，并递增请求序号丢弃在途响应。
- **并发保护**：只接受最新一次请求的响应，过期响应的成功 / 失败 / `finally` 全部丢弃。
- **类型切换**：`type` 变化只影响后续请求参数，不会清空已选值、不会自动重新查询，也不会丢弃当前选项；原工号可能不属于新类型，请页面侧重置（见「进阶用法」）。
- **选中回传**：单选按 `valueName` 在当前选项中 `find`，命中回传整行对象；多选按选中值数组 `filter` 当前选项。
- **回显**：监听 `modelValue`（`deep` + `immediate`）写回内部选中值；选项中无对应项时只显示原始工号。
- **清空按钮**：内部 `el-select` 固定 `clearable`，点击清除会回传空值并触发 `change`（单选为 `undefined`，多选为 `[]`），不会清空下拉选项。
- **生命周期**：组件卸载时调用防抖的 `cancel()`，避免卸载后回调继续修改组件状态。
- **属性透传**：`$attrs` 全部挂到内部 `el-select` 上，根节点仍是 `el-select` 自身。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 切换 `type` 为什么不自动重新查询？ | 组件只把 `type` 带进下一次请求；切换后需要用户重新输入，或页面侧重置 v-model 后由用户再次搜索 |
| 切换 `type` 后已选工号还能用吗？ | 不会被清空，但可能属于另一种员工类型，建议在 `type` 变化时主动清空 v-model |
| 为什么 300ms 就请求，而另一个员工组件要 1 秒？ | 本组件防抖 300ms，[BaseFuzzyMatchEmp](./BaseFuzzyMatchEmp.md) 为 1000ms |
| `params` 里也传了 `operateType` 会怎样？ | 会被 `type` 覆盖（合并顺序为 `params` → `keyword` → `operateType`） |
| 编辑回显为什么只显示工号？ | 标签文案来自下拉选项，未搜索时选项为空；需要姓名请用 `change` 保存整行数据自行展示 |
| 多选 `change` 回传的数组为什么少了几个？ | 只从当前下拉选项中匹配；切换搜索后旧选项被替换，历史选中项不在其中 |
| 清空输入框会发生什么？ | 防抖结束时清空选项与 loading，并丢弃在途响应；已选中的值不会被自动清空 |
| 没注入 `fuzzyMatchOperateType` 会怎样？ | 控制台警告，输入关键字也不会有选项，loading 正常复位 |
| 接口报错后还能重试吗？ | 能。失败会提示并清空选项，再次输入即可重新查询 |

## 相关组件

- [BaseFuzzyMatchEmp](./BaseFuzzyMatchEmp.md)：不区分员工类型的员工模糊查询（防抖 1000ms）；
- [BaseQueryEmployeeMultiple](./BaseQueryEmployeeMultiple.md)：员工多选，回传 `{ staffCode, staffName }` 对象数组；
- [BaseSearch](./BaseSearch.md)：通用远程搜索下拉，可自定义请求与字段映射。

<script setup lang="ts">
import { ref } from 'vue'

const operateEmpCode = ref('')
const officeEmpCode = ref('')
</script>
