/*
 * @Description  : 文档站主题：注册 Element Plus、组件库与模拟适配器，提供在线预览能力
 */
import DefaultTheme from 'vitepress/theme'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
// Element Plus 暗色变量（html.dark 选择器，与 VitePress 暗色切换的 html.dark 类一致），让在线预览随站点主题切换暗色
import 'element-plus/theme-chalk/dark/css-vars.css'
import { routerKey } from 'vue-router'
// 注册 src/assets/svg 内置图标 sprite（BaseIcon 在线预览）
import 'virtual:svg-icons-register'
import BaseComponentsVue3 from '../../../src/index'
import { mockAdapters } from './mock'
import './style.css'

/** 解析路由目标为可跳转路径（仅文档预览需要的字符串 / { path } 两种） */
function resolveDemoPath(to: unknown): string | null {
	if (typeof to === 'string') return to
	if (to && typeof to === 'object') {
		const path = (to as { path?: unknown }).path
		if (typeof path === 'string') return path
	}
	return null
}

/**
 * 文档站路由代理：文档站自身的路由实例与库使用的 vue-router 不是同一注入 key，
 * 这里提供最小实现，保证 BaseBack 等组件在预览中不产生注入警告并可正常后退。
 */
const demoRouter = {
	go(delta = -1) {
		if (typeof window !== 'undefined') window.history.go(delta)
	},
	push(to: unknown) {
		const path = resolveDemoPath(to)
		if (typeof window !== 'undefined' && path) window.location.assign(path)
	},
	replace(to: unknown) {
		const path = resolveDemoPath(to)
		if (typeof window !== 'undefined' && path) window.location.replace(path)
	}
}

export default {
	extends: DefaultTheme,
	enhanceApp({ app }: { app: import('vue').App }) {
		app.use(ElementPlus, { locale: zhCn })
		app.use(BaseComponentsVue3, { adapters: mockAdapters })
		app.provide(routerKey, demoRouter as never)
	}
}
