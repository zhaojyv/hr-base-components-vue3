# BaseShiftSelect 班次选择

通用班次下拉：选项展示「班次名称 / 打卡时间」，已占用班次置灰禁选，支持单选 / 多选、清空、按名称过滤。选中值会与选项 id 做类型归一，`banciList` 晚于 `modelValue` 到达也能正确回显。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseShiftSelect
			v-model="shiftId"
			:banci-list="banciList"
			:disabled-list="disabledList"
		/>
		<div class="demo-tip">已选班次：{{ selectedShiftName }}（「两班倒」已占用禁选、「夜班」为跨天班次，可按名称过滤）</div>
	</div>
</ClientOnly>

## 适用场景

- 排班 / 调班时选择班次，需要同时看到班次的打卡时间段；
- 只允许选择未被占用的班次（如某员工当日已排过「两班倒」，则该项置灰）；
- 批量设置班次（`multiple`）或可按班次名称快速过滤的长列表。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const shiftId = ref<string | number>('')
const banciList = [
	{ id: 1, scheduleName: '早班', firstScheduleStartTime: '08:00', firstScheduleEndTime: '17:00' },
	{ id: 3, scheduleName: '休息' },
	// 跨天班次：结束时间不晚于开始时间，文案显示「22:00-次日 06:00」
	{ id: 4, scheduleName: '夜班', firstScheduleStartTime: '22:00', firstScheduleEndTime: '06:00' }
]
// 已占用：支持班次对象数组或 id 数组，字符串 / 数字 id 等价
const disabledList = [{ id: 4 }]
</script>

<template>
	<BaseShiftSelect v-model="shiftId" :banci-list="banciList" :disabled-list="disabledList" />
</template>
```

## 进阶用法

### 1. 两段班与置灰

<ClientOnly>
	<div class="demo-block">
		<BaseShiftSelect
			v-model="twoPartShiftId"
			:banci-list="twoPartShifts"
			:disabled-list="twoPartDisabled"
		/>
		<div class="demo-tip">
			已选：{{ twoPartSelectedName }}；禁选 id 为 2 与 '1'（字符串 / 数字等价），两班倒的打卡时间显示为两段
		</div>
	</div>
</ClientOnly>

第二段打卡时间存在时，会在第一段后以空格拼接；选项内「班次名称」居左、「打卡时间」居右（12px 次级文字色）：

```vue
<BaseShiftSelect
	v-model="shiftId"
	:banci-list="[
		{
			id: 2,
			scheduleName: '两班倒',
			firstScheduleStartTime: '08:00',
			firstScheduleEndTime: '12:00',
			secondScheduleStartTime: '13:00',
			secondScheduleEndTime: '17:00'
		}
	]"
	:disabled-list="[2, '1']"
/>
<!-- 选项文案：两班倒/08:00-12:00 13:00-17:00；id 为 2 与 '1' 的班次禁选 -->
```

### 2. 多选 + 折叠标签

<ClientOnly>
	<div class="demo-block">
		<BaseShiftSelect
			v-model="multiShiftIds"
			multiple
			collapse-tags
			:banci-list="occupiedShiftList"
			:disabled-list="occupiedIds"
		/>
		<div class="demo-tip">已选 {{ multiShiftIds.length }} 项：{{ multiShiftTip }}（id 101 / 102 已占用禁选）</div>
	</div>
</ClientOnly>

```vue
<BaseShiftSelect v-model="shiftIds" multiple collapse-tags :banci-list="banciList" :disabled-list="occupiedIds" />
```

```ts
// 多选时 v-model 一定是数组；外部误传标量会被包成数组兜底，不会让 el-select 抛错
const shiftIds = ref<Array<string | number>>([])
// 已占用班次 id（字符串 / 数字均可，内部按字符串比较）
const occupiedIds = ref<string[]>(['101', '102'])
```

### 3. 与表单联动：从 id 反查班次对象

<ClientOnly>
	<div class="demo-block">
		<BaseShiftSelect
			v-model="linkageShiftForm.scheduleId"
			:banci-list="linkageShiftList"
			@change="handleShiftChange"
		/>
		<div class="demo-tip">
			form.scheduleId：{{ linkageShiftForm.scheduleId || '（空）' }}；反查对象：{{ linkageShiftTip }}
		</div>
	</div>
</ClientOnly>

组件只回传 id（`update:modelValue`），需要完整班次对象时在页面按 id 反查；`clearable`（默认开启）清空后得到空值：

```vue
<template>
	<BaseShiftSelect v-model="form.scheduleId" :banci-list="banciList" @change="handleChange" />
