/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 12:10:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 12:10:00
 * @FilePath     : /hr-base-components-vue3/src/hooks/useValidator.ts
 * @Description  : 常用表单校验规则集（Element Plus FormItemRule 兼容）
 *
 */

import type { FormRules } from 'element-plus'

/** 校验回调（Element Plus validator 回调签名） */
type ValidatorCallback = (error?: string | Error) => void
/** 单条校验函数 */
export type Validator = (rule: unknown, value: unknown, callback: ValidatorCallback) => void

/** 校验规则集：继承 Element Plus FormRules，可整体绑定到 el-form :rules */
export interface ValidatorRules extends FormRules {
	required: { required: boolean; message: string; trigger: 'blur' }
	isNumber: { validator: Validator; trigger: 'blur' }
	isPhone: { validator: Validator; trigger: 'blur' }
	isPwd: { validator: Validator; trigger: 'blur' }
	isIdCard: { validator: Validator; trigger: 'blur' }
	isEmail: { validator: Validator; trigger: 'blur' }
	isDigits: { validator: Validator; trigger: 'blur' }
	isCarNo: { validator: Validator; trigger: 'blur' }
	isRegNumber: { validator: Validator; trigger: 'blur' }
	isNumberAndNotZero: { validator: Validator; trigger: 'blur' }
	isStrNumber: { validator: Validator; trigger: 'blur' }
	isPrice: { validator: Validator; trigger: 'blur' }
	maxZero: { validator: Validator; trigger: 'blur' }
}

/** 通过 / 不通过统一出口 */
function check(valid: boolean, message: string, callback: ValidatorCallback): void {
	callback(valid ? undefined : new Error(message))
}

/** 将入参收窄为字符串（兼容数字输入） */
function toText(value: unknown): string {
	return value === null || value === undefined ? '' : String(value)
}

/**
 * 常用校验规则
 * @returns 可直接展开到 el-form :rules 的规则对象
 */
export function useValidator(): ValidatorRules {
	/** 数字（含正负、小数） */
	const isNumber: Validator = (_rule, value, callback) => {
		check(/^[+-]?(0|([1-9]\d*))(\.\d+)?$/.test(toText(value)), '请输入正确的数字', callback)
	}
	/** 正整数 / 0 / 小数（小数不以 0 结尾，整数部分除纯小数外不以 0 开头） */
	const isRegNumber: Validator = (_rule, value, callback) => {
		check(/^([1-9][0-9]*|0)(\.[0-9]*[1-9])?$/.test(toText(value)), '请输入大于0的正整数,0,小数', callback)
	}
	/** 字符串数字 */
	const isStrNumber: Validator = (_rule, value, callback) => {
		check(/^0*[0-9]+$/.test(toText(value)), '请输入正整数或者0开头的正整数', callback)
	}
	/** 手机号 */
	const isPhone: Validator = (_rule, value, callback) => {
		check(/^1[23456789]\d{9}$/.test(toText(value)), '请输入正确的手机号码', callback)
	}
	/** 6-16 位字母数字组合密码 */
	const isPwd: Validator = (_rule, value, callback) => {
		check(
			/^(?![0-9]+$)(?![a-zA-Z]+$)[0-9A-Za-z]{6,16}$/.test(toText(value)),
			'请输入正确的密码格式,6-16位字母数字组合',
			callback
		)
	}
	/** 身份证号 */
	const isIdCard: Validator = (_rule, value, callback) => {
		check(
			/^[1-9]\d{5}(18|19|([23]\d))\d{2}((0[1-9])|(10|11|12))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(
				toText(value)
			),
			'请输入正确的身份证号码',
			callback
		)
	}
	/** 邮箱 */
	const isEmail: Validator = (_rule, value, callback) => {
		check(
			/^\w+((-\w+)|(\.\w+))*@[A-Za-z0-9]+((\.|-)[A-Za-z0-9]+)*\.[A-Za-z0-9]+$/.test(toText(value)),
			'请输入正确邮箱格式',
			callback
		)
	}
	/** 正整数 */
	const isDigits: Validator = (_rule, value, callback) => {
		check(/^\d+$/.test(toText(value)), '请输入正整数', callback)
	}
	/** 大于 0 的数字 */
	const maxZero: Validator = (_rule, value, callback) => {
		check(/^[+-]?(0|([1-9]\d*))(\.\d+)?$/.test(toText(value)) && Number(value) > 0, '请输入大于0的数字', callback)
	}
	/** 车牌（含新能源车牌） */
	const isCarNo: Validator = (_rule, value, callback) => {
		const text = toText(value)
		if (!text) {
			callback(new Error('请输入车牌'))
			return
		}
		// 新能源车牌
		const xreg =
			/^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领]{1}[A-Z]{1}(([0-9]{5}[DF]$)|([DF][A-HJ-NP-Z0-9][0-9]{4}$))$/
		// 旧车牌
		const creg =
			/^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领]{1}[A-Z]{1}[A-HJ-NP-Z0-9]{4}[A-HJ-NP-Z0-9挂学警港澳]{1}$/
		if ((text.length === 7 && creg.test(text)) || (text.length === 8 && xreg.test(text))) {
			callback()
			return
		}
		callback(new Error('请输入正确的车牌'))
	}
	/** 大于 0 的数字（不允许 0 结尾的异常格式） */
	const isNumberAndNotZero: Validator = (_rule, value, callback) => {
		const text = toText(value)
		check(/^(0\.[0-9]+|[1-9][0-9]*\.?[0-9]*)$/.test(text) && Number(text) > 0, '请输入大于0数字', callback)
	}
	/** 价格（0 或大于 0 的数字） */
	const isPrice: Validator = (_rule, value, callback) => {
		check(/^[0-9]\d*(\.\d+)?$/.test(toText(value)), '请输入0或大于0的数字', callback)
	}

	return {
		required: {
			required: true,
			message: '请输入',
			trigger: 'blur'
		},
		isNumber: { validator: isNumber, trigger: 'blur' },
		isPhone: { validator: isPhone, trigger: 'blur' },
		isPwd: { validator: isPwd, trigger: 'blur' },
		isIdCard: { validator: isIdCard, trigger: 'blur' },
		isEmail: { validator: isEmail, trigger: 'blur' },
		isDigits: { validator: isDigits, trigger: 'blur' },
		isCarNo: { validator: isCarNo, trigger: 'blur' },
		isRegNumber: { validator: isRegNumber, trigger: 'blur' },
		isNumberAndNotZero: { validator: isNumberAndNotZero, trigger: 'blur' },
		isStrNumber: { validator: isStrNumber, trigger: 'blur' },
		isPrice: { validator: isPrice, trigger: 'blur' },
		maxZero: { validator: maxZero, trigger: 'blur' }
	}
}
