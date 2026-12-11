/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 13:40:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 13:40:00
 * @FilePath     : /hr-base-components-vue3/src/utils/theme.ts
 * @Description  : 主题色配置：写入 Element Plus 主色及 light/dark 衍生变量
 *
 */

import { getDarkColor, getLightColor } from './color'

/** 默认主题色 */
export const DEFAULT_THEME_COLOR = '#9547ec'

/**
 * 设置 Element Plus 主题色（写入 --el-color-primary 与 light/dark 1-9 衍生变量）
 * @param theme 主色，缺省为 DEFAULT_THEME_COLOR（#9547ec）；SSR 环境跳过 DOM 操作
 */
export function setTheme(theme: string = DEFAULT_THEME_COLOR): void {
	if (typeof document === 'undefined') return
	const root = document.documentElement
	root.style.setProperty('--el-color-primary', theme)
	for (let i = 1; i <= 9; i++) {
		root.style.setProperty(`--el-color-primary-light-${i}`, getLightColor(theme, i / 10))
		root.style.setProperty(`--el-color-primary-dark-${i}`, getDarkColor(theme, i / 10))
	}
}