</template>
```

```ts
// inheritAttrs: false + v-bind="$attrs"：@change 等 el-select 事件同样可用
function handleChange(id: string | number) {
	form.schedule = banciList.find((item) => String(item.id) === String(id)) || null
}
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `ShiftValue`（`string` / `number` / 数组 / `undefined`） | `undefined` | v-model 绑定值：单选为班次 id，多选为 id 数组；**不要传 `null`**（会触发 Vue prop 类型告警，清空请用 `''` / `undefined` / `[]`） |
| banciList | `ShiftOption[]` | `[]` | 班次列表，见下方「数据结构」 |
| disabledList | `(ShiftOption \| string \| number)[]` | `[]` | 禁选班次，支持班次对象数组或 id 数组 |
| placeholder | `string` | `'请选择班次'` | 占位提示 |
| multiple | `boolean` | `false` | 是否多选 |
| disabled | `boolean` | `false` | 是否禁用整个下拉 |
| clearable | `boolean` | `true` | 是否可清空 |
| filterable | `boolean` | `true` | 是否可按班次名称过滤 |

`ShiftOption`（可从主入口 `import type { ShiftOption, ShiftValue, ShiftId, DisabledShift } from 'hr-base-components-vue3'`）：

| 字段                                            | 类型               | 说明                             |
| ----------------------------------------------- | ------------------ | -------------------------------- |
| id                                              | `string \| number` | 班次主键（`el-option` 的 value） |
| scheduleName                                    | `string`           | 班次名称                         |
| firstScheduleStartTime / firstScheduleEndTime   | `string`           | 第一段打卡时间                   |
| secondScheduleStartTime / secondScheduleEndTime | `string`           | 第二段打卡时间（可选）           |
| 其它字段                                        | `unknown`          | 原样保留（用于页面反查班次对象） |

其余属性通过 `$attrs` 透传给 `el-select`（组件设置 `inheritAttrs: false`），如 `size`、`collapse-tags`、`filter-method`、`@change`。

## Events

| 事件名            | 参数                  | 说明                                            |
| ----------------- | --------------------- | ----------------------------------------------- |
| update:modelValue | `(value: ShiftValue)` | 选中值；单选为 id，多选为 id 数组，清空时为空值 |

## Slots

无（选项内容由组件内置渲染：名称 + 打卡时间）。

## 暴露方法

无。

## 行为与状态

**选项文案**：`optionList` 是 `computed`，在 `banciList` 变化时一次性算好 `timeText` 与 `label`，模板直接读取，避免逐次渲染重复格式化。

- 无打卡时间（如「休息」）：`label = scheduleName`，不展示时间；
- 有时间：`label = 班次名称/08:00-17:00`（该 label 用于**选中框回显**与 `filterable` 过滤），选项行内则拆成名称与时间两段；
- 时间统一收敛为 `HH:mm`：完整日期时间串（`2026-12-01 08:00:00`）格式化后只显示时分，纯 `HH:mm` 原样保留；
- 只有 `firstScheduleStartTime` 存在时才拼时间；`firstScheduleEndTime` 缺失时渲染为 `08:00-`（不再追加「次日」）。

**跨天「次日」规则**（`isCrossDay`，与 [BaseShiftTimeCell](./BaseShiftTimeCell.md) / [BaseTimeRecordCell](./BaseTimeRecordCell.md) 同一口径）：

1. 起止时间都能被 dayjs 解析且**日期不同** → 跨天（`2026-12-01 22:00:00` → `2026-12-02 06:00:00` 显示 `22:00-次日 06:00`；跨月同理）；
2. 否则按字符串比较 `endTime <= startTime` → 跨天（纯 `22:00` → `06:00` 显示 `22:00-次日 06:00`）；
3. 同一天但结束时间早于开始时间（如 `08:00` → `07:00`）同样判为跨天；
4. 任一时间缺失或非法 → 不跨天，不追加「次日」。

**禁选**：

- `disabledList` 支持班次对象（取 `id`）或裸 id，统一 `String()` 后比较，`1` 与 `'1'` 等价；
- 选项自身没有 `id`（`undefined` / `null` / 空串）时永远不会被禁选；
- 禁选只影响该选项，不影响已选中的值（页面切换 `disabledList` 时需自行清理已失效的选中值）。

**选中值归一**（`toOptionValue` / `normalizeValue`）：

- 外部值与选项 id 按字符串比较后，归一为**选项自身 id 的类型**（接口返回数字 id 时传 `'5'` 也能选中，因为 `el-select` 用 `===` 匹配）；
- 多选时统一归一为数组：标量会被包成 `[value]`；`''` / `null` / `undefined` 归一为空数组；
- `banciList` 晚于 `modelValue` 到达时会重新归一（选项后到也能回显）。

**其它**：根节点是 `el-select`，`style="width: 100%"` 固定撑满父容器；选项 `key` 为 `String(item.id)`；组件级 `disabled` 与选项级禁选同时生效（整体禁用优先）。

## 常见问题（FAQ）

