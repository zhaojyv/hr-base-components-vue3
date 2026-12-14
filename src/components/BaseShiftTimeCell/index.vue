<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-09-01 10:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:40:00
 * @FilePath     : /work-attendance-web/src/components/BaseShiftTimeCell/index.vue
 * @Description  : 排班班次单元格（日出勤/试工转正列表共用，Vue3 script setup）
 *
-->
<template>
	<div>
		<!-- 未排班时无班次数据, 占位显示 - -->
		<span v-if="!list || list.length === 0">-</span>
		<div
			v-for="(item, index) in list"
			:key="index"
		>
			{{ formatTime(item.startTime) }} -
			<span v-if="isNextDay(item)">次日</span>
			{{ formatTime(item.endTime) }}
		</div>
	</div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import dayjs from 'dayjs'
import { isNextDay as isTimeRangeNextDay } from '../../utils/timeRange'

defineOptions({ name: 'BaseShiftTimeCell' })

/** 班次时间段 */
interface ShiftTimeItem {
	/** 开始时间 */
	startTime?: string
	/** 结束时间 */
	endTime?: string
	[key: string]: unknown
}

defineProps({
	/** 班次时间段数组 */
	list: {
		type: Array as PropType<ShiftTimeItem[]>,
		default: () => []
	}
})

/**
 * 时间显示（HH:mm）：空值与非法时间串统一显示 '-'，避免渲染 "Invalid Date"
 * @param value 时间串
 */
function formatTime(value?: string): string {
	if (!value) return '-'
	const date = dayjs(value)
	return date.isValid() ? date.format('HH:mm') : '-'
}

/**
 * 判断时间段是否跨天
 * @param item 时间段
 * @returns 是否次日
 */
function isNextDay(item: ShiftTimeItem): boolean {
	return isTimeRangeNextDay(item)
}

// 对外暴露方法名与 Vue2 版本保持一致
defineExpose({ isNextDay, formatTime })
</script>
