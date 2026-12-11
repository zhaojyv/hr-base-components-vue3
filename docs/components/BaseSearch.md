# BaseSearch 远程搜索下拉

基于 `el-select` 的远程搜索下拉：输入关键字后按防抖调用 `api` 取选项，内置加载态、过期响应丢弃与卸载清理。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseSearch v-model="empCode" :api="mockSearchApi" search-key="keyword" placeholder="输入关键字搜索（如 张）" />
		<div class="demo-tip">当前选中：{{ empCode || '（未选择）' }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/base'

const empCode = ref('')
</script>

<template>
	<BaseSearch
		v-model="empCode"
		:api="api.searchEmp"
		search-key="keyword"
		:params="{ companyId: 1 }"
		placeholder="请输入工号搜索"
	/>
</template>
```

接口返回的行字段不是 `value` / `label` 时，用 `value-name` / `label-name` 覆盖：

```vue
<BaseSearch v-model="value" :api="api.search" value-name="code" label-name="name" />
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| api | `(params: Record<string, unknown>) => Promise<unknown>` | — | **必填**，远程搜索接口 |
| modelValue | `string \| number \| array \| null \| undefined` | `undefined` | v-model 绑定值 |
| searchKey | `string` | `''` | 关键字参数名；为空时不向接口传关键字键 |
| keyName | `string` | `''` | 声明但未参与逻辑，兼容保留 |
| params | `Record<string, unknown>` | `{}` | 固定查询参数，与关键字、分页参数合并后传给接口 |
| placeholder | `string` | `'请选择'` | 占位提示 |

透传属性（`$attrs`）中组件会读取：

- `valueName`（默认 `'value'`）：选项值字段名；
- `labelName`（默认 `'label'`）：选项文本字段名；
- `multiple`：多选模式；
- `disabled` 等其他属性透传给 `el-select`。

## Events

| 事件名            | 参数               | 说明                                                                       |
| ----------------- | ------------------ | -------------------------------------------------------------------------- |
| update:modelValue | `(value: unknown)` | 单选回传选项 `valueName` 字段值；多选回传选中项**对象数组**                |
| change            | `(value: unknown)` | 单选回传选中项对象（清空或未命中时为 `undefined`）；多选回传选中项对象数组 |

## 请求约定

- 输入防抖 **500ms**，关键字为空串时不发请求；
- 请求参数：`{ ...params, page: 1, rows: 10000, [searchKey]: keyword }`；
- 响应读取 `res.contents`；接口直接返回数组数据时兼容读取 `res.data`；
- 快速输入时按请求序号丢弃过期响应；组件卸载时清理未执行的防抖定时器；
- 请求失败：`ElMessage.error(message || '查询失败')` 并清空选项。

## 注意事项

- 清空选择时单选 `change` 收到 `undefined`、`update:modelValue` 收到空串，请按需处理；
- 多选模式的 v-model 回传对象数组（不是值数组），与单选语义不同；
- 编辑回显依赖选项数据：组件不缓存历史选项，回显时建议通过 `params` 或默认选中值保证能命中。

<script setup lang="ts">
import { ref } from 'vue'
import { mockSearchApi } from '../.vitepress/theme/mock'

const empCode = ref('')
</script>
