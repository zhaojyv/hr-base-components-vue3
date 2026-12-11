/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 12:10:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 12:10:00
 * @FilePath     : /hr-base-components-vue3/src/hooks/useThrottle.ts
 * @Description  : 节流 hook：同一时间窗口内只执行一次，作用域销毁时清理定时器
 *
 */

import { getCurrentScope, onScopeDispose } from 'vue'

// 泛型约束需宽松参数列表，否则无法包装任意回调签名
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any

/**
 * 节流 hook
 * @returns throttle(fn, delay?)：返回节流函数（首次调用后 delay 毫秒执行，窗口内后续调用忽略）
 */
export function useThrottle() {
	/** 各节流函数的定时器重置器：作用域销毁时统一清理并复位闭包状态 */
	const resets = new Set<() => void>()

	const throttle = <T extends AnyFn>(fn: T, delay = 500) => {
		let timer: ReturnType<typeof setTimeout> | null = null
		const reset = (): void => {
			if (!timer) return
			clearTimeout(timer)
			timer = null
		}
		resets.add(reset)
		return function (this: ThisParameterType<T>, ...args: Parameters<T>): void {
			if (timer) return
			timer = setTimeout(() => {
				timer = null
				fn.apply(this, args)
			}, delay)
		}
	}

	// 组件 / effectScope 销毁时清理未执行的节流回调；重置 timer 以便后续复用不会永久静默
	if (getCurrentScope()) {
		onScopeDispose(() => {
			resets.forEach((reset) => reset())
			resets.clear()
		})
	}

	return { throttle }
}
