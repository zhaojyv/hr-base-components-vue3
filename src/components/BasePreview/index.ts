/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/index.ts
 * @Description  : 文件在线预览入口（按文件类型动态挂载预览组件，关闭后卸载容器并移除）
 *
 */

import { createVNode, nextTick, render, type Component, type VNode } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getFileExtension, isClient, isImage } from './utils'

/** 预览参数 */
export interface PreviewOptions {
	/** 文件地址 */
	fileUrl: string
	/** 文件名（缺省时取地址最后一段，用于保存按钮的文件名与类型判定） */
	fileName?: string
	/** 打开方式：iframe 内嵌预览；window 直接新窗口打开 */
	type?: 'iframe' | 'window'
	/** 是否分页预览 PDF（true 走 pdf-page 分页组件） */
	limit?: boolean
}

/** 预览组件动态加载器 */
type PreviewLoader = () => Promise<{ default: Component }>

/** 当前预览挂载容器 */
let previewContainer: HTMLElement | null = null
/** 当前预览组件 vnode */
let previewVNode: VNode | null = null
/** 预览序号：动态加载期间重复发起预览时丢弃旧任务 */
let previewSeq = 0

/** 卸载当前预览组件并移除挂载容器 */
function destroyPreview(): void {
	if (previewVNode && previewContainer) {
		render(null, previewContainer)
	}
	previewVNode = null
	if (previewContainer?.parentNode) {
		previewContainer.parentNode.removeChild(previewContainer)
	}
	previewContainer = null
}

/** 补全文件名（不修改调用方传入的 options） */
function resolveName(options: PreviewOptions): PreviewOptions & { fileName: string } {
	const fileName = options.fileName || options.fileUrl.split(/[?#]/)[0].split('/').pop() || ''
	return { ...options, fileName }
}

/**
 * 动态加载预览组件并挂载隐藏容器
 * @param loader 预览组件加载器（重依赖随组件按需加载，未安装时不影响其它类型预览）
 * @param options 已补全文件名的预览参数
 */
async function preview(loader: PreviewLoader, options: PreviewOptions & { fileName: string }): Promise<void> {
	const seq = ++previewSeq
	destroyPreview()
	let component: Component
	try {
		const module = await loader()
		component = module.default
	} catch (error) {
		if (seq !== previewSeq) return
		// 动态加载失败通常是宿主未安装对应预览依赖，需显式提示而非静默失败
		console.error('[BasePreview] 预览组件加载失败', error)
		ElMessage.error('预览组件加载失败，请确认已安装对应的预览依赖')
		return
	}
	if (seq !== previewSeq) return
	const container = document.createElement('div')
	document.body.appendChild(container)
	previewContainer = container
	const propsData: Record<string, unknown> = {
		url: options.fileUrl,
		name: options.fileName,
		// 比较容器是否仍为当前预览，避免旧实例关闭时误卸载新预览；延后一帧避免在弹框自身事件栈中销毁组件树
		onClosed: () => {
			nextTick(() => {
				if (previewContainer === container) destroyPreview()
			})
		}
	}
	previewVNode = createVNode(component, propsData)
	render(previewVNode, container)
}

/**
 * 打开文件预览
 * @param options 预览参数（fileUrl 必填）
 */
export function createPreview(options: PreviewOptions): void {
	if (!isClient) return
	if (!options || !options.fileUrl) {
		ElMessage.warning('请传入路径')
		return
	}
	// type 为 iframe 时按内嵌方式预览，为 window 时交由浏览器直接打开
	if (options.type === 'iframe') {
		preview(() => import('./components/iframe.vue'), resolveName(options))
		return
	}
	if (options.type === 'window') {
		window.open(options.fileUrl, '_blank')
		return
	}
	const extension = getFileExtension(options.fileName || options.fileUrl)
	const resolvedOptions = resolveName(options)
	if (isImage(extension)) {
		preview(() => import('./components/image.vue'), resolvedOptions)
	} else if (extension === 'mp4') {
		preview(() => import('./components/video.vue'), resolvedOptions)
	} else if (extension === 'pdf') {
		if (options.limit) {
			preview(() => import('./components/pdf-page.vue'), resolvedOptions)
		} else {
			preview(() => import('./components/pdf.vue'), resolvedOptions)
		}
	} else if (extension === 'docx') {
		preview(() => import('./components/word.vue'), resolvedOptions)
	} else if (extension === 'xlsx') {
		preview(() => import('./components/excel.vue'), resolvedOptions)
	} else {
		ElMessageBox.confirm('该文件暂不支持在线预览，是否下载后查看此文件?', '提示', {
			type: 'warning'
		})
			.then(() => {
				window.open(options.fileUrl, '_blank')
			})
			.catch(() => {
				// 用户取消下载，无需处理
			})
	}
}
