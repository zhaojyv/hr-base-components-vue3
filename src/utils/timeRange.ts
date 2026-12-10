/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-09-01 10:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-09-01 10:00:00
 * @FilePath     : /work-attendance-web/src/utils/timeRange.ts
 * @Description  : 排班/打卡时间段解析工具
 *
 */
import dayjs from 'dayjs'

/**
 * 解析时间段 JSON 字符串，缺失的起止时间补空串
 * @param value 后端返回的 JSON 字符串或数组
 * @returns 时间段数组
 */
export const parseTimeList = (value) => {
	let list = []
	try {
		list = typeof value === 'string' && value ? JSON.parse(value) : value || []
	} catch (error) {
		list = []
	}
	if (!Array.isArray(list)) return []
	// 后端对象缺失键值对, 补全空串避免渲染异常；过滤 null/undefined 项防止解构报错
	return list
		.filter((item) => item)
		.map((item) => ({ ...item, startTime: item.startTime || '', endTime: item.endTime || '' }))
}

/**
 * 判断时间段的结束时间是否跨天
 * @param item 时间段
 * @returns 是否次日
 */
export const isNextDay = (item) => {
	return !!(
		item &&
		item.startTime &&
		item.endTime &&
		dayjs(item.startTime).format('DD') != dayjs(item.endTime).format('DD')
	)
}
