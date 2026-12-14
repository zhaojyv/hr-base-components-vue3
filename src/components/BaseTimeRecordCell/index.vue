<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-09-01 10:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:41:00
 * @FilePath     : /work-attendance-web/src/components/BaseTimeRecordCell/index.vue
 * @Description  : 打卡时间单元格（日出勤/试工转正列表共用，Vue3 script setup）
 *
-->
<template>
	<div>
		<!-- 无打卡记录时占位显示 - -->
		<span v-if="!list || list.length === 0">-</span>
		<div
			v-for="(item, index) in list"
			:key="index"
			class="cp"
			:class="{ blues: blueText }"
			role="button"
			tabindex="0"
			@click="emit('click')"
			@keydown.enter.prevent="emit('click')"
			@keydown.space.prevent="emit('click')"
		>
			<span
				v-if="item.missInCardStatus"
				class="reds"
			>
				缺卡
			</span>
			{{ formatTime(item.startTime) }}
			<span
				v-if="item.lateStatus"
				class="reds"
			>
				迟到
			</span>
			&nbsp; -
			<span v-if="isNextDay(item)">次日</span>
			{{ formatTime(item.endTime) }}
			<span
				v-if="item.leaveEarlyStatus"
				class="reds"
			>
				早退
			</span>
			&nbsp;
			<span
				v-if="item.missOutCardStatus"
				class="reds"
			>
				缺卡
			</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import dayjs from 'dayjs'
import { isNextDay as isTimeRangeNextDay } from '../../utils/timeRange'

defineOptions({ name: 'BaseTimeRecordCell' })

/** 打卡时间段 */
interface TimeRecordItem {
	/** 开始时间 */
	startTime?: string
	/** 结束时间 */
	endTime?: string
	/** 上班缺卡标记 */
	missInCardStatus?: unknown
	/** 迟到标记 */
	lateStatus?: unknown
	/** 早退标记 */
	leaveEarlyStatus?: unknown
	/** 下班缺卡标记 */
	missOutCardStatus?: unknown
	[key: string]: unknown
}

defineProps({
	/** 打卡时间段数组 */
	list: {
		type: Array as PropType<TimeRecordItem[]>,
		default: () => []
	},
	/** 是否使用蓝色文字样式（日出勤页为可点击蓝色） */
	blueText: {
		type: Boolean,
		default: false
	}
})

const emit = defineEmits<{
	click: []
}>()

/**
 * 时间显示（HH:mm）：空值与非法时间串统一显示空串，避免渲染 "Invalid Date"
 * @param value 时间串
 */
function formatTime(value?: string): string {
	if (!value) return ''
	const date = dayjs(value)
	return date.isValid() ? date.format('HH:mm') : ''
}

/**
 * 判断时间段是否跨天
 * @param item 时间段
 * @returns 是否次日
 */
function isNextDay(item: TimeRecordItem): boolean {
	return isTimeRangeNextDay(item)
}

// 对外暴露方法名与 Vue2 版本保持一致
defineExpose({ isNextDay, formatTime })
</script>

<style scoped lang="scss">
/* 源项目由全局 #app 作用域提供，插件内自包含（颜色与源项目一致） */
/* 缺卡/迟到/早退为业务状态红，非 Element Plus 语义色（danger 为 #f56c6c），保持业务视觉一致 */
.reds {
	color: #eb2d2d;
}
/* 可点击时间文案的品牌紫（与源项目主题色一致），非 Element Plus 主题变量 */
.blues {
	color: #9547ec;
}
/* 打卡行为详情入口，给出可点击的手型反馈 */
.cp {
	cursor: pointer;
}
</style>
