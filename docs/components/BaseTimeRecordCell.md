# BaseTimeRecordCell 打卡时间单元格

列表单元格组件：展示实际打卡时间段（`HH:mm - [次日] HH:mm`），并按状态字段追加「缺卡 / 迟到 / 早退」红色标记；整行可点击，供日出勤、试工转正等列表复用。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseTimeRecordCell :list="recordList" />
		<div class="demo-tip">依次为正常打卡、迟到早退、跨天与上班缺卡（状态文字为红色）</div>
	</div>
</ClientOnly>

## 适用场景

- 日出勤明细列表中展示每次打卡时间段，点击后打开「打卡行为详情」；
- 试工转正 / 考勤核对列表中以红色标记提示缺卡、迟到、早退；
- 与应出勤班次（[BaseShiftTimeCell](./BaseShiftTimeCell.md)）并排展示，快速发现异常。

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

```ts
const columns = [{ label: '打卡时间', prop: 'clockTime', slot: true }]

const recordList = [{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' }]
```

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 1. 异常标记（缺卡 / 迟到 / 早退）

状态字段为任意真值即显示对应红色文字，位置固定：上班缺卡在时间前，迟到在上班时间后，早退在下班时间后，下班缺卡在最后：

<ClientOnly>
	<div class="demo-block">
		<BaseTimeRecordCell :list="markRecordList" />
		<div style="margin-top: 8px">
			<el-checkbox-group v-model="markFlags" size="small">
				<el-checkbox value="late">迟到</el-checkbox>
				<el-checkbox value="early">早退</el-checkbox>
				<el-checkbox value="missIn">上班缺卡</el-checkbox>
				<el-checkbox value="missOut">下班缺卡</el-checkbox>
			</el-checkbox-group>
		</div>
		<div class="demo-tip">当前标记：{{ markTip }}；状态字段为任意真值即显示对应红色文字，位置固定。</div>
	</div>
</ClientOnly>

```vue
<!-- 渲染为：08:32 迟到 - 16:40 早退 -->
<BaseTimeRecordCell
	:list="[{ startTime: '2026-12-01 08:32:00', endTime: '2026-12-01 16:40:00', lateStatus: 1, leaveEarlyStatus: 1 }]"
/>
<!-- 渲染为：缺卡 - 17:00（上班无打卡） -->
<BaseTimeRecordCell :list="[{ startTime: '', endTime: '2026-12-01 17:00:00', missInCardStatus: 1 }]" />
```

### 2. 可点击的蓝色明细入口

`blue-text` 让时间文案使用品牌紫（`#9547ec`）；不加则保持默认文字色。点击行时抛出 `click`，日期行数据由父级闭包带入：

<ClientOnly>
	<div class="demo-block">
		<BaseTimeRecordCell
			:list="detailRecordList"
			:blue-text="blueTextEnabled"
			@click="handleDetailClick"
		/>
		<div style="margin-top: 8px">
			<el-button size="small" @click="blueTextEnabled = !blueTextEnabled">切换 blue-text</el-button>
			<el-button size="small" @click="resetDetailClick">重置点击次数</el-button>
		</div>
		<div class="demo-tip">
			一次点击只抛一个 click（不带参数），演示累计点击 {{ detailClickCount }} 次；当前{{ blueTextEnabled ? '开启 blue-text（品牌紫 #9547ec）' : '使用默认文字色' }}，点击任一时间行触发。
		</div>
	</div>
</ClientOnly>

```vue
<BaseTimeRecordCell :list="row.clockTimeList" blue-text @click="openClockDetail(row)" />
```

```ts
// 一次点击只抛一个 click（不带参数），多行时父级按整行数据区分
function openClockDetail(row: AttendanceRow) {
	dialogRef.value?.open({ staffCode: row.staffCode, date: row.date })
}
```

### 3. 多行打卡记录

`list` 每项渲染一行（`.cp` 行），适用于一天多次打卡（午休打两次卡）：

<ClientOnly>
	<div class="demo-block">
		<BaseTimeRecordCell :list="multiRecordList" />
		<div style="margin-top: 8px">
			<el-button
				size="small"
				:disabled="multiRecordList.length >= 4"
				@click="appendOvertimeRow"
			>
				追加加班打卡行
			</el-button>
			<el-button size="small" @click="resetMultiRecord">重置为两行</el-button>
		</div>
		<div class="demo-tip">
			当前 {{ multiRecordList.length }} 行（每项一行）；跨天时间串自动显示「次日」，上班时间缺失时留空。
		</div>
	</div>
