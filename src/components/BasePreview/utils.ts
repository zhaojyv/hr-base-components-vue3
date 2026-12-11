/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/utils.ts
 * @Description  : BasePreview 工具方法（文件类型判定、文件名解析、地址协议校验、预览器类型）
 *
 */

import { ElMessage } from 'element-plus'

/** 可在线预览的图片扩展名 */
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'jfif', 'bmp', 'dpg']

/** 允许预览的地址协议（页面内相对地址按当前页面协议解析） */
const SAFE_PROTOCOLS = ['http:', 'https:', 'blob:', 'data:']

/**
 * 取文件扩展名（小写）
 * @param url 文件名或文件地址
 * @returns 扩展名；无扩展名返回空串
 */
export function getFileExtension(url: string): string {
	if (!url) return ''
	// 先剔除查询串与哈希，避免 ?v=1.2 之类被当成扩展名
	const path = url.split(/[?#]/)[0]
	const name = path.split('/').pop() || ''
	const dotIndex = name.lastIndexOf('.')
	return dotIndex > -1 ? name.slice(dotIndex + 1).toLowerCase() : ''
}

/**
 * 是否图片文件（入参可以是文件名、地址或裸扩展名）
 * @param value 文件名/地址/扩展名
 */
export function isImage(value: string): boolean {
	if (!value) return false
	const extension = /[./]/.test(value) ? getFileExtension(value) : value.toLowerCase()
	return IMAGE_EXTENSIONS.includes(extension)
}

/** 是否浏览器环境（SSR 下不执行预览逻辑） */
export const isClient = typeof window !== 'undefined'

/**
 * 解析用于类型判定与保存的文件名
 * 传入 fileName 无扩展名时回退 fileUrl 的扩展名（如 fileName='考勤报表'、fileUrl 以 .pdf 结尾 → '考勤报表.pdf'），
 * 保证判型与保存名使用同一个字符串
 * @param fileName 调用方传入的文件名（可缺省）
 * @param fileUrl 文件地址
 * @returns 最终文件名；两者都没有可用信息时返回空串
 */
export function resolveFileName(fileName: string | undefined, fileUrl: string): string {
	// 地址最后一段可作为缺省文件名（先剔除查询串与哈希）
	const urlName = (fileUrl || '').split(/[?#]/)[0].split('/').pop() || ''
	// 末尾的点会拼出 report..pdf，先剔除
	const name = ((fileName || '').trim() || urlName).replace(/\.+$/, '')
	if (!name) return ''
	const extension = getFileExtension(name) || getFileExtension(fileUrl || '')
	// 文件名无扩展名时补齐，避免保存出无类型文件、也避免按空扩展名走「不支持预览」分支
	if (extension && !getFileExtension(name)) return `${name}.${extension}`
	return name
}

/**
 * 校验预览地址协议是否在白名单内（https?/blob/data），拦截 javascript:、file: 等可执行/本地协议
 * @param url 文件地址（可为相对地址）
 * @returns 是否允许预览
 */
export function isSafeResourceUrl(url: string): boolean {
	if (!url) return false
	try {
		// 相对地址按当前页面地址解析，得到 http(s) 协议
		const parsed = new URL(url, isClient ? window.location.href : undefined)
		return SAFE_PROTOCOLS.includes(parsed.protocol.toLowerCase())
	} catch {
		// 无法解析的地址（含非法协议）一律拒绝
		return false
	}
}

/** @js-preview/pdf 初始化回调（pdf 的解析失败只能通过该回调感知） */
export interface JsPreviewCallbacks {
	/** 解析/渲染失败 */
	onError?: (error: unknown) => void
	/** 渲染完成 */
	onRendered?: () => void
}

/**
 * @js-preview/pdf|docx|excel 实例的统一能力（依据各包 lib/index.d.ts：preview 返回 Promise，save/destroy 必选）
 * 注意：@js-preview/pdf 的 preview 实现未 return Promise，统一通过 runPreview 兼容两种返回值
 */
export interface JsPreviewer {
	/** 解析并渲染文件 */
	preview: (url: string) => Promise<unknown> | void
	/** 保存文件 */
	save: (name?: string) => void
	/** 释放 pdf.js worker / DOM 资源 */
	destroy: () => void
}

/** runPreview 选项 */
export interface RunPreviewOptions {
	/** 失败提示文案 */
	errorMessage?: string
	/** 调用结束（成功或失败）后执行，用于复位 loading */
	onSettled?: () => void
}

/**
 * 调用预览器 preview，统一处理失败提示与加载态（pdf/docx/excel 三处口径一致）
 * @param previewer 预览器实例
 * @param url 文件地址
 * @param options 失败文案与结束回调
 */
export function runPreview(previewer: JsPreviewer, url: string, options: RunPreviewOptions = {}): void {
	const settled = (): void => {
		options.onSettled?.()
	}
	const failed = (error: unknown): void => {
		const message = options.errorMessage || '文件解析失败'
		console.error(`[BasePreview] ${message}`, error)
		ElMessage.error(message)
		settled()
	}
	const result: unknown = previewer.preview(url)
	// 各库返回值不一致：@js-preview/pdf 不返回 Promise，结果只能由初始化回调通知，此时不能在此复位加载态
	if (!result || typeof (result as Promise<unknown>).then !== 'function') return
	void (result as Promise<unknown>).then(settled, failed)
}
