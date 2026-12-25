/*
 * @Description  : hr-base-components-vue3 组件库入口：Vue 插件 install + 具名导出 + 适配器配置
 */

import type { App } from 'vue'
import { components } from './components'
import { setBaseAdapters, setBaseTableConfig } from './config'
import { setTheme, DEFAULT_THEME_COLOR } from './utils/theme'
import type { BaseComponentsOptions } from './types/adapters'

export * from './types/adapters'
export { setBaseAdapters, setBaseTableConfig } from './config'
export { setTheme, DEFAULT_THEME_COLOR } from './utils/theme'
export { hexToRgb, rgbToHex, getLightColor, getDarkColor } from './utils/color'
export * from './components'
export { createPreview } from './components/BasePreview/command'
export type { BasePreviewInstance, PreviewOptions } from './components/BasePreview/types'
export * from './hooks'
export * from './utils/permission'

// 组件配套类型（宿主按需导入：表单 schema、班次选项等）
export type { BaseFormSchema, BaseFormData, EditSchemaItem } from './components/BaseForm/components'
export type { DisabledShift, ShiftId, ShiftOption, ShiftValue } from './components/BaseShiftSelect/utils'
export type { UnitOption } from './components/BaseUnitSearch/types'

/**
 * Vue 插件安装：注入适配器并全局注册全部 Base 组件
 * @param app Vue 应用实例
 * @param options 安装选项（全局适配器 / BaseTable 分页配置）
 */
const install = (app: App, options?: BaseComponentsOptions): void => {
	if (!app || typeof app.component !== 'function') {
		console.error('[hr-base-components-vue3] 无效的 App 实例')
		return
	}
	if (options?.adapters) {
		setBaseAdapters(options.adapters)
	}
	if (options?.table) {
		setBaseTableConfig(options.table)
	}
	// 默认应用库主题色（#9547ec），可通过 options.themeColor 或后续 setTheme 覆盖
	setTheme(options?.themeColor || DEFAULT_THEME_COLOR)
	Object.keys(components).forEach((name) => {
		app.component(name, components[name])
	})
}

export default { install, components }
