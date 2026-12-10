/*
 * @Description  : 全局适配器管理：install options / setBaseAdapters 注入，组件级 adapter prop 优先
 */

import type { BaseAdapters } from './types/adapters'

/** 全局适配器：多次调用按浅合并增量注入 */
let globalAdapters: BaseAdapters = {}

/** 设置全局适配器（可多次调用，按浅合并） */
export function setBaseAdapters(adapters: Partial<BaseAdapters>): void {
	globalAdapters = { ...globalAdapters, ...adapters }
}

/** 合并组件级适配器：组件 adapter prop 优先于全局配置 */
export function resolveAdapters(local?: Partial<BaseAdapters> | null): BaseAdapters {
	return { ...globalAdapters, ...(local || {}) }
}

/** 取单个适配器；未注入时打印警告，由组件安全降级（不抛错） */
export function getAdapter<K extends keyof BaseAdapters>(
	adapters: BaseAdapters,
	key: K,
	componentName: string
): BaseAdapters[K] | undefined {
	const adapter = adapters[key]
	if (!adapter) {
		console.warn(
			`[hr-base-components-vue3] ${componentName}: 未配置适配器「${String(key)}」，相关功能不可用。` +
				'请通过 app.use(BaseComponentsVue3, { adapters }) 或组件 adapter prop 注入。'
		)
	}
	return adapter
}
