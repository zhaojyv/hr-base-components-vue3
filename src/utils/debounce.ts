/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2025-08-15 10:55:33
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-03-04 15:05:23
 * @FilePath     : /work-attendance-web/src/utils/debounce.ts
 * @Description  :
 *
 */

// 泛型约束需宽松参数列表，否则无法包装任意回调签名
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DebouncedFn<T extends (...args: any[]) => any> = ((...args: Parameters<T>) => void) & {
	/** 取消尚未执行的定时器（组件卸载时调用，避免卸载后回调继续修改状态） */
	cancel: () => void
}

/**
 * 防抖：一定时间内只有最后一次操作，才执行回调
 *
 * @param func 要执行的回调函数
 * @param wait 延时毫秒数，默认 500
 * @param immediate 是否在首次调用时立即执行
 * @returns 防抖包装函数（带 cancel 方法）
 */
// 泛型约束需宽松参数列表，否则无法包装任意回调签名
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function debounce<T extends (...args: any[]) => any>(
	func: T,
	wait: number = 500,
	immediate: boolean = false
): DebouncedFn<T> {
	let timeout: ReturnType<typeof setTimeout> | null = null

	const debounced = function (this: ThisParameterType<T>, ...args: Parameters<T>) {
		if (timeout !== null) clearTimeout(timeout)

		if (immediate) {
			const callNow = !timeout
			timeout = setTimeout(() => {
				timeout = null
			}, wait)
			if (callNow && typeof func === 'function') func.apply(this, args)
		} else {
			timeout = setTimeout(() => {
				timeout = null
				if (typeof func === 'function') func.apply(this, args)
			}, wait)
		}
	} as DebouncedFn<T>

	debounced.cancel = () => {
		if (timeout !== null) {
			clearTimeout(timeout)
			timeout = null
		}
	}

	return debounced
}

export default debounce
