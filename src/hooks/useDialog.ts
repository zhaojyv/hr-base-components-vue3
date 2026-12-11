/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 12:10:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 12:10:00
 * @FilePath     : /hr-base-components-vue3/src/hooks/useDialog.ts
 * @Description  : 命令式弹窗 hook：将组件挂载到独立 Vue 应用中，关闭后自动卸载并清理
 *
 */

import { createApp, h, type App, type Component, type VNodeChild } from 'vue'
import ElementPlus from 'element-plus'
import BaseDialog from '../components/BaseDialog/index.vue'

/** 异步组件加载器（返回模块，取 default） */
export type DialogComponentLoader = () => Promise<{ default: Component }>

/** 弹窗内容组件：组件对象或异步加载器 */
export type DialogComponentInput = Component | DialogComponentLoader

/** 动态插槽：default 传给内容组件，footer 作为弹窗底部插槽 */
export interface UseDialogSlots {
	default?: () => VNodeChild
	footer?: () => VNodeChild
	[name: string]: (() => VNodeChild) | undefined
}

/** 弹窗配置：除以下字段外的属性原样透传给 BaseDialog（如 title / width / showConfirm） */
export interface UseDialogOptions {
	/** 弹窗容器 id（缺省自动生成） */
	id?: string
	/** 内容组件（也可通过 showDialog 第二参数传入） */
	component?: DialogComponentInput
	/** 传给内容组件的 props */
	props?: Record<string, unknown>
	/** 动态插槽 */
	slots?: UseDialogSlots
	/** 关闭回调（弹窗关闭或调用 closeDialog 时触发一次） */
	callback?: () => void
	[key: string]: unknown
}

interface DialogInstance {
	el: HTMLElement
	app: App
	callback?: () => void
}

/** 弹窗实例注册表：按 id 管理，关闭后删除避免泄漏 */
const dialogInstances = new Map<string, DialogInstance>()
let dialogUid = 0

/** 解析内容组件：函数按异步加载器处理（与源实现一致） */
async function resolveDialogComponent(input?: DialogComponentInput | null): Promise<Component | null> {
	if (!input) return null
	if (typeof input !== 'function') return input
	try {
		const module = await (input as DialogComponentLoader)()
		return module?.default || null
	} catch (error) {
		console.error('[useDialog] 内容组件加载失败', error)
		return null
	}
}

/** 销毁弹窗实例：卸载应用、移除容器、触发一次关闭回调 */
function destroyDialog(id: string, invokeCallback = true): void {
	const instance = dialogInstances.get(id)
	if (!instance) return
	dialogInstances.delete(id)
	instance.app.unmount()
	instance.el.remove()
	if (invokeCallback) instance.callback?.()
}

/**
 * 命令式弹窗
 * @returns showDialog（弹窗并返回 id）、createDialog / creatDialog（从 options 读取组件与插槽）、closeDialog（按 id 关闭）
 */
export function useDialog() {
	/**
	 * 弹出弹窗，将组件渲染到 BaseDialog 中
	 * @param options 弹窗配置（BaseDialog 属性 + props/slots/callback）
	 * @param component 内容组件；缺省读取 options.component
	 * @param slots 额外插槽（与 options.slots 合并，优先级更高）
	 * @returns 弹窗 id（SSR 或组件无效时返回空串）
	 */
	const showDialog = async (
		options: UseDialogOptions = {},
		component: DialogComponentInput | null = null,
		slots: UseDialogSlots = {}
	): Promise<string> => {
		if (typeof document === 'undefined') {
			console.warn('[useDialog] 非浏览器环境不可创建弹窗')
			return ''
		}
		const comp = await resolveDialogComponent(component || options.component)
		if (!comp) {
			console.error('[useDialog] 未提供可用的内容组件')
			return ''
		}
		const id = options.id || `base-dialog-${++dialogUid}`
		// 重复 id：先清理旧实例，避免同 id 弹窗叠加与实例表残留
		destroyDialog(id, false)
		const { component: _component, props, slots: optionSlots, callback, id: _id, ...dialogProps } = options
		const finalSlots: UseDialogSlots = { ...(optionSlots || {}), ...slots }
		const innerSlots: UseDialogSlots = {}
		Object.keys(finalSlots).forEach((name) => {
			const fn = finalSlots[name]
			if (name !== 'footer' && typeof fn === 'function') innerSlots[name] = fn
		})

		const el = document.createElement('div')
		el.id = id
		document.body.appendChild(el)
		const app = createApp({
			render() {
				const dialogSlots: Record<string, () => VNodeChild> = {
					default: () => h(comp, props || {}, innerSlots)
				}
				if (finalSlots.footer) dialogSlots.footer = finalSlots.footer
				return h(
					BaseDialog,
					{
						modelValue: true,
						...dialogProps,
						'onUpdate:modelValue': (visible: boolean) => {
							if (!visible) destroyDialog(id)
						}
					},
					dialogSlots
				)
			}
		})
		// 独立应用需要自行注册 Element Plus（z-index / id 注入等），宿主只需引入 Element Plus 样式
		app.use(ElementPlus)
		dialogInstances.set(id, { el, app, callback })
		app.mount(el)
		return id
	}

	/**
	 * 从 options 中读取组件与插槽后弹出
	 * @param options 弹窗配置（须含 component）
	 */
	const createDialog = async (options: UseDialogOptions = {}): Promise<string> =>
		showDialog(options, options.component || null, options.slots || {})

	/** 兼容源项目拼写 */
	const creatDialog = createDialog

	/**
	 * 按 id 关闭弹窗
	 * @param id 弹窗 id
	 */
	const closeDialog = (id?: string): void => {
		if (id) destroyDialog(id)
	}

	return { showDialog, createDialog, creatDialog, closeDialog }
}
