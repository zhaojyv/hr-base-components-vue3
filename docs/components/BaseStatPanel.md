# BaseStatPanel 统计面板

顶部统计面板：传入统计接口 `api`、查询参数 `params` 与统计项定义 `items`，组件内完成取数、竞态防护、数值格式化与展示；在查询 / 重置 / 下钻等时机通过 `ref.refresh()` 刷新。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseStatPanel
			ref="panelRef"
			:api="mockStatApi"
			:params="{ month: '2026-12' }"
			:items="statItems"
		/>
		<div class="demo-tip">挂载后调用 refresh() 取数：总人数 128、达标率 93.75%、异常人数 7</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const panelRef = ref()
const params = ref({ month: '2026-12' })
const items = [
	{ title: '总人数', field: 'totalCount' },
	{ title: '达标率', field: 'passRate', suffix: '%' },
	{ title: '异常人数', field: 'abnormalCount', danger: true }
]
</script>

<template>
	<BaseStatPanel ref="panelRef" :api="api.queryTotal" :params="params" :items="items" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| api | `(params) => Promise<{ status?, message?, data? }>` | —（必填） | 统计接口，约定 `status === 0` 为成功 |
| params | `Record<string, unknown>` | `{}` | 查询参数（与列表查询同源） |
| items | `StatPanelItem[]` | `[]` | 统计项定义，见下表 |
| color | `string \| ((ctx) => string)` | `undefined` | 统一颜色：同时作为数字与文字颜色的兜底 |
| valueColor | `string \| ((ctx) => string)` | `undefined` | 全局数字颜色：作用于所有统计项，优先于 color |
| titleColor | `string \| ((ctx) => string)` | `undefined` | 全局文字（标题）颜色：作用于所有统计项，优先于 color |

`items` 单项结构：

| 字段       | 类型                          | 说明                                   |
| ---------- | ----------------------------- | -------------------------------------- |
| title      | `string`                      | 展示名称                               |
| field      | `string`                      | 取数字段（对齐接口返回数据）           |
| suffix     | `string`                      | 数值后缀（如 `%`）；数值为空时不展示   |
| danger     | `boolean`                     | 按红色（异常）样式展示                 |
| valueColor | `string \| ((ctx) => string)` | 该统计项数字颜色（优先级最高）         |
| titleColor | `string \| ((ctx) => string)` | 该统计项文字（标题）颜色（优先级最高） |

## 颜色配置

颜色支持两种形式：

- 字符串：直接作为 CSS 颜色，如 `'#f56c6c'`、`'green'`；
- 函数：按上下文返回颜色字符串，入参为 `{ value, item, data }`（原始值、统计项定义、当前统计接口数据）。

```vue
<script setup lang="ts">
const items = [
	{ title: '总人数', field: 'totalCount', valueColor: '#409eff', titleColor: '#606266' },
	{
		title: '异常人数',
		field: 'abnormalCount',
		// 函数按数值动态取色
		valueColor: ({ value }) => (Number(value) > 0 ? '#f56c6c' : '#67c23a')
	}
]

// 统一颜色：数字与文字都使用同一颜色
const unifiedColor = '#303133'
// 也可分开统一：数字蓝色、文字灰色
const valueColor = '#409eff'
const titleColor = '#909399'
</script>

<template>
	<BaseStatPanel :api="api.queryTotal" :params="params" :items="items" :color="unifiedColor" />
	<BaseStatPanel
		:api="api.queryTotal"
		:params="params"
		:items="items"
		:value-color="valueColor"
		:title-color="titleColor"
	/>
</template>
```

颜色优先级（从高到低）：

1. 单项 `valueColor` / `titleColor`；
2. 组件级 `valueColor` / `titleColor`；
3. 组件级统一 `color`；
4. 默认：数字为 `#303133`（`danger` 项为 `#f56c6c`），文字沿用 Element Plus 默认样式。

函数返回空串或执行异常时按下一优先级继续回退，不会中断渲染。

## 暴露方法

| 方法    | 说明                                                     |
| ------- | -------------------------------------------------------- |
| refresh | 按当前 `params` 重新请求统计数据；连续调用会丢弃过期响应 |

## 注意事项

- 数值格式化：整数原样展示、小数保留两位、空值显示 `-`；空值时后缀一并隐藏（避免「- %」）；
- 接口失败（`status !== 0` 或请求异常）由组件内 `ElMessage` 提示；
- 组件挂载后不会自动请求，请在首次查询时机调用 `refresh()`。

<script setup lang="ts">
import { ref, watch } from 'vue'
import { mockStatApi } from '../.vitepress/theme/mock'

/** 统计项：suffix 后缀、danger 异常色、valueColor / titleColor 单项颜色 */
const statItems = [
	{ title: '总人数', field: 'totalCount', valueColor: '#409eff' },
	{ title: '达标率', field: 'passRate', suffix: '%', titleColor: '#909399' },
	{ title: '异常人数', field: 'abnormalCount', danger: true }
]

const panelRef = ref()

// 组件挂载后不会自动请求：ClientOnly 内组件渲染完成（ref 赋值）后调用 refresh() 完成首次取数
watch(panelRef, (instance) => {
	instance?.refresh()
})
</script>
