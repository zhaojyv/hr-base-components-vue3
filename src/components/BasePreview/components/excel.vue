<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/excel.vue
 * @Description  : Excel（xlsx）预览（@js-preview/excel，重依赖由宿主安装）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		:loading="loading"
		@closed="handleClosed"
	>
		<div
			ref="excelRef"
			class="previewContainer"
		></div>
		<template #footer="{ close }">
			<el-button
				type="primary"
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
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElButton } from 'element-plus'
import jsPreviewExcel from '@js-preview/excel'
import '@js-preview/excel/lib/index.css'
import PreviewShell from './PreviewShell.vue'
import { runPreview, type JsPreviewer } from '../utils'

defineOptions({ name: 'ExcelPreview' })

const props = defineProps({
	/** xlsx 文件地址 */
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
/** 渲染容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const excelRef = ref<HTMLElement | null>(null)
let excelPreviewer: JsPreviewer | null = null

/**
 * Excel 预览
 * @param url xlsx 文件地址
 */
const init = (url: string): void => {
	if (!excelRef.value) return
	loading.value = true
	const previewer = jsPreviewExcel.init(excelRef.value) as JsPreviewer
	excelPreviewer = previewer
	// preview 返回 Promise：失败有提示，成功/失败都复位 loading，避免遮罩卡死或出现未捕获拒绝
	runPreview(previewer, url, {
		errorMessage: 'Excel 文件解析失败',
		onSettled: () => {
			loading.value = false
		}
	})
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
	excelPreviewer?.save(props.name)
}

/** 释放预览器：关闭与入口直接卸载（render(null)）两条路径都要走到 */
const destroyPreviewer = (): void => {
	excelPreviewer?.destroy()
	excelPreviewer = null
}

const handleClosed = (): void => {
	destroyPreviewer()
	loading.value = false
	emit('closed')
}

onBeforeUnmount(destroyPreviewer)
</script>

<style scoped lang="scss">
.previewContainer {
	width: 100%;
	height: 100%;
}
</style>
