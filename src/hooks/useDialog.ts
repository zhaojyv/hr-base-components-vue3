/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 12:10:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 13:10:00
 * @FilePath     : /hr-base-components-vue3/src/hooks/useDialog.ts
 * @Description  : 命令式弹窗 hook：组件挂载到独立 Vue 应用中，按 id 管理实例；
 *                 支持确认 / 关闭前自定义拦截（可异步）；关闭保留退场动画，宿主卸载时清理
 *
 */

import { createApp, h, getCurrentScope, onScopeDispose, ref, type App, type Component, type VNodeChild } from 'vue'
import ElementPlus from 'element-plus'
import BaseDialog from '../components/BaseDialog/index.vue'

/** 异步组件加载器（返回模块或组件本身） */
export type DialogComponentLoader = () => Promise<{ default: Component } | Component>

/** 弹窗内容组件：同步组件、异步加载函数，或直接传入的 Promise（如 import()） */
export type DialogComponentInput = Component | DialogComponentLoader | Promise<{ default: Component } | Component>

/** 确认 / 关闭拦截函数：返回 false 阻止操作，其余（含 undefined）放行；支持 Promise */
export type DialogBeforeHook = () => boolean | void | Promise<boolean | void>

/** 动态插槽：title / footer 作用于弹窗外壳，其余插槽传给内容组件 */
export interface UseDialogSlots {
	/** 弹窗标题插槽（替代 BaseDialog 的 title 属性） */
	title?: () => VNodeChild
	/** 弹窗底部插槽（替代 BaseDialog 默认按钮区） */
	footer?: () => VNodeChild
	/** 其余插槽传给内容组件 */
	[name: string]: (() => VNodeChild) | undefined
}

/** 弹窗配置：除以下字段外的属性原样透传给 BaseDialog（如 title / width / showConfirm） */
export interface UseDialogOptions {
	/** 内容组件（createDialog 从该字段读取；showDialog 通过第一参数传入）；无参函数按异步加载器处理 */
	component?: DialogComponentInput
	/** 传给内容组件的 props */
	props?: Record<string, unknown>
	/** 动态插槽 */
	slots?: UseDialogSlots
	/** 弹窗层级（透传 el-dialog 的 z-index）；缺省由 Element Plus 自动递增，后打开的弹窗在上层 */
	zIndex?: number
	/** 关闭回调（弹窗关闭、closeDialog 或 closeAllDialog 时触发一次） */
	callback?: () => void
	/** 点击「确定」时的原业务回调（入参为关闭函数，可控制关闭时机） */
	confirm?: (done: () => void) => void | Promise<void>
	/** 用户取消回调：点击默认「关闭」按钮或右上角关闭时触发；确认关闭与 closeDialog / closeAllDialog 不触发，也不拦截关闭 */
	close?: () => void
	/** 确认前拦截：返回 false（或抛错）阻止「确定」动作；拦截通过后执行 confirm，未提供 confirm 时默认关闭 */
	beforeConfirm?: DialogBeforeHook
	/** 关闭前拦截：返回 false（或抛错）阻止关闭；作用于右上角关闭、默认关闭按钮及 closeDialog / closeAllDialog（force 除外） */
	beforeClose?: DialogBeforeHook
	[key: string]: unknown
}

/** 命令式弹窗对外方法 */
export interface UseDialogReturn {
	showDialog: (
		component?: DialogComponentInput | null,
		options?: UseDialogOptions,
		slots?: UseDialogSlots
	) => Promise<string>
	createDialog: (options?: UseDialogOptions) => Promise<string>
	/** 按 id 关闭；force=true 跳过 beforeClose 拦截。返回是否已触发关闭 */
	closeDialog: (id?: string, force?: boolean) => Promise<boolean>
	/** 关闭当前页面的全部弹窗实例（跨 useDialog() 实例）；force=true 跳过 beforeClose 拦截 */
	closeAllDialog: (force?: boolean) => Promise<void>
}

