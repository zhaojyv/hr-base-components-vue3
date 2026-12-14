# BaseShiftTimeCell 排班班次单元格

列表单元格组件：把班次时间段渲染为 `HH:mm - [次日] HH:mm`，多段班次逐行展示，供日出勤、试工转正等列表复用。纯展示，无状态、无请求。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseShiftTimeCell :list="shiftTimeList" />
		<div class="demo-tip">依次为普通班次、跨天班次（22:00 - 次日 06:00）与起止时间缺失（显示占位 -）</div>
	</div>
</ClientOnly>

## 适用场景

- 出勤 / 排班列表中展示「应出勤」班次时间段；
- 一行数据有多个班次（两段班、多段排班）需要逐行展示；
- 需要与打卡时间（[BaseTimeRecordCell](./BaseTimeRecordCell.md)）并排对照「应出勤 vs 实际打卡」。

## 基础用法

```vue
<!-- 用于 BaseTable 列插槽（插槽名 = 列配置的 prop） -->
<BaseTable :columns="columns" :data="list">
	<template #shiftTime="{ row }">
		<BaseShiftTimeCell :list="row.shiftTimeList" />
	</template>
</BaseTable>
```

```ts
const columns = [{ label: '班次时间', prop: 'shiftTime', slot: true }]
```

```ts
// 单个时间段的最小数据
const shiftTimeList = [{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' }]
```

## 进阶用法

### 1. 多段班次（两段班）

<ClientOnly>
	<div class="demo-block">
		<BaseShiftTimeCell :list="multiSegmentList" />
		<div style="margin-top: 8px">
			<el-button @click="toggleSegment">{{ segmentTwo ? '切换为一段班' : '切换为两段班' }}</el-button>
		</div>
		<div class="demo-tip">当前{{ segmentTwo ? '两段班（渲染 2 行）' : '一段班（渲染 1 行）' }}，list 每项渲染一行</div>
	</div>
</ClientOnly>

`list` 每项渲染一行，两段班就传两条：

```vue
<BaseShiftTimeCell
	:list="[
		{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 12:00:00' },
		{ startTime: '2026-12-01 13:00:00', endTime: '2026-12-01 17:00:00' }
	]"
/>
<!-- 渲染为两行：08:00 - 12:00 / 13:00 - 17:00 -->
```

### 2. 跨天班次（次日）

<ClientOnly>
	<div class="demo-block">
		<BaseShiftTimeCell :list="crossDayList" />
		<div style="margin-top: 8px">
			<el-button @click="toggleCrossMonth">切换为{{ crossMonth ? '同月' : '跨月' }}跨天</el-button>
		</div>
		<div class="demo-tip">{{ crossDayTip }}</div>
	</div>
</ClientOnly>

起止时间带**完整日期**时，跨天会在结束时间前插入「次日」：

```vue
<!-- 渲染为：22:00 - 次日 06:00 -->
<BaseShiftTimeCell :list="[{ startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' }]" />
<!-- 跨月同样识别：2026-12-31 22:00:00 → 2027-01-01 06:00:00 -->
```

### 3. 与应出勤 / 打卡并排展示

<ClientOnly>
	<div class="demo-block">
		<el-table :data="attendanceRows" border size="small">
			<el-table-column prop="staffName" label="姓名" width="80" />
			<el-table-column label="应出勤" width="200">
				<template #default="{ row }">
					<BaseShiftTimeCell :list="row.shiftTimeList" />
				</template>
			</el-table-column>
			<el-table-column label="实际打卡" width="220">
				<template #default="{ row }">
					<BaseTimeRecordCell
						:list="row.clockTimeList"
						blue-text
						@click="openClockDetail(row)"
					/>
				</template>
			</el-table-column>
		</el-table>
		<div class="demo-tip">{{ clockDetailTip }}</div>
	</div>
</ClientOnly>

```vue
<el-table-column label="应出勤" width="200">
	<template #default="{ row }">
		<BaseShiftTimeCell :list="row.shiftTimeList" />
	</template>
</el-table-column>
<el-table-column label="实际打卡" width="220">
	<template #default="{ row }">
		<BaseTimeRecordCell
			:list="row.clockTimeList"
			blue-text
			@click="openClockDetail(row)"
		/>
	</template>
</el-table-column>
```

> 后端若返回 JSON 字符串（如 `'[{"startTime":...}]'`），请先在页面 `JSON.parse` 并容错为数组，再传给 `list`；组件只接受数组。

## Props

| 属性名 | 类型                                                                 | 默认值 | 说明                     |
| ------ | -------------------------------------------------------------------- | ------ | ------------------------ |
| list   | `{ startTime?: string; endTime?: string; [key: string]: unknown }[]` | `[]`   | 班次时间段数组，每项一行 |

其余属性（`class`、`style` 等）落在组件根节点 `div` 上；`list` 项里未被使用的字段原样忽略。

## Events

无。

## Slots

无。

## 暴露方法

通过模板 `ref` 获取实例（方法名与 Vue 2 版本保持一致）：

| 方法      | 参数     | 说明                                 |
| --------- | -------- | ------------------------------------ |
| isNextDay | `(item)` | 判断该时间段是否跨天，返回 `boolean` |

## 行为与状态

**渲染规则**：

