# BaseTimeRecordCell 打卡时间单元格

列表单元格组件：展示打卡时间段，并按标记追加「缺卡 / 迟到 / 早退」红色状态文字，供日出勤、试工转正等列表复用。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTimeRecordCell :list="recordList" />
		<div class="demo-tip">依次为正常打卡、迟到早退、跨天与上班缺卡（状态文字为红色）</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<BaseTable :columns="columns" :data="list">
	<template #clockTime="{ row }">
		<BaseTimeRecordCell
			:list="row.clockTimeList"
			blue-text
			@click="handleOpenDetail(row)"
		/>
	</template>
</BaseTable>
```

## Props

| 属性名   | 类型               | 默认值  | 说明                                                     |
| -------- | ------------------ | ------- | -------------------------------------------------------- |
| list     | `TimeRecordItem[]` | `[]`    | 打卡时间段数组                                           |
| blueText | `boolean`          | `false` | 是否使用蓝色文字（日出勤页可点击样式，主题色 `#9547ec`） |

`TimeRecordItem` 字段：

| 字段              | 类型      | 说明                           |
| ----------------- | --------- | ------------------------------ |
| startTime         | `string`  | 上班打卡时间                   |
| endTime           | `string`  | 下班打卡时间                   |
| missInCardStatus  | `unknown` | 上班缺卡标记，真值显示「缺卡」 |
| lateStatus        | `unknown` | 迟到标记，真值显示「迟到」     |
| leaveEarlyStatus  | `unknown` | 早退标记，真值显示「早退」     |
| missOutCardStatus | `unknown` | 下班缺卡标记，真值显示「缺卡」 |

## Events

| 事件名 | 参数 | 说明                                                 |
| ------ | ---- | ---------------------------------------------------- |
| click  | 无   | 点击任一时间段行时触发（配合 `blueText` 做详情入口） |

## 渲染规则

- `list` 为空：显示占位符 `-`；
- 每行结构：`[缺卡] 上班时间 [迟到] - [次日] 下班时间 [早退] [缺卡]`；
- 上班 / 下班时间按 `HH:mm` 格式化，缺失时留空；
- 起止日期不同（跨天）时在下班时间前插入「次日」；
- 状态文字为红色（`#eb2d2d`），整个时间段行均可点击。

## 暴露方法

| 方法      | 参数     | 说明                                 |
| --------- | -------- | ------------------------------------ |
| isNextDay | `(item)` | 判断该时间段是否跨天，返回 `boolean` |

## 注意事项

- 状态字段为任意真值即显示对应标记（接口常用 `1` / `true`）；
- 时间串需可被 dayjs 解析，否则格式化为 `Invalid Date`。

<script setup lang="ts">
/** 打卡时间段：正常、迟到/早退、跨天与上班缺卡四种情况 */
const recordList = [
	{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' },
	{ startTime: '2026-12-01 08:32:00', endTime: '2026-12-01 16:40:00', lateStatus: 1, leaveEarlyStatus: 1 },
	{ startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' },
	{ startTime: '', endTime: '2026-12-01 17:00:00', missInCardStatus: 1 }
]
</script>
