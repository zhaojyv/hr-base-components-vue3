# BaseShiftTimeCell 排班班次单元格

列表单元格组件：展示班次时间段（`HH:mm - 次日? HH:mm`），供日出勤、试工转正等列表复用。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseShiftTimeCell :list="shiftTimeList" />
		<div class="demo-tip">依次为普通班次、跨天班次（22:00 - 次日 06:00）与起止时间缺失（显示占位 -）</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<!-- 用于 BaseTable 列插槽 -->
<BaseTable :columns="columns" :data="list">
	<template #shiftTime="{ row }">
		<BaseShiftTimeCell :list="row.shiftTimeList" />
	</template>
</BaseTable>
```

```ts
const columns = [{ label: '班次时间', prop: 'shiftTime', slot: true }]
```

## Props

| 属性名 | 类型                                                                 | 默认值 | 说明           |
| ------ | -------------------------------------------------------------------- | ------ | -------------- |
| list   | `{ startTime?: string; endTime?: string; [key: string]: unknown }[]` | `[]`   | 班次时间段数组 |

## 渲染规则

- `list` 为空：显示占位符 `-`；
- 每个时间段渲染一行：`开始时间 - 结束时间`，时间按 `HH:mm` 格式化；
- 起止时间缺失时该项显示 `-`；
- 起止日期不同（跨天）时在结束时间前插入「次日」，如 `22:00 - 次日 06:00`；
- 多时间段（如两段班）逐行展示。

## 暴露方法

通过 `ref` 可调用（与旧版方法名保持一致）：

| 方法      | 参数     | 说明                                 |
| --------- | -------- | ------------------------------------ |
| isNextDay | `(item)` | 判断该时间段是否跨天，返回 `boolean` |

## 注意事项

- 时间段可直接传接口原始对象，未使用的字段原样忽略；
- 时间为空串 / `null` 时按缺失处理，不做非法日期兜底，请确保传入可被 dayjs 解析的时间串。

<script setup lang="ts">
/** 班次时间段：普通、跨天与起止时间缺失三种情况 */
const shiftTimeList = [
	{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' },
	{ startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' },
	{ startTime: '', endTime: '' }
]
</script>
