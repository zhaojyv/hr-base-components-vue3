<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/pdf-page.vue
 * @Description  : PDF 分页预览（pdf-vue3，重依赖由宿主安装）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		:loading="loading"
		@closed="handleClosed"
	>
		<PDF
			:src="props.url"
			:page="current"
			:scroll-threshold="0"
			:show-page-tooltip="false"
			class="previewPdf"
			@on-pdf-init="handlePdfInit"
			@on-page-change="handlePageChange"
			@on-complete="handleComplete"
			@on-error="handleError"
		/>
		<template #footer>
			<el-config-provider :locale="locale">
				<el-pagination
					v-show="showPage"
					v-model:current-page="current"
					background
					:page-size="1"
					:total="total"
					layout="total, prev, pager, next, jumper"
					hide-on-single-page
					@current-change="handleCurrentChange"
				/>
			</el-config-provider>
		</template>
	</PreviewShell>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElConfigProvider, ElMessage, ElPagination } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import PDF from 'pdf-vue3'
import PreviewShell from './PreviewShell.vue'

defineOptions({ name: 'PdfPagePreview' })

/** pdf-vue3 初始化回调载荷（_pdfInfo.numPages 为总页数） */
interface PdfInitPayload {
	_pdfInfo?: { numPages?: number }
}

const props = defineProps({
	/** PDF 文件地址 */
	url: {
		type: String,
		default: ''
	},
	/** 文件名（保存时使用） */
	name: {
		type: String,
		default: ''
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器 */
	closed: []
}>()

const locale = zhCn
const loading = ref(false)
const current = ref(1)
const total = ref(0)
const showPage = ref(false)

watch(
	() => props.url,
	(newVal) => {
		if (!newVal) return
		loading.value = true
	},
	{
		immediate: true
	}
)

/** 页码变更（分页器） */
const handleCurrentChange = (val: number): void => {
	current.value = val
}

/** PDF 初始化完成：展示分页器并回填总页数 */
const handlePdfInit = (payload: PdfInitPayload): void => {
	showPage.value = true
	total.value = payload?._pdfInfo?.numPages || 0
	loading.value = false
}

/** 文档加载完成：兜底复位 loading（首屏滚动渲染较慢时 onPdfInit 可能晚于文档就绪） */
const handleComplete = (): void => {
	loading.value = false
}

/** 文档加载/渲染失败：复位 loading 并提示，避免遮罩一直停留 */
const handleError = (error: Error): void => {
	console.error('[BasePreview] PDF 加载失败', error)
	loading.value = false
	showPage.value = false
	ElMessage.error('PDF 文件解析失败')
}

/** 页码变更（滚动/翻页组件回传） */
const handlePageChange = (page: number): void => {
	current.value = page
}

const handleClosed = (): void => {
	showPage.value = false
	current.value = 1
	total.value = 0
	loading.value = false
	emit('closed')
}
</script>

<style scoped lang="scss">
.previewPdf {
	height: 100%;
}
</style>
