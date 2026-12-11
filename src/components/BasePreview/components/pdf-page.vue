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
			<PDF
				v-if="fileUrl"
				:src="fileUrl"
				:page="current"
				:scroll-threshold="0"
				:show-page-tooltip="false"
				class="previewPdf"
				@on-pdf-init="handlePdfInit"
				@on-page-change="handlePageChange"
			/>
			<BaseEmpty v-else />
		</div>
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
	</el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import PDF from 'pdf-vue3'
import BaseEmpty from '../../BaseEmpty/index.vue'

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
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器 */
	closed: []
}>()

const locale = zhCn
const dialogVisible = ref(false)
const loading = ref(false)
const current = ref(1)
const total = ref(0)
const showPage = ref(false)
/** 预览地址：统一由 url prop 驱动（原实现 show() 写入未声明的 src，导致直接调用时预览空白） */
const fileUrl = ref('')

watch(
	() => props.url,
	(newVal) => {
		if (!newVal) return
		loading.value = true
		fileUrl.value = newVal
		dialogVisible.value = true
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

/** 页码变更（滚动/翻页组件回传） */
const handlePageChange = (page: number): void => {
	current.value = page
}

const handleClosed = (): void => {
	showPage.value = false
	current.value = 1
	total.value = 0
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

.previewPdf {
	height: 100%;
}
</style>