- `list` 为空（或 `null` / `undefined`）→ 单元格显示占位符 `-`；
- 每项一行，结构为 `开始 - [次日] 结束`，例如 `08:00 - 17:00`、`22:00 - 次日 06:00`；
- 时间统一按 `HH:mm` 格式化（`dayjs(value).format('HH:mm')`）；
- 起止时间任一缺失时，该位置渲染 `-`（如仅缺结束时间显示 `08:00 - -`）；
- 非法日期兜底：无法被 dayjs 解析的时间串同样渲染 `-`，不会出现 `Invalid Date`。

**跨天判定**（共享 `src/utils/timeRange.ts` 的 `isNextDay`，与 [BaseTimeRecordCell](./BaseTimeRecordCell.md) 完全一致）：

| 输入                                          | 结果    | 说明                               |
| --------------------------------------------- | ------- | ---------------------------------- |
| `2026-12-01 22:00:00` → `2026-12-02 06:00:00` | `true`  | 日期不同即跨天（含跨月、跨年）     |
| `2026-12-01 08:00:00` → `2026-12-01 17:00:00` | `false` | 同一天                             |
| `22:00` → `06:00`（纯时分）                   | `false` | 缺少日期信息，**不会**显示「次日」 |
| 任一端为空串 / `null`                         | `false` | 缺失时间视为非跨天                 |
| 非法时间串（如 `'abc'`）                      | `false` | `dayjs` 解析失败直接返回 `false`   |

> 这一点与 [BaseShiftSelect](./BaseShiftSelect.md) 的文案拼接不同：那里对纯 `HH:mm` 会用字符串比较兜底判断跨天，本组件与 `BaseTimeRecordCell` 只依赖完整日期串。

**判定依据**：`!start.isSame(end, 'day')`，因此「同一天但结束早于开始」不会被识别为次日（例如 `2026-12-01 08:00:00` → `2026-12-01 07:00:00` 仍按当天渲染）。

## 常见问题（FAQ）

| 问题                                      | 结论                                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| 为什么纯 `HH:mm` 不显示「次日」？         | 跨天判定需要完整日期，纯时分缺少日期信息，组件不做字符串兜底           |
| 后端只给 `HH:mm` 又要显示「次日」怎么办？ | 在页面拼上日期后传入（如 `${row.date} ${item.startTime}`），保证可解析 |
| 没有班次时显示什么？                      | 单元格显示 `-`                                                         |
| 起止时间缺失会显示空白吗？                | 缺失的位置显示 `-`，不会留空                                           |
| 多段班次怎么展示？                        | `list` 传多条，逐行渲染                                                |
| 能否自定义渲染（加图标 / tooltip）？      | 组件无插槽；需要自定义时在列插槽里自行拼接，或只把 `list` 当数据源使用 |
| 时间会被转成别的时区吗？                  | 不会，`dayjs` 直接格式化传入字符串，仅取时分                           |

## 相关组件

- [BaseTimeRecordCell](./BaseTimeRecordCell.md)：实际打卡时间单元格（缺卡 / 迟到 / 早退标记）；
- [BaseShiftSelect](./BaseShiftSelect.md)：班次下拉选择（选项内展示同样的打卡时间段）；
- [BaseTable](./BaseTable.md)：承载本组件的列表组件；
- [BaseDetail](./BaseDetail.md)：详情页需要展示班次时间段时用同名插槽。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 班次时间段：普通、跨天与起止时间缺失三种情况 */
const shiftTimeList = [
	{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' },
	{ startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' },
	{ startTime: '', endTime: '' }
]

/** 多段班次（两段班）演示 */
const segmentTwo = ref(true)
const morningSegment = { startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 12:00:00' }
const afternoonSegment = { startTime: '2026-12-01 13:00:00', endTime: '2026-12-01 17:00:00' }
const multiSegmentList = computed(() => (segmentTwo.value ? [morningSegment, afternoonSegment] : [morningSegment]))

function toggleSegment(): void {
	segmentTwo.value = !segmentTwo.value
}

/** 跨天班次（次日）演示：完整日期跨天 + 纯时分对照 */
const crossMonth = ref(false)
const crossDayList = computed(() => [
	crossMonth.value
		? { startTime: '2026-12-31 22:00:00', endTime: '2027-01-01 06:00:00' }
		: { startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' },
	{ startTime: '22:00', endTime: '06:00' }
])
const crossDayTip = computed(
	() =>
		`第一行${crossMonth.value ? '跨月' : '同月'}跨天（显示「次日」）；第二行为纯时分，缺少日期信息不追加「次日」`
)

function toggleCrossMonth(): void {
	crossMonth.value = !crossMonth.value
}

/** 与应出勤 / 打卡并排展示演示：行数据为页面局部 mock */
const attendanceRows = [
	{
		staffName: '张三',
		shiftTimeList: [{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' }],
		clockTimeList: [{ startTime: '2026-12-01 07:58:00', endTime: '2026-12-01 17:05:00' }]
	},
	{
		staffName: '李四',
		shiftTimeList: [{ startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' }],
		clockTimeList: [
			{
				startTime: '2026-12-01 22:10:00',
				endTime: '2026-12-01 23:00:00',
				lateStatus: true,
				missOutCardStatus: true
			}
		]
	}
]
const clockDetailTip = ref('点击「实际打卡」的蓝色时间文案可触发 @click（此处仅提示，实际页面在此打开打卡详情）')

function openClockDetail(row: { staffName: string }): void {
	clockDetailTip.value = `已点击 ${row.staffName} 的打卡时间，实际页面在此打开打卡详情抽屉`
}
</script>
