# BaseUnitSearch 单位选择

单位下拉选择：对外只暴露业务主键 `unitPk`（`v-model:unitPk`），选中名称由组件内部维护用于回显；默认一次性查询全部单位并本地过滤，`isFuzzySearch` 开启后走远程模糊搜索。数据通过适配器 `searchUnit` 注入，不直接依赖项目接口。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseUnitSearch v-model:unit-pk="unitPk" placeholder="请选择单位（演示数据：杭州 / 上海 / 北京转运中心）" />
		<div class="demo-tip">当前单位主键：{{ unitPk || '（未选择）' }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/base'

const unitPk = ref('')
</script>

<template>
	<BaseUnitSearch
		v-model:unit-pk="unitPk"
		placeholder="请输入单位名称"
		:adapter="{ searchUnit: (keyword) => api.searchUnit(keyword) }"
	/>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| unitPk | `string` | `''` | v-model 绑定值：单位链路编号 |
| placeholder | `string` | `'请输入单位名称'` | 占位提示 |
| isFuzzySearch | `boolean` | `false` | 是否启用远程模糊搜索；`false` 时一次性查询全部单位后本地过滤 |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局配置 |

## Events

| 事件名        | 参数              | 说明                                    |
| ------------- | ----------------- | --------------------------------------- |
| update:unitPk | `(value: string)` | 选中 / 清空单位时回传主键；清空回传空串 |

## 适配器约定（searchUnit）

```ts
searchUnit?: (keyword: string) => Promise<{
	status?: number
	message?: string
	data?: Array<{ unitPk: string; unitName: string }>
}>
```

- 全量查询与远程搜索都走该适配器（关键字为空串表示查全部）；
- 未注入适配器时组件警告并保持空列表；
- 全量结果在模块级缓存，多个实例 / 多 Tab 复用同一次请求；远程搜索结果不写缓存，并用请求序号丢弃过期响应；
- 远程搜索防抖 **300ms**，组件卸载时清理。

## 注意事项

- 父级重置 `unitPk` 为空时，组件会自动恢复全量选项并清除回显名称；
- 远程结果中不含当前选中项时，组件用内部记录的名称补充回显，避免只显示编码；
- 全量单位在模块级缓存：同一会话内多实例复用（减少重复请求）；切换用户 / 组织等数据权限变化的场景需刷新页面，组件暂无缓存失效入口。

<script setup lang="ts">
import { ref } from 'vue'

const unitPk = ref('')
</script>
