# BaseFuzzyMatchOperateType 员工模糊查询（按员工类型）

远程搜索下拉：按员工类型（操作工 / 职能）与工号、姓名模糊查询在职员工。数据来自适配器 `fuzzyMatchOperateType`。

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

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const empCode = ref('')
</script>

<template>
	<!-- 查询操作工 -->
	<BaseFuzzyMatchOperateType v-model="empCode" :type="1" />

	<!-- 查询职能员工 -->
	<BaseFuzzyMatchOperateType v-model="empCode" :type="2" />
</template>
```

## Props

| 属性名      | 类型                            | 默认值      | 说明                                                   |
| ----------- | ------------------------------- | ----------- | ------------------------------------------------------ |
| type        | `number`                        | `1`         | 员工类型：`1` 操作工；`2` 职能                         |
| modelValue  | `string \| number \| unknown[]` | `undefined` | v-model 绑定值                                         |
| params      | `Record<string, unknown>`       | `{}`        | 固定查询参数，与关键字、`operateType` 合并后传给适配器 |
| placeholder | `string`                        | `'请选择'`  | 占位提示                                               |
| disabled    | `boolean`                       | `false`     | 是否禁用                                               |
| adapter     | `Partial<BaseAdapters>`         | `null`      | 组件级适配器，优先于全局注入                           |

透传属性（`$attrs`）中组件会读取：

- `valueName`（默认 `'psncode'`）：选项值字段名；
- `labelName`（默认 `'psnname'`）：姓名/文本字段名；
- `multiple`：多选模式。

## Events

| 事件名            | 参数               | 说明                                                                 |
| ----------------- | ------------------ | -------------------------------------------------------------------- |
| update:modelValue | `(value: unknown)` | 单选回传工号值；多选回传选中值数组                                   |
| change            | `(value: unknown)` | 单选回传选中项对象（未命中时为 `undefined`）；多选回传选中项对象数组 |

## 数据约定

- 适配器入参：`{ ...params, keyword, operateType: type }`；
- 响应读取：`res.data.employeeWorkListRes`（数组），行字段默认 `psncode` / `psnname`；
- 选项文案：`工号-姓名`，选项值为工号字段值；
- 输入防抖 **300ms**（比 BaseFuzzyMatchEmp 的 1000ms 更短）；
- 查询失败：`ElMessage.error(message || '查询失败')` 并清空选项。

## 适配器注入

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		fuzzyMatchOperateType: (params) => api.fuzzyMatchOperateTypeEmp(params)
	}
})
```

## 注意事项

- 切换 `type` 不会自动清空已选值，切换场景请在页面侧重置 v-model；
- 其余行为（回显、多选、禁用选项）与 [BaseFuzzyMatchEmp](./BaseFuzzyMatchEmp.md) 一致。

<script setup lang="ts">
import { ref } from 'vue'

const operateEmpCode = ref('')
const officeEmpCode = ref('')
</script>
