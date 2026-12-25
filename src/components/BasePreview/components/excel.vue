<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-25 16:03:47
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/excel.vue
 * @Description  : Excel（xlsx / xls）预览（@js-preview/excel，重依赖由宿主安装；xls 由内置 SheetJS 转换后渲染）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		:loading="loading"
	>
		<div
			ref="excelRef"
			class="previewContainer"
		></div>
	</PreviewShell>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import jsPreviewExcel from '@js-preview/excel'
import '@js-preview/excel/lib/index.css'
import PreviewShell from './PreviewShell.vue'
import { runPreview, type JsPreviewer } from '../utils'

defineOptions({ name: 'ExcelPreview' })

const props = defineProps({
	/** Excel 文件地址（xlsx / xls） */
	url: {
		type: String,
		default: ''
	},
	/** 文件名（含扩展名，用于判定 xls 转换） */
	name: {
		type: String,
		default: ''
	}
})

const loading = ref(false)
/** 渲染容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const excelRef = ref<HTMLElement | null>(null)
let excelPreviewer: JsPreviewer | null = null

/** 释放预览器：组件卸载时释放解析资源 */
const destroyPreviewer = (): void => {
	excelPreviewer?.destroy()
	excelPreviewer = null
}

/**
 * Excel 预览
 * @param url xlsx 文件地址
 */
const init = (url: string): void => {
	if (!excelRef.value) return
	destroyPreviewer()
	loading.value = true
	// xls 为旧版二进制格式，@js-preview/excel 需开启 xls 选项先转成 xlsx 再渲染（该选项未在包类型中声明）
	const options = { xls: /\.xls$/i.test(props.name || url) } as unknown as Parameters<typeof jsPreviewExcel.init>[1]
	const previewer = jsPreviewExcel.init(excelRef.value, options) as JsPreviewer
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
		// 容器渲染完成后才能初始化，需等一次 DOM 更新
		await nextTick()
		init(newVal)
	},
	{
		immediate: true
	}
)

onBeforeUnmount(destroyPreviewer)
</script>

<style scoped lang="scss">
.previewContainer {
	width: 100%;
	height: 100%;
}
</style>