</ClientOnly>

```vue
<BaseTimeRecordCell
	:list="[
		{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 12:00:00' },
		{ startTime: '2026-12-01 13:00:00', endTime: '2026-12-02 00:30:00' }
	]"
/>
<!-- 第二行：13:00 - 次日 00:30 -->
```

## Props

| 属性名   | 类型               | 默认值  | 说明                                                                   |
| -------- | ------------------ | ------- | ---------------------------------------------------------------------- |
| list     | `TimeRecordItem[]` | `[]`    | 打卡时间段数组，每项一行                                               |
| blueText | `boolean`          | `false` | 是否使用蓝色（品牌紫 `#9547ec`）文字，日出勤页作为可点击明细入口时开启 |

`TimeRecordItem`：

| 字段              | 类型      | 说明                                   |
| ----------------- | --------- | -------------------------------------- |
| startTime         | `string`  | 上班打卡时间                           |
| endTime           | `string`  | 下班打卡时间                           |
| missInCardStatus  | `unknown` | 上班缺卡标记，真值在时间前显示「缺卡」 |
| lateStatus        | `unknown` | 迟到标记，真值在上班时间后显示「迟到」 |
| leaveEarlyStatus  | `unknown` | 早退标记，真值在下班时间后显示「早退」 |
| missOutCardStatus | `unknown` | 下班缺卡标记，真值在行尾显示「缺卡」   |
| 其它字段          | `unknown` | 原样忽略                               |

其余属性（`class`、`style` 等）落在组件根节点 `div` 上。

## Events

| 事件名 | 参数 | 说明                                                 |
| ------ | ---- | ---------------------------------------------------- |
| click  | 无   | 点击任一时间段行触发；一次点击只抛一次，不携带行数据 |

## Slots

无。

## 暴露方法

通过模板 `ref` 获取实例（方法名与 Vue 2 版本保持一致）：

| 方法      | 参数     | 说明                                 |
| --------- | -------- | ------------------------------------ |
| isNextDay | `(item)` | 判断该时间段是否跨天，返回 `boolean` |

## 行为与状态

**渲染结构**（每行）：

```text
[缺卡] 上班时间 [迟到]  -  [次日] 下班时间 [早退]  [缺卡]
```

- `list` 为空（或 `null` / `undefined`）→ 单元格显示占位符 `-`；
- 用户点击任一时间行触发 click；每行 `role="button"`，支持 Enter / Space 键盘触发；
- 时间按 `HH:mm` 格式化；**缺失时留空**（与 [BaseShiftTimeCell](./BaseShiftTimeCell.md) 不同，这里不填 `-`），例如上班无打卡但有下班卡时渲染为「缺卡 - 17:00」；
- 时间与 `-` 之间用 `&nbsp;` 固定间隔（`上班时间&nbsp;-&nbsp;下班时间`），保证红色标记与时间不粘连；
- 状态字段为任意真值即显示（接口常用 `1` / `true`）；
- 时间串需可被 dayjs 解析；非法时间串与缺失一样留空，不会输出 `Invalid Date`。

**跨天「次日」规则**：与 `BaseShiftTimeCell` 共用 `src/utils/timeRange.ts` 的 `isNextDay`，要求**完整日期时间串**（`2026-12-01 22:00:00` → `2026-12-02 06:00:00` 显示 `22:00 - 次日 06:00`）；纯 `HH:mm` 缺少日期信息，不做字符串兜底，判为非跨天；任一端为空或非法时间串同样返回 `false`。

**可点击与配色**：

| 类名     | 作用范围                | 样式                                                            |
| -------- | ----------------------- | --------------------------------------------------------------- |
| `.cp`    | 每个时间段行（常驻）    | `cursor: pointer`：无论是否开 `blueText` 都显示手型，暗示可点击 |
| `.blues` | 行（`blueText` 为真时） | 文字色 `#9547ec`（源项目主题紫，非 Element Plus 变量）          |
| `.reds`  | 状态标记                | 文字色 `#eb2d2d`（业务状态红，非 `--el-color-danger`）          |

