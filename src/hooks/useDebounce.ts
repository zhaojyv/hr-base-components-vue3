/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 12:10:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 12:10:00
 * @FilePath     : /hr-base-components-vue3/src/hooks/useDebounce.ts
 * @Description  : 防抖 hook：基于库内 utils/debounce，每个包装函数独立计时，作用域销毁时自动取消
 *
 */

import { getCurrentScope, onScopeDispose } from 'vue'
import debounceUtil from '../utils/debounce'

// 泛型约束需宽松参数列表，否则无法包装任意回调签名
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any

/**
 * 防抖 hook
 * @returns debounce(fn, wait?, immediate?)：返回可重复调用的防抖函数（带 cancel）
 */
export function useDebounce() {
	const cancels = new Set<() => void>()

	const debounce = <T extends AnyFn>(fn: T, wait = 500, immediate = false) => {
		const wrapped = debounceUtil(fn, wait, immediate)
		cancels.add(wrapped.cancel)
		return wrapped
	}

	// 组件 / effectScope 销毁时取消所有未执行的防抖回调，避免销毁后继续执行
	if (getCurrentScope()) {
		onScopeDispose(() => {
			cancels.forEach((cancel) => cancel())
			cancels.clear()
		})
	}

	return { debounce }
}
