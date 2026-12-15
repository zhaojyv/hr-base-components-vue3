/*
 * @Description  : 全局配置管理：适配器（install options / setBaseAdapters）与 BaseTable 分页配置（setBaseTableConfig）注入，组件级配置优先
 */

import type { BaseAdapters, BaseTableConfig } from './types/adapters'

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

/** BaseTable 分页配置默认值 */
const DEFAULT_TABLE_CONFIG: BaseTableConfig = {
	dataPath: 'resultData',
	totalPath: 'total',
	pageNoKey: 'pageNum',
	pageSizeKey: 'pageSize'
}

/** BaseTable 全局分页配置：多次调用按浅合并增量注入 */
let globalTableConfig: Partial<BaseTableConfig> = {}

/** 将 source 中非 undefined 的键写入 target（undefined 不覆盖已有配置） */
function assignDefined(target: Partial<BaseTableConfig>, source?: Partial<BaseTableConfig>): void {
	if (!source) return
	Object.keys(source).forEach((key) => {
		const k = key as keyof BaseTableConfig
		const val = source[k]
		if (val !== undefined) (target as Record<string, unknown>)[k] = val
	})
}

/** 设置 BaseTable 全局分页配置（可多次调用，按浅合并；undefined 值不覆盖已有配置）；组件 props 优先级更高 */
export function setBaseTableConfig(config: Partial<BaseTableConfig>): void {
	const next = { ...globalTableConfig }
	assignDefined(next, config)
	globalTableConfig = next
}

/** 运行时合并：组件 props > 全局配置 > 默认值 */
export function resolveTableConfig(local?: Partial<BaseTableConfig>): BaseTableConfig {
	const config = { ...DEFAULT_TABLE_CONFIG, ...globalTableConfig }
	assignDefined(config, local)
	return config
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