interface DialogInstance {
	el: HTMLElement
	app: App
	callback?: () => void
	/** 关闭（执行 beforeClose 拦截，保留退场动画）；返回是否已触发关闭 */
	close: () => Promise<boolean>
	/** 跳过拦截直接关闭（保留退场动画） */
	forceClose: () => void
	/** 关闭拦截进行中，忽略重复关闭请求 */
	closing: boolean
	/** 确认流程进行中，忽略重复确认请求 */
	confirming: boolean
	/** 下一次 UI 关闭由确认触发：跳过取消回调（非 beforeConfirm 场景仍需 beforeClose） */
	confirmInitiated: boolean
	/** confirm 流程触发的关闭跳过 beforeClose（beforeConfirm 已拦截过） */
	skipBeforeCloseOnce: boolean
	/** 关闭动画兜底定时器（动画事件丢失时强制清理） */
	closedTimer?: ReturnType<typeof setTimeout>
	/** 创建该实例的 hook 作用域（用于卸载清理） */
	owner: Set<string>
}

/** 关闭动画兜底时长：动画事件未触发时强制卸载 */
const CLOSE_FALLBACK_MS = 500

/** 弹窗实例注册表：按 id 管理，关闭后删除避免泄漏 */
const dialogInstances = new Map<string, DialogInstance>()
/** 异步组件加载中的 id */
const loadingDialogs = new Set<string>()
/** 加载期间被关闭请求取消的 id */
const cancelledDialogs = new Set<string>()
let dialogUid = 0

/** 判断入参是组件对象还是异步加载器（函数组件带 render/setup/__name 或形参，按组件处理） */
function isComponentInput(input: Component | DialogComponentLoader): boolean {
	if (typeof input !== 'function') return true
	const fn = input as unknown as { length: number; render?: unknown; setup?: unknown; __name?: string }
	return fn.length > 0 || 'render' in fn || 'setup' in fn || '__name' in fn
}

/** 是否为 Promise / thenable（如 import() 返回值） */
function isThenable(input: unknown): input is Promise<{ default: Component } | Component> {
	return !!input && typeof (input as { then?: unknown }).then === 'function'
}

/** 归一异步结果：模块取 default，组件对象原样返回 */
function normalizeComponentResult(result: unknown): Component | null {
	if (!result) return null
	if (typeof result === 'object' && 'default' in (result as Record<string, unknown>)) {
		return ((result as { default?: Component }).default || null) as Component | null
	}
	return result as Component
}

/** 解析内容组件：同步组件直接返回，异步加载函数与 Promise 等待解析 */
async function resolveDialogComponent(input?: DialogComponentInput | null): Promise<Component | null> {
	if (!input) return null
	if (isThenable(input)) {
		try {
			return normalizeComponentResult(await input)
		} catch (error) {
			console.error('[useDialog] 内容组件加载失败', error)
			return null
		}
	}
	if (isComponentInput(input as Component | DialogComponentLoader)) return input as Component
	try {
		const result = await (input as DialogComponentLoader)()
		return normalizeComponentResult(result)
	} catch (error) {
		console.error('[useDialog] 内容组件加载失败', error)
		return null
	}
}

/** 执行拦截函数：false 阻止；异常记录后按阻止处理（避免误关导致数据丢失） */
async function runBeforeHook(hook?: DialogBeforeHook): Promise<boolean> {
	if (!hook) return true
	try {
		const result = await hook()
		return result !== false
	} catch (error) {
		console.error('[useDialog] 拦截函数执行失败，已取消本次操作', error)
		return false
	}
}

/** 销毁弹窗实例：清理兜底定时器、卸载应用、移除容器，并按需触发一次关闭回调 */
function destroyDialog(id: string, invokeCallback = true): void {
	const instance = dialogInstances.get(id)
	if (!instance) return
	dialogInstances.delete(id)
	instance.owner.delete(id)
	if (instance.closedTimer) clearTimeout(instance.closedTimer)
	instance.app.unmount()
	instance.el.remove()
	if (invokeCallback) instance.callback?.()
}

/**
 * 命令式弹窗
 * @returns showDialog、createDialog、closeDialog、closeAllDialog
 */