> 缺失状态标记时组件不会自动推断迟到 / 早退，全部以接口字段为准。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| `click` 事件为什么不带行数据？ | 设计为整体入口，行数据请在父级插槽作用域（`row`）中闭包获取 |
| 只有下班卡时上班位置显示什么？ | 留空（不是 `-`），配合 `missInCardStatus` 显示「缺卡」 |
| 没有打卡记录时显示什么？ | 单元格显示 `-` |
| 红色标记的颜色能改吗？ | 组件内固定 `#eb2d2d`；需要自定义请在列插槽中自行渲染 |
| `blueText` 的颜色为什么不是 `--el-color-primary`？ | 沿用源项目品牌紫 `#9547ec`，与列表设计稿保持一致 |
| 纯 `HH:mm` 会显示「次日」吗？ | 不会，跨天判断依赖完整日期串 |
| 一条记录如何显示两个「缺卡」？ | `missInCardStatus` 与 `missOutCardStatus` 同时为真时，行首行尾各一个 |
| 状态字段能传字符串吗？ | 可以，任意真值即显示标记（空串、`0`、`null` 不显示） |

## 相关组件

- [BaseShiftTimeCell](./BaseShiftTimeCell.md)：应出勤班次时间段（同一「次日」口径）；
- [BaseShiftSelect](./BaseShiftSelect.md)：班次下拉选择；
- [BaseTable](./BaseTable.md)：承载本组件的列表组件；
- [BaseDialog](./BaseDialog.md)：点击明细后弹出的打卡详情弹窗；
- [useDialog](../hooks/useDialog.md)：在 `@click` 中用命令式弹窗打开详情。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 打卡时间段：正常、迟到/早退、跨天与上班缺卡四种情况 */
const recordList = [
	{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' },
	{ startTime: '2026-12-01 08:32:00', endTime: '2026-12-01 16:40:00', lateStatus: 1, leaveEarlyStatus: 1 },
	{ startTime: '2026-12-01 22:00:00', endTime: '2026-12-02 06:00:00' },
	{ startTime: '', endTime: '2026-12-01 17:00:00', missInCardStatus: 1 }
]

/** 异常标记演示：勾选状态字段即时切换红色标记 */
const markFlags = ref<string[]>(['late', 'early'])
const markLabelMap: Record<string, string> = {
	late: '迟到',
	early: '早退',
	missIn: '上班缺卡',
	missOut: '下班缺卡'
}
const markRecordList = computed(() => [
	{
		startTime: '2026-12-01 08:32:00',
		endTime: '2026-12-01 16:40:00',
		lateStatus: markFlags.value.includes('late') ? 1 : 0,
		leaveEarlyStatus: markFlags.value.includes('early') ? 1 : 0,
		missInCardStatus: markFlags.value.includes('missIn') ? 1 : 0,
		missOutCardStatus: markFlags.value.includes('missOut') ? 1 : 0
	}
])
const markTip = computed(() =>
	markFlags.value.length ? markFlags.value.map((flag) => markLabelMap[flag]).join('、') : '无异常（正常打卡）'
)

/** 可点击的蓝色明细入口演示 */
const blueTextEnabled = ref(true)
const detailClickCount = ref(0)
const detailRecordList = [
	{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 17:00:00' },
	{ startTime: '2026-12-01 08:32:00', endTime: '2026-12-01 17:00:00', lateStatus: 1 }
]

function handleDetailClick(): void {
	detailClickCount.value += 1
}

function resetDetailClick(): void {
	detailClickCount.value = 0
}

/** 多行打卡记录演示 */
const multiRecordList = ref([
	{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 12:00:00' },
	{ startTime: '2026-12-01 13:00:00', endTime: '2026-12-02 00:30:00' }
])

function appendOvertimeRow(): void {
	if (multiRecordList.value.length >= 4) return
	multiRecordList.value.push({ startTime: '2026-12-02 19:00:00', endTime: '2026-12-03 00:30:00' })
}

function resetMultiRecord(): void {
	multiRecordList.value = [
		{ startTime: '2026-12-01 08:00:00', endTime: '2026-12-01 12:00:00' },
		{ startTime: '2026-12-01 13:00:00', endTime: '2026-12-02 00:30:00' }
	]
}
</script>
