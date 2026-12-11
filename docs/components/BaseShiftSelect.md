# BaseShiftSelect 班次选择

通用班次下拉：选项展示「班次名称/打卡时间」，已占用班次置灰禁选，支持单选 / 多选与按名称过滤。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseShiftSelect
			v-model="shiftId"
			:banci-list="banciList"
			:disabled-list="disabledList"
		/>
		<div class="demo-tip">已选班次：{{ selectedShiftName }}（「两班倒」已占用禁选，可按名称过滤）</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const shiftId = ref<string | number>('')
const banciList = [
	{
		id: 1,
		scheduleName: '早班',
		firstScheduleStartTime: '08:00',
		firstScheduleEndTime: '17:00'
	},
	{
		id: 2,
		scheduleName: '两班倒',
		firstScheduleStartTime: '08:00',
		firstScheduleEndTime: '12:00',
		secondScheduleStartTime: '13:00',
		secondScheduleEndTime: '17:00'
	},
	{ id: 3, scheduleName: '休息' }
]
// 已占用：支持班次对象数组或 id 数组，字符串/数字 id 等价
const disabledList = [{ id: 2 }]
</script>

<template>
	<BaseShiftSelect v-model="shiftId" :banci-list="banciList" :disabled-list="disabledList" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `ShiftValue`（`id`、`id[]`、`null`、`undefined`） | `undefined` | v-model 绑定值：单选为班次 id，多选为 id 数组 |
| banciList | `ShiftOption[]` | `[]` | 班次列表（含 `id`、`scheduleName` 与打卡时间字段） |
| disabledList | `(ShiftOption \| string \| number)[]` | `[]` | 禁选班次：支持班次对象数组或 id 数组 |
| placeholder | `string` | `'请选择班次'` | 占位提示 |
| multiple | `boolean` | `false` | 是否多选 |
| disabled | `boolean` | `false` | 是否禁用整个下拉 |
| clearable | `boolean` | `true` | 是否可清空 |
| filterable | `boolean` | `true` | 是否可按班次名称过滤 |

## Events

| 事件名            | 参数                  | 说明                                |
| ----------------- | --------------------- | ----------------------------------- |
| update:modelValue | `(value: ShiftValue)` | 选中值（单选为 id；多选为 id 数组） |

## 数据结构

`ShiftOption`（可在宿主项目中 `import type { ShiftOption } from 'hr-base-components-vue3'`）：

| 字段                                            | 类型               | 说明                   |
| ----------------------------------------------- | ------------------ | ---------------------- |
| id                                              | `string \| number` | 班次主键               |
| scheduleName                                    | `string`           | 班次名称               |
| firstScheduleStartTime / firstScheduleEndTime   | `string`           | 第一段打卡时间         |
| secondScheduleStartTime / secondScheduleEndTime | `string`           | 第二段打卡时间（可选） |

选项文案：有时间时为 `班次名称/08:00-17:00 13:00-17:00`，无打卡时间（如「休息」）时仅显示班次名称。

## 选中值归一

- 外部值与选项 id 做字符串比较后归一为选项自身的 id 类型（接口返回数字 id 时传字符串 `'5'` 也能正确选中）；
- 多选传入标量值会被包成数组兜底，避免 `el-select` 多选分支报错；
- `banciList` 晚于 `modelValue` 到达时会重新归一选中值，保证命中选项。

## 注意事项

- `disabledList` 与选项按 id 字符串比较，`1` 与 `'1'` 等价；
- 无 `id` 的选项不会被禁选；
- 组件通过 `$attrs` 透传其余属性给 `el-select`（如 `size`、`collapse-tags`）。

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
	{ id: 3, scheduleName: '休息' }
]
// 已占用：支持班次对象数组或 id 数组，字符串/数字 id 等价
const disabledList = [{ id: 2 }]

const selectedShiftName = computed(
	() => banciList.find((item) => String(item.id) === String(shiftId.value))?.scheduleName || '未选择'
)
</script>