export function useDialog(): UseDialogReturn {
	/** 当前 hook 实例创建的弹窗 id（宿主卸载时统一清理） */
	const ownedIds = new Set<string>()

	/**
	 * 弹出弹窗，将组件渲染到 BaseDialog 中
	 * @param component 内容组件（第一参数）；缺省时回退 options.component
	 * @param options 弹窗配置（BaseDialog 属性 + props/slots/callback/close/confirm/beforeConfirm/beforeClose）
	 * @param slots 额外插槽（与 options.slots 合并，优先级更高）
	 * @returns 弹窗 id；SSR / 组件无效时返回空串，加载期间被取消时返回原 id
	 */
	const showDialog = async (
		component: DialogComponentInput | null = null,
		options: UseDialogOptions = {},
		slots: UseDialogSlots = {}
	): Promise<string> => {
		if (typeof document === 'undefined') {
			console.warn('[useDialog] 非浏览器环境不可创建弹窗')
			return ''
		}
		const id = `base-dialog-${++dialogUid}`
		ownedIds.add(id)
		loadingDialogs.add(id)
		let comp: Component | null = null
		try {
			comp = await resolveDialogComponent(component || options.component)
		} finally {
			loadingDialogs.delete(id)
		}
		// 加载期间被 closeDialog / closeAllDialog / 宿主卸载取消：不再挂载
		if (cancelledDialogs.delete(id)) {
			ownedIds.delete(id)
			return id
		}
		if (!comp) {
			ownedIds.delete(id)
			console.error('[useDialog] 未提供可用的内容组件')
			return ''
		}
		const {
			component: _component,
			props,
			slots: optionSlots,
			callback,
			close: closeCallback,
			modelValue: _modelValue,
			confirm: confirmCallback,
			beforeConfirm,
			beforeClose,
			...dialogProps
		} = options
		const finalSlots: UseDialogSlots = { ...(optionSlots || {}), ...slots }
		const innerSlots: Record<string, () => VNodeChild> = {}
		Object.keys(finalSlots).forEach((name) => {
			const fn = finalSlots[name]
			// title / footer 归属弹窗外壳，其余插槽传给内容组件
			if (name !== 'title' && name !== 'footer' && typeof fn === 'function') innerSlots[name] = fn
		})

		const el = document.createElement('div')
		el.id = id
		document.body.appendChild(el)
		const visible = ref(true)
		let instance: DialogInstance

		/** 跳过拦截直接关闭：置为不可见走退场动画，启动兜底定时器，等 BaseDialog 的 closed 卸载 */
		const forceClose = (): void => {
			// 已进入退场（visible=false）时不再重复启动定时器，避免重复关闭重置兜底时长
			if (!visible.value) return
			visible.value = false
			if (instance.closedTimer) clearTimeout(instance.closedTimer)
			instance.closedTimer = setTimeout(() => destroyDialog(id), CLOSE_FALLBACK_MS)
		}

		/** 触发用户取消回调：仅通知，异常不影响关闭 */
		const notifyCancel = (): void => {
			if (!closeCallback) return
			try {
				closeCallback()
			} catch (error) {
				console.error('[useDialog] close 回调执行失败', error)
			}
		}

		/** 关闭（先执行 beforeClose 拦截）；fromCancel=true 表示用户取消，关闭开始后触发 close 回调 */
		const close = async (fromCancel = false): Promise<boolean> => {
			// 已进入退场窗口：不再重复执行 beforeClose（避免二次确认弹窗）
			if (!visible.value || instance.closing) return false
			instance.closing = true
			try {
				const allowed = await runBeforeHook(beforeClose)
				if (!allowed) return false
				// 拦截期间宿主卸载 / 实例被关闭：不再继续
				if (!dialogInstances.has(id)) return false
				forceClose()
				if (fromCancel) notifyCancel()
				return true
			} finally {
				instance.closing = false
			}
		}

		/** UI 关闭入口：确认触发的关闭跳过 beforeClose/取消回调；用户取消触发 close 回调 */
		const handleUiClose = (): void => {
			if (instance.skipBeforeCloseOnce) {
				instance.skipBeforeCloseOnce = false
				forceClose()
				return
			}
			if (instance.confirmInitiated) {
				instance.confirmInitiated = false
				void close()
				return
			}
			void close(true)
		}

		/** 确认入口：先执行 beforeConfirm，再执行业务 confirm；未提供 confirm 时默认关闭 */
		const wrappedConfirm = async (done: () => void): Promise<void> => {
			// 确认流程进行中忽略重复请求：避免拦截函数与业务 confirm 被并发执行
			if (instance.confirming) return
			instance.confirming = true
			try {
				if (beforeConfirm) {
					const allowed = await runBeforeHook(beforeConfirm)
					if (!allowed) return
					// 拦截期间实例已被销毁：不再执行确认与关闭
					if (!dialogInstances.has(id)) return
					// 确认已拦截通过：随后由关闭按钮触发的关闭不再重复执行 beforeClose
					const doneOnce = (): void => {
						if (!dialogInstances.has(id)) return
						instance.skipBeforeCloseOnce = true
						done()
					}
					if (confirmCallback) {
						await confirmCallback(doneOnce)
					} else {
						doneOnce()
					}
					return
				}
				if (confirmCallback) {
					// 标记确认来源：随后 done() 触发的 UI 关闭不走取消回调
					const doneByConfirm = (): void => {
						if (!dialogInstances.has(id)) return
						instance.confirmInitiated = true
						done()
					}
					await confirmCallback(doneByConfirm)
				}
			} finally {
				// 异常路径同样复位，避免一次失败后按钮永久失效
				instance.confirming = false
			}
		}

		const app = createApp({
			render() {
				const dialogSlots: Record<string, () => VNodeChild> = {
					default: () => h(comp, props || {}, innerSlots)
				}
				if (finalSlots.title) dialogSlots.title = finalSlots.title
				if (finalSlots.footer) dialogSlots.footer = finalSlots.footer
				return h(
					BaseDialog,
					{
						...dialogProps,
						modelValue: visible.value,
						...(confirmCallback || beforeConfirm ? { confirm: wrappedConfirm } : {}),
						'onUpdate:modelValue': (nextVisible: boolean) => {
							if (!nextVisible) handleUiClose()
						},
						onClosed: () => destroyDialog(id)
					},
					dialogSlots
				)
			}
		})
		// 独立应用需要自行注册 Element Plus：内容组件可直接使用 el-* 组件与 z-index / id 注入
		app.use(ElementPlus)
		instance = {
			el,
			app,
			callback,
			close,
			forceClose,
			closing: false,
			confirming: false,
			confirmInitiated: false,
			skipBeforeCloseOnce: false,
			owner: ownedIds
		}
		dialogInstances.set(id, instance)
		app.mount(el)
		return id
	}

	/**
	 * 按 id 关闭弹窗（默认执行 beforeClose 拦截，保留退场动画）；加载中的弹窗会被取消挂载
	 * @param id 弹窗 id
	 * @param force 是否跳过 beforeClose 拦截
	 * @returns 是否已触发关闭
	 */
	const closeDialog = async (id?: string, force = false): Promise<boolean> => {
		if (!id) return false
		const instance = dialogInstances.get(id)
		if (!instance) {
			if (loadingDialogs.has(id)) cancelledDialogs.add(id)
			return false
		}
		if (force) {
			instance.forceClose()
			return true
		}
		return instance.close()
	}

	/**
	 * 关闭当前页面的全部弹窗实例（跨 useDialog() 实例）
	 * @param force 是否跳过 beforeClose 拦截
	 */
	const closeAllDialog = async (force = false): Promise<void> => {
		const ids = [...new Set([...dialogInstances.keys(), ...loadingDialogs])]
		for (const id of ids) {
			if (dialogInstances.has(id)) {
				await closeDialog(id, force)
			} else if (loadingDialogs.has(id)) {
				cancelledDialogs.add(id)
			}
		}
	}

	// 宿主卸载：立即销毁本实例创建的弹窗，跳过拦截与回调（避免访问已卸载状态）
	if (getCurrentScope()) {
		onScopeDispose(() => {
			ownedIds.forEach((id) => {
				if (dialogInstances.has(id)) {
					destroyDialog(id, false)
				} else if (loadingDialogs.has(id)) {
					cancelledDialogs.add(id)
				}
			})
			ownedIds.clear()
		})
	}

	/**
	 * 从 options 中读取组件与插槽后弹出
	 * @param options 弹窗配置（须含 component）
	 */
	const createDialog = async (options: UseDialogOptions = {}): Promise<string> =>
		showDialog(options.component || null, options, options.slots || {})

	return { showDialog, createDialog, closeDialog, closeAllDialog }
}
