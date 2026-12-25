/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-25 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-25 09:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/command.ts
 * @Description  : 文件预览命令式入口（挂载 BaseDialog 包裹内嵌 BasePreview，关闭后卸载容器并移除）
 *
 */

import { createVNode, nextTick, render, type VNode } from 'vue'
import { ElMessage } from 'element-plus'
import PreviewDialog from './components/PreviewDialog.vue'
import { confirmDownload, isClient, resolvePreview } from './utils'
import type { BasePreviewInstance, PreviewOptions } from './types'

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

/**
 * 打开文件预览（命令式）
 * @param options 预览参数（fileUrl 必填）
 */
export function createPreview(options: PreviewOptions): void {
	if (!isClient) return
	const action = resolvePreview(options)
	if (action.kind === 'invalid') {
		ElMessage.warning(action.message)
		return
	}
	if (action.kind === 'window') {
		// noopener/noreferrer：新窗口无法通过 window.opener 反向控制当前页面
		window.open(action.url, '_blank', 'noopener,noreferrer')
		return
	}
	if (action.kind === 'unsupported') {
		confirmDownload(action.url)
		return
	}
	const seq = ++previewSeq
	destroyPreview()
	const container = document.createElement('div')
	document.body.appendChild(container)
	previewContainer = container
	const vnode = createVNode(PreviewDialog, {
		// 比较容器是否仍为当前预览，避免旧实例关闭时误卸载新预览；延后一帧避免在弹框自身事件栈中销毁组件树
		onClosed: () => {
			nextTick(() => {
				if (previewContainer === container) destroyPreview()
			})
		}
	})
	previewVNode = vnode
	render(vnode, container)
	const exposed = vnode.component?.exposed as Pick<BasePreviewInstance, 'open'> | undefined
	void exposed?.open(options).then((opened) => {
		if (seq !== previewSeq) return
		// 校验失败、加载失败或未支持类型未挂载预览时清理空容器
		if (!opened && previewContainer === container) destroyPreview()
	})
}
