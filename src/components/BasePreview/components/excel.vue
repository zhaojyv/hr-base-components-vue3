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
				ref="excelRef"
				class="previewContainer"
			></div>
			<BaseEmpty v-else />
		</div>
		<template #footer>
			<el-button
				type="primary"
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
import jsPreviewExcel from '@js-preview/excel'
import '@js-preview/excel/lib/index.css'
import BaseEmpty from '../../BaseEmpty/index.vue'

defineOptions({ name: 'ExcelPreview' })

/** 预览器能力（@js-preview/excel 实例） */
interface ExcelPreviewer {
	preview: (url: string) => Promise<void>
	save?: (name: string) => void
	destroy: () => void
}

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

const dialogVisible = ref(false)
const fileUrl = ref('')
const loading = ref(false)
/** 渲染容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const excelRef = ref<HTMLElement | null>(null)
let excelPreviewer: ExcelPreviewer | null = null

/**
 * Excel 预览
 * @param url xlsx 文件地址
 */
const init = (url: string): void => {
	if (!excelRef.value) return
	loading.value = true
	excelPreviewer = jsPreviewExcel.init(excelRef.value) as ExcelPreviewer
	excelPreviewer
		.preview(url)
		.then(() => {
			loading.value = false
		})
		.catch((error: unknown) => {
			console.error('[BasePreview] Excel 解析失败', error)
			loading.value = false
			ElMessage.error('Excel 文件解析失败')
		})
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
	excelPreviewer?.save?.(props.name)
}

const handleClosed = (): void => {
	excelPreviewer?.destroy()
	excelPreviewer = null
	fileUrl.value = ''
	emit('closed')
}

// 入口重复预览时会直接卸载组件（render(null)），此时 @closed 不触发，需在此释放预览器
onBeforeUnmount(() => {
	excelPreviewer?.destroy()
	excelPreviewer = null
})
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