| 问题                                     | 结论                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| 接口 id 是数字，回显时传字符串能选中吗？ | 能，内部按字符串比较后归一为选项自身 id 的类型                           |
| 为什么某个选项没有时间文案？             | 该班次没有 `firstScheduleStartTime`（如「休息」），只显示班次名称        |
| 夜班为什么显示「次日」？                 | 结束时间不晚于开始时间（或起止日期不同）即判为跨天，规则见「行为与状态」 |
| 传入纯 `HH:mm` 能判断跨天吗？            | 能，此时按字符串比较 `end <= start`；只有完整日期串才按日期比较          |
| 选中值显示为空但数据里有 id？            | 检查 `banciList` 是否包含该 id；选项缺失时值原样保留，不会自动清空       |
| 多选时 v-model 传了单个值会怎样？        | 自动包成数组兜底，不会报错                                               |
| 怎么监听选中的完整班次对象？             | 组件只回传 id，用 `@change`（经 `$attrs` 透传给 `el-select`）按 id 反查  |
| 能让整个下拉只读吗？                     | 用 `disabled`；只想禁选部分班次用 `disabledList`                         |

## 相关组件

- [BaseShiftTimeCell](./BaseShiftTimeCell.md)：列表内展示班次时间段（同一「次日」口径）；
- [BaseTimeRecordCell](./BaseTimeRecordCell.md)：展示实际打卡时间段与缺卡 / 迟到 / 早退标记；
- [BaseForm](./BaseForm.md)：把班次下拉嵌入动态表单；
- [BaseTable](./BaseTable.md)：班次列表 / 排班结果表格。

<script setup lang="ts">
import { computed, ref } from 'vue'

const shiftId = ref<string | number>('')
const banciList = [
	{ id: 1, scheduleName: '早班', firstScheduleStartTime: '08:00', firstScheduleEndTime: '17:00' },
	{
		id: 2,
		scheduleName: '两班倒',
		firstScheduleStartTime: '08:00',
		firstScheduleEndTime: '12:00',
		secondScheduleStartTime: '13:00',
		secondScheduleEndTime: '17:00'
	},
	// 跨天班次：文案显示「22:00-次日 06:00」
	{ id: 4, scheduleName: '夜班', firstScheduleStartTime: '22:00', firstScheduleEndTime: '06:00' },
	{ id: 3, scheduleName: '休息' }
]
// 已占用：支持班次对象数组或 id 数组，字符串 / 数字 id 等价
const disabledList = [{ id: 2 }]

const selectedShiftName = computed(
	() => banciList.find((item) => String(item.id) === String(shiftId.value))?.scheduleName || '未选择'
)

/** 两段班与置灰演示 */
const twoPartShifts = [
	{
		id: 2,
		scheduleName: '两班倒',
		firstScheduleStartTime: '08:00',
		firstScheduleEndTime: '12:00',
		secondScheduleStartTime: '13:00',
		secondScheduleEndTime: '17:00'
	},
	{ id: 1, scheduleName: '早班', firstScheduleStartTime: '08:00', firstScheduleEndTime: '17:00' },
	{ id: 5, scheduleName: '中班', firstScheduleStartTime: '12:00', firstScheduleEndTime: '20:00' }
]
const twoPartDisabled: Array<string | number> = [2, '1']
const twoPartShiftId = ref<string | number>('')
const twoPartSelectedName = computed(() => {
	const hit = twoPartShifts.find((item) => String(item.id) === String(twoPartShiftId.value))
	return hit ? `${hit.scheduleName}（id: ${hit.id}）` : '未选择'
})

/** 多选 + 折叠标签演示 */
const occupiedShiftList = [
	{ id: 101, scheduleName: '早班', firstScheduleStartTime: '08:00', firstScheduleEndTime: '17:00' },
	{ id: 102, scheduleName: '中班', firstScheduleStartTime: '12:00', firstScheduleEndTime: '20:00' },
	{ id: 103, scheduleName: '晚班', firstScheduleStartTime: '20:00', firstScheduleEndTime: '05:00' },
	{
		id: 104,
		scheduleName: '两班倒',
		firstScheduleStartTime: '08:00',
		firstScheduleEndTime: '12:00',
		secondScheduleStartTime: '13:00',
		secondScheduleEndTime: '17:00'
	}
]
const occupiedIds = ref<string[]>(['101', '102'])
const multiShiftIds = ref<Array<string | number>>([])
const multiShiftTip = computed(
	() =>
		multiShiftIds.value
			.map(
				(id) =>
					occupiedShiftList.find((item) => String(item.id) === String(id))?.scheduleName || String(id)
			)
			.join('、') || '未选择'
)

/** 与表单联动：从 id 反查班次对象演示 */
const linkageShiftList = [
	{ id: 11, scheduleName: '早班', firstScheduleStartTime: '08:00', firstScheduleEndTime: '17:00' },
	{ id: 12, scheduleName: '夜班', firstScheduleStartTime: '22:00', firstScheduleEndTime: '06:00' }
]
const linkageShiftForm = ref<Record<string, unknown>>({ scheduleId: '', schedule: null })
const linkageShiftTip = computed(() => JSON.stringify(linkageShiftForm.value.schedule))

function handleShiftChange(id: string | number): void {
	linkageShiftForm.value.schedule = linkageShiftList.find((item) => String(item.id) === String(id)) || null
}
</script>
