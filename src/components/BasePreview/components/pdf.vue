<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/pdf.vue
 * @Description  : PDF 整篇预览（@js-preview/pdf，重依赖由宿主安装）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		:loading="loading"
		@closed="handleClosed"
	>
		<div
			ref="pdfRef"
			class="previewContainer"
		></div>
		<template #footer="{ close }">
			<el-button
				type="primary"
				plain
				@click="close"
			>
				关闭
			</el-button>
			<el-button
				type="primary"
				@click="handleSave"
			>
				保存
			</el-button>
		</template>
	</PreviewShell>
</template>

<script setup lang="ts">
import { markRaw, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import jsPreviewPdf from '@js-preview/pdf'
import PreviewShell from './PreviewShell.vue'
import { runPreview, type JsPreviewCallbacks, type JsPreviewer } from '../utils'

defineOptions({ name: 'PdfPreview' })

const props = defineProps({
	/** PDF 文件地址 */
	url: {
		type: String,
		default: ''
	},
	/** 保存文件名 */
	name: {
		type: String,
		default: ''
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器 */
	closed: []
}>()

const loading = ref(false)
/** 渲染容器（弹框内容随 destroy-on-close 重建，必须用 ref 而非固定 DOM id，保证多实例互不干扰） */
const pdfRef = ref<HTMLElement | null>(null)
const pdfPreviewer = ref<JsPreviewer | null>(null)

/**
 * PDF 预览初始化
 * @param url PDF 文件地址
 */
const init = (url: string): void => {
	if (!pdfRef.value) return
	loading.value = true
	const callbacks: JsPreviewCallbacks = {
		// @js-preview/pdf 的解析失败只通过该回调抛出，preview() 不会 reject
		onError: (error: unknown) => {
			console.error('[BasePreview] PDF 解析失败', error)
			loading.value = false
			ElMessage.error('PDF 文件解析失败')
		},
		onRendered: (): void => {
			loading.value = false
		}
	}
	const previewer = jsPreviewPdf.init(pdfRef.value, callbacks) as JsPreviewer
	pdfPreviewer.value = markRaw(previewer)
	// 解析结果由上面两个回调通知（preview 不返回 Promise），runPreview 只负责兜住可能的 rejection
	runPreview(previewer, url, { errorMessage: 'PDF 文件解析失败' })
}

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		// 弹框内容渲染完成后容器才存在，需等一次 DOM 更新再初始化
		await nextTick()
		init(newVal)
	},
	{
		immediate: true
	}
)

const handleSave = (): void => {
	pdfPreviewer.value?.save(props.name)
}

/** 释放预览器实例：入口直接卸载（render(null)）时 @closed 不会触发，必须在此兜底 */
const destroyPreviewer = (): void => {
	pdfPreviewer.value?.destroy()
	pdfPreviewer.value = null
}

onBeforeUnmount(destroyPreviewer)

const handleClosed = (): void => {
	destroyPreviewer()
	loading.value = false
	emit('closed')
}
</script>

<style scoped lang="scss">
.previewContainer {
	width: 100%;
	height: 100%;
}
</style>
