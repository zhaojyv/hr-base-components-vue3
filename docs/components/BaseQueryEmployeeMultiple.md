# BaseQueryEmployeeMultiple 员工多选

固定多选的远程员工查询组件：输入关键字调用适配器 `queryUser`，选中后回传 `{ staffCode, staffName }` 对象数组。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseQueryEmployeeMultiple v-model="employees" />
		<div class="demo-tip">已选员工：{{ selectedText }}（输入「张」可查到张三）</div>
	</div>
</ClientOnly>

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

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `string \| EmployeeOption[] \| { staffCode, staffName }[]` | `undefined` | v-model 绑定值，回传对象数组 |
| placeholder | `string` | `'请选择'` | 占位提示 |
| disabled | `boolean` | `false` | 是否禁用 |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

## Events

| 事件名            | 参数                                                     | 说明                                  |
| ----------------- | -------------------------------------------------------- | ------------------------------------- |
| update:modelValue | `(selected: { staffCode: string; staffName: string }[])` | 选中变化                              |
| change            | `(selected: { staffCode: string; staffName: string }[])` | 选中变化（与 update:modelValue 同值） |

## 数据约定

- 适配器入参：`{ keyword }`；
- 响应读取：`res.data`（数组），行字段为 `staffCode` / `staffName`；
- 选项文案与值均为 `姓名-工号`（`staffName-staffCode`）；
- 输入防抖 **300ms**，关键字为空不发请求；
- 查询失败：`ElMessage.error(message || '查询失败')` 并清空选项。

## 适配器注入

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		queryUser: (params) => api.queryUser(params)
	}
})
```

## 注意事项

- v-model 回传的是对象数组而非编码数组，提交时自行 `map` 取 `staffCode`；
- 回显：传入对象数组后组件按 `姓名-工号` 重建展示值；清空 v-model 会同时清空选项缓存；
- 已知限制：内部按第一个 `-` 拆分工号与姓名，若员工姓名本身包含 `-`，回传的 `staffCode` 可能解析错位；
- 组件固定开启 `filterable` 与远程搜索，不支持单选。

<script setup lang="ts">
import { computed, ref } from 'vue'

const employees = ref<Array<{ staffCode: string; staffName: string }>>([])

const selectedText = computed(() => employees.value.map((item) => item.staffName).join('、') || '未选择')
</script>
