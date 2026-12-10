/**
 * 通用班次选择组件纯逻辑
 * ------------------------------------------------------------------
 * 从 BaseShiftSelect/index.vue 抽离，便于单元测试与复用：
 * 班次打卡时间拼接、禁选判定、展示文案、外部选中值归一。
 */

/** 班次 id：接口可能返回数字或字符串 */
export type ShiftId = string | number | undefined | null
/** 对外选中值：单选为 id，多选为 id 数组 */
export type ShiftValue = ShiftId | ShiftId[]

/** 班次选项 */
export interface ShiftOption {
	id?: string | number
	scheduleName?: string
	firstScheduleStartTime?: string
	firstScheduleEndTime?: string
	secondScheduleStartTime?: string
	secondScheduleEndTime?: string
	[key: string]: unknown
}

/** 禁选班次：班次对象数组或 id 数组 */
export type DisabledShift = ShiftOption | string | number

/** id 归一化为字符串，兼容接口返回数字/字符串混用 */
export function normalizeId(id: ShiftId | unknown): string {
	return id === undefined || id === null ? '' : String(id)
}

/**
 * 单值归一为选项自身的 id（el-select 按 === 匹配选项，数字 5 与字符串 '5' 不等价）
 * @returns 归一后的 id，类型与选项 id 保持一致；无匹配项时原样返回
 */
export function normalizeValue(val: ShiftId | unknown, banciList: ShiftOption[]): ShiftId {
	const normalized = normalizeId(val)
	if (!normalized) return val as ShiftId
	const matched = banciList.find((item) => normalizeId(item && item.id) === normalized)
	return matched ? matched.id : (val as ShiftId)
}

/**
 * 外部值归一为选项自身的 id；多选统一归一为数组，避免标量值进入 el-select 多选分支执行 slice/push 抛错
 * @param val 外部选中值：单选为 id，多选建议为 id 数组（标量会被包成数组兜底）
 */
export function toOptionValue(val: ShiftValue, banciList: ShiftOption[], multiple: boolean): ShiftValue {
	if (Array.isArray(val)) {
		return val.map((item) => normalizeValue(item, banciList))
	}
	if (multiple) {
		return val === '' || val === undefined || val === null ? [] : [normalizeValue(val, banciList)]
	}
	return normalizeValue(val, banciList)
}

/** 判断班次是否禁选（支持对象数组与 id 数组，字符串/数字 id 等价） */
export function isShiftDisabled(item: ShiftOption, disabledList: DisabledShift[]): boolean {
	const itemId = normalizeId(item && item.id)
	if (!itemId) return false
	return disabledList.some((disabled) => {
		const disabledId = normalizeId(
			disabled && typeof disabled === 'object' ? (disabled as ShiftOption).id : disabled
		)
		return disabledId !== '' && disabledId === itemId
	})
}

/** 拼接班次打卡时间；无打卡时间（如「休息」）返回空串 */
export function formatShiftTime(item: ShiftOption | null | undefined): string {
	if (!item || !item.firstScheduleStartTime) return ''
	let text = `${item.firstScheduleStartTime}-${item.firstScheduleEndTime || ''}`
	if (item.secondScheduleStartTime) {
		text += ` ${item.secondScheduleStartTime}-${item.secondScheduleEndTime || ''}`
	}
	return text
}

/** 选项/选中值展示文案：班次名称/打卡时间（沿用旧班次组件口径） */
export function formatShiftLabel(item: ShiftOption): string {
	const time = formatShiftTime(item)
	return time ? `${item.scheduleName}/${time}` : String(item.scheduleName ?? '')
}
