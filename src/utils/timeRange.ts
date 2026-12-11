/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-09-01 10:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /work-attendance-web/src/utils/timeRange.ts
 * @Description  : 排班/打卡时间段解析工具（跨天判断需要完整日期时间串，纯 HH:mm 不支持）
 *
 */
import dayjs from 'dayjs'

/** 时间段（起止时间需为可被 dayjs 解析的完整日期时间串） */
export interface TimeRangeItem {
	/** 开始时间 */
	startTime?: string
	/** 结束时间 */
	endTime?: string
	[key: string]: unknown
}

/**
 * 解析时间段 JSON 字符串，缺失的起止时间补空串
 * @param value 后端返回的 JSON 字符串、数组或其它值
 * @returns 时间段数组
 */
export const parseTimeList = (value: unknown): TimeRangeItem[] => {
	let list: unknown
	try {
		list = typeof value === 'string' && value ? JSON.parse(value) : value || []
	} catch {
		list = []
	}
	if (!Array.isArray(list)) return []
	// 后端对象缺失键值对, 补全空串避免渲染异常；过滤 null/undefined 项防止解构报错
	return (list as TimeRangeItem[])
		.filter((item) => !!item)
		.map((item) => ({ ...item, startTime: item.startTime || '', endTime: item.endTime || '' }))
}

/**
 * 判断时间段的结束时间是否跨天
 * 需要完整的日期时间串（如 '2026-12-01 22:00:00'），纯 HH:mm 缺少日期信息无法判断
 * @param item 时间段
 * @returns 是否次日；时间为空串或非法时间串时返回 false
 */
export const isNextDay = (item?: TimeRangeItem | null): boolean => {
	if (!item || !item.startTime || !item.endTime) return false
	const start = dayjs(item.startTime)
	const end = dayjs(item.endTime)
	// 非法时间串直接判为非跨天，避免 Invalid Date 比较产生误判
	if (!start.isValid() || !end.isValid()) return false
	// 按完整日期比较，跨月同日（如 2026-12-01 → 2027-01-01）也属于跨天
	return !start.isSame(end, 'day')
}
