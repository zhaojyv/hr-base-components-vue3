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
	<el-dialog
		v-model="dialogVisible"
		title="预览"
		append-to-body
		destroy-on-close
		width="90%"
		@closed="handleClosed"
	>
		<div
			v-loading="loading"
			element-loading-text="文件解析中"
			class="previewBody"
		>
			<div
				v-if="fileUrl"
				ref="pdfRef"
				class="previewContainer"
			></div>
			<BaseEmpty v-else />
		</div>
		<template #footer>
			<el-button
				type="primary"
				plain
				@click="dialogVisible = false"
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
	</el-dialog>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import jsPreviewPdf from '@js-preview/pdf'
import BaseEmpty from '../../BaseEmpty/index.vue'

defineOptions({ name: 'PdfPreview' })

/** 预览器能力（@js-preview/pdf 实例） */
interface PdfPreviewer {
	preview: (url: string) => void
	save?: (name: string) => void
	/** 释放 pdf.js worker / 文档资源（不同小版本可能存在差异，按可选处理） */
	destroy?: () => void
}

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

const dialogVisible = ref(false)
const fileUrl = ref('')
const loading = ref(false)
/** 渲染容器（弹框内容随 destroy-on-close 重建，必须用 ref 而非固定 DOM id，保证多实例互不干扰） */
const pdfRef = ref<HTMLElement | null>(null)
const pdfPreviewer = ref<PdfPreviewer | null>(null)

/**
 * PDF 预览初始化
 * @param url PDF 文件地址
 */
const init = (url: string): void => {
	if (!pdfRef.value) return
	loading.value = true
	pdfPreviewer.value = jsPreviewPdf.init(pdfRef.value, {
		onError: (error: unknown) => {
			console.error('[BasePreview] PDF 解析失败', error)
			loading.value = false
			ElMessage.error('PDF 文件解析失败')
		},
		onRendered: (): void => {
			loading.value = false
		}
	})
	pdfPreviewer.value.preview(url)
}

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		fileUrl.value = newVal
		dialogVisible.value = true
		// 弹框内容渲染完成后容器才存在，需等一次 DOM 更新再初始化
		await nextTick()
		init(newVal)
	},
	{
		immediate: true
	}
)

const handleSave = (): void => {
	pdfPreviewer.value?.save?.(props.name)
}

/** 释放预览器实例：入口直接卸载（render(null)）时 @closed 不会触发，必须在此兜底 */
const destroyPreviewer = (): void => {
	pdfPreviewer.value?.destroy?.()
	pdfPreviewer.value = null
}

onBeforeUnmount(destroyPreviewer)

const handleClosed = (): void => {
	destroyPreviewer()
	fileUrl.value = ''
	emit('closed')
}
</script>

<style scoped lang="scss">
.previewBody {
	height: 70vh;
	width: 100%;
	overflow: auto;
}

.previewContainer {
	width: 100%;
	height: 100%;
}
</style>
