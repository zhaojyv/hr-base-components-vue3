# BaseFuzzyMatchEmp 员工模糊查询

远程搜索下拉：按工号、姓名模糊查询在职员工。数据来自适配器 `fuzzyMatch`，未注入时打印警告并展示空选项。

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

多选（通过透传属性开启）：

```vue
<BaseFuzzyMatchEmp v-model="empCodes" multiple />
```

## Props

| 属性名      | 类型                            | 默认值               | 说明                                        |
| ----------- | ------------------------------- | -------------------- | ------------------------------------------- |
| modelValue  | `string \| number \| unknown[]` | `undefined`          | v-model 绑定值                              |
| params      | `Record<string, unknown>`       | `{}`                 | 固定查询参数，与 `keyword` 合并后传给适配器 |
| placeholder | `string`                        | `'请输入姓名或工号'` | 占位提示                                    |
| disabled    | `boolean`                       | `false`              | 是否禁用                                    |
| adapter     | `Partial<BaseAdapters>`         | `null`               | 组件级适配器，优先于全局注入                |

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

- 适配器入参：`{ ...params, keyword }`（keyword 已 trim）；
- 响应读取：`res.data.employeeWorkListRes`（数组）；
- 选项文案：`工号-姓名`（`item[valueName] + '-' + item[labelName]`），选项值为工号字段值；
- 输入防抖 **1000ms**；清空关键字会立即清空选项并丢弃在途响应；
- 查询失败：`ElMessage.error(message || '查询失败')` 并清空选项。

## 适配器注入

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		fuzzyMatch: (params) => api.fuzzyMatchEmp(params)
	}
})
```

或在组件上用 `:adapter="{ fuzzyMatch: (params) => api.searchEmp(params) }"` 单独覆盖。

## 注意事项

- 选中值只存工号（`update:modelValue`），编辑回显时若选项中无对应项，下拉框只显示原始工号值，不会自动拼出「工号-姓名」文案；
- 选项行上的 `disabled` 字段可禁用该员工；
- 输入超过 1000ms 无变化才发请求，连续输入期间不会请求接口。

<script setup lang="ts">
import { ref } from 'vue'

const empCode = ref('')
</script>
