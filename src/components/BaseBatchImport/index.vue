<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-09-15
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 14:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseBatchImport/index.vue
 * @Description  : 批量导入/批量删除组件（弹框式，Vue3 + Element Plus）
 *                 支持：文件选择、大小/类型校验、模板下载（自动解析文件名）、导入结果统计与失败明细展示
-->
<template>
	<div class="baseBatchImport">
		<!-- 触发按钮 -->
		<el-button
			type="primary"
			:icon="UploadFilled"
			:disabled="disabled"
			@click="handleOpenDialog"
		>
			{{ text }}
		</el-button>

		<!-- 导入弹框 -->
		<el-dialog
			v-model="dialogVisible"
			:title="text"
			width="540px"
			append-to-body
			:close-on-click-modal="false"
			:before-close="handleDialogBeforeClose"
		>
			<div class="dialogContent">
				<!-- 自定义内容插槽（如导入类型选择） -->
				<div
					v-if="$slots.extra"
					class="extraContent"
				>
					<slot name="extra"></slot>
				</div>

				<!-- 文件选择 -->
				<div class="fileSelect">
					<div class="label">选择文件：</div>
					<div class="uploadWrapper">
						<el-upload
							ref="uploadRef"
							action="#"
							:accept="accept"
							:limit="1"
							:auto-upload="false"
							v-model:file-list="fileList"
							:on-change="handleFileChange"
							:on-remove="handleFileRemove"
							:on-exceed="handleExceed"
							style="width: 100%"
						>
							<el-button
								plain
								:icon="FolderOpened"
							>
								选择文件
							</el-button>
							<template #tip>
								<div class="tipWrapper">
									<!-- 下载模板：次级操作，链接样式 -->
									<div
										v-if="showTemplate && templateApi"
										class="templateDownload"
									>
										<el-button
											link
											type="primary"
											:icon="Download"
											:loading="templateLoading"
											@click.stop.prevent="handleDownloadTemplate"
										>
											{{ templateText || '下载模板' }}
										</el-button>
									</div>
									<!-- 文件大小限制提示 -->
									<div class="el-upload__tip">
										仅支持 xls/xlsx 格式，文件大小不超过 {{ effectiveLimitSize }}MB
									</div>
								</div>
							</template>
						</el-upload>
					</div>
				</div>
			</div>

			<template #footer>
				<span class="dialog-footer">
					<el-button @click="dialogVisible = false">取消</el-button>
					<el-button
						type="primary"
						:loading="loading"
						@click="handleConfirm"
					>
						{{ confirmText }}
					</el-button>
				</span>
			</template>
		</el-dialog>

		<!-- 导入结果弹框 -->
		<ImportResult
			v-model="resultVisible"
			:data="resultData"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, type PropType } from 'vue'
import { ElMessage, type UploadFile, type UploadInstance, type UploadRawFile, type UploadUserFile } from 'element-plus'
import { Download, FolderOpened, UploadFilled } from '@element-plus/icons-vue'
import { downloadFile } from '../../utils/download'
import ImportResult from './components/ImportResult.vue'
import {
	isFileAccepted,
	isFileOversize,
	parseFilenameFromHeaders,
	resolveLimitSize,
	resolveTemplateFilename,
	type ImportResponse,
	type ImportResultData,
	type TemplateFileResponse
} from './utils'

defineOptions({ name: 'BaseBatchImport' })

/** downloadFile 的返回结果（utils/download 暂无类型标注，这里按实际结构声明） */
interface DownloadCheckResult {
	success: boolean
	data?: { message?: string } | null
}

const props = defineProps({
	/** 导入接口方法：接受 FormData，返回 Promise<res> */
	importApi: {
		type: Function as PropType<(formData: FormData) => Promise<ImportResponse>>,
		required: true
	},
	/** 模板下载接口方法：接受 params，返回 Promise<res>（responseType=blob） */
	templateApi: {
		type: Function as PropType<(params: Record<string, unknown>) => Promise<TemplateFileResponse>>,
		default: null
	},
	/** 是否显示下载模板按钮 */
	showTemplate: {
		type: Boolean,
		default: true
	},
	/** 触发按钮文字 */
	text: {
		type: String,
		default: '批量导入'
	},
	/** 下载模板按钮文字 */
	templateText: {
		type: String,
		default: ''
	},
	/** 确定按钮文字 */
	confirmText: {
		type: String,
		default: '确定导入'
	},
	/** 允许上传的文件类型 */
	accept: {
		type: String,
		default: '.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
	},
	/** 文件大小限制，单位 MB（非数字或 <= 0 时按 10MB 处理） */
	limitSize: {
		type: Number,
		default: 10
	},
	/** FormData 中需要携带的额外字段 */
	data: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 模板下载接口 query 参数 */
	templateParams: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 模板下载兜底文件名（响应头未携带 Content-Disposition 时使用） */
	templateName: {
		type: String,
		default: ''
	},
	/** 文件字段名 */
	fileKey: {
		type: String,
		default: 'file'
	},
	/** 禁用状态 */
	disabled: {
		type: Boolean,
		default: false
	}
})

const emit = defineEmits<{
	success: [res: ImportResponse | undefined]
	error: [err: unknown]
}>()

/** 上传组件实例（用于 clearFiles） */
const uploadRef = ref<UploadInstance | null>(null)
/** 导入弹框可见性 */
const dialogVisible = ref(false)
/** 上传组件文件列表（v-model:file-list 双向绑定） */
const fileList = ref<UploadUserFile[]>([])
/** 待导入的原始文件 */
const selectedFile = ref<File | null>(null)
/** 导入请求加载态 */
const loading = ref(false)
/** 模板下载加载态 */
const templateLoading = ref(false)
/** 结果弹框可见性 */
const resultVisible = ref(false)
/** 结果弹框数据 */
const resultData = ref<ImportResultData | null>(null)

/** 生效的文件大小限制（MB）：limitSize 非法时回落默认值，提示文案与实际校验共用 */
const effectiveLimitSize = computed(() => resolveLimitSize(props.limitSize))

/**
 * 打开弹框并重置状态
 */
function handleOpenDialog(): void {
	fileList.value = []
	selectedFile.value = null
	dialogVisible.value = true
	nextTick(() => {
		uploadRef.value && uploadRef.value.clearFiles()
	})
}

/**
 * 弹框关闭前重置（点击遮罩/关闭按钮与导入成功后手动调用均走这里）
 * @param done 关闭弹框的回调（手动调用时可不传）
 */
function handleDialogBeforeClose(done?: () => void): void {
	fileList.value = []
	selectedFile.value = null
	uploadRef.value && uploadRef.value.clearFiles()
	done && done()
}

/**
 * 文件选择变化
 * @param file 当前变化的文件
 * @param files 上传组件完整文件列表
 */
function handleFileChange(file: UploadFile, files: UploadFile[]): void {
	if (isFileOversize(file, props.limitSize)) {
		ElMessage.error(`文件大小不能超过 ${effectiveLimitSize.value}MB`)
		fileList.value = files.filter((f) => f.uid !== file.uid)
		selectedFile.value = null
		return
	}
	// UploadFile 不含 type 字段，优先用 raw 原始文件做 MIME 校验
	if (!isFileAccepted(file.raw || file, props.accept)) {
		ElMessage.error('不支持的文件类型')
		fileList.value = files.filter((f) => f.uid !== file.uid)
		selectedFile.value = null
		return
	}
	selectedFile.value = file.raw || null
	fileList.value = files.slice(-1)
}

/**
 * 文件移除
 * @param file 被移除的文件
 * @param files 移除后剩余的文件列表
 */
function handleFileRemove(file: UploadFile, files: UploadFile[]): void {
	selectedFile.value = null
	fileList.value = files
}

/**
 * 超出 limit 时，用新文件替换旧文件
 * @param files 本次选择的新文件（原始 File 列表）
 */
function handleExceed(files: File[]): void {
	const file = files && (files[0] as UploadRawFile)
	if (!file) return
	if (isFileOversize(file, props.limitSize)) {
		ElMessage.error(`文件大小不能超过 ${effectiveLimitSize.value}MB`)
		return
	}
	if (!isFileAccepted(file, props.accept)) {
		ElMessage.error('不支持的文件类型')
		return
	}
	uploadRef.value && uploadRef.value.clearFiles()
	selectedFile.value = file
	fileList.value = [{ name: file.name, size: file.size, raw: file, uid: file.uid || Date.now() }]
}

/**
 * 确定导入：组装 FormData 调用导入接口，并按返回结果展示统计弹框
 */
async function handleConfirm(): Promise<void> {
	if (!selectedFile.value) {
		ElMessage.warning('请选择要导入的文件')
		return
	}
	if (typeof props.importApi !== 'function') {
		ElMessage.warning('请传入正确的导入接口方法')
		return
	}

	const formData = new FormData()
	formData.append(props.fileKey, selectedFile.value)
	Object.keys(props.data || {}).forEach((key) => {
		const value = props.data[key]
		if (value !== undefined && value !== null) {
			formData.append(key, value as string | Blob)
		}
	})

	loading.value = true
	try {
		const res = await props.importApi(formData)
		// 失败判定：响应为空，或明确返回了非 0 的 status（未返回 status 时保持容错，视为成功）
		if (!res || (res.status !== undefined && res.status !== 0)) {
			ElMessage.error((res && res.message) || '导入失败')
			emit('error', res)
			return
		}

		// 先关闭导入弹框并通知父组件（可能部分成功，仍需刷新列表）
		dialogVisible.value = false
		handleDialogBeforeClose()
		emit('success', res)

		// 根据接口返回展示导入结果（成功/失败条数 + 逐行明细）
		const data = res.data
		const failCount = Number((data && data.failCount) || 0)
		if (data && (failCount > 0 || Array.isArray(data.detailList))) {
			resultData.value = data
			resultVisible.value = true
		} else {
			ElMessage.success('操作成功')
		}
	} catch (err) {
		// 请求拦截器已统一提示错误信息
		emit('error', err)
	} finally {
		loading.value = false
	}
}

/**
 * 下载模板：优先使用 props 指定文件名，其次解析响应头，最后使用兜底文件名
 */
async function handleDownloadTemplate(): Promise<void> {
	if (typeof props.templateApi !== 'function') return
	templateLoading.value = true
	try {
		const res = await props.templateApi(props.templateParams || {})
		const blob = (res && res.data) || res
		const filename = resolveTemplateFilename(res && res.headers, {
			templateName: props.templateName,
			accept: props.accept
		})
		// 下载工具会拦截后端返回的错误 JSON，需等待校验结果再结束加载。
		const result = (await downloadFile(blob, filename)) as DownloadCheckResult
		if (!result.success) {
			ElMessage.error((result.data && result.data.message) || '模板下载失败')
		}
	} catch (err) {
		ElMessage.error((err && (err as Error).message) || '模板下载失败')
	} finally {
		templateLoading.value = false
	}
}

/** 内部方法，非稳定 API：对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用） */
defineExpose({
	handleOpenDialog,
	handleDialogBeforeClose,
	handleFileChange,
	handleFileRemove,
	handleExceed,
	handleConfirm,
	parseFilenameFromHeaders,
	handleDownloadTemplate
})
</script>

<style scoped lang="scss">
.baseBatchImport {
	display: inline-flex;
	align-items: center;
}

.dialogContent {
	.extraContent {
		margin-bottom: 16px;
	}

	.fileSelect {
		display: flex;
		flex-direction: row;
		align-items: flex-start;
		margin-bottom: 8px;

		.label {
			width: 80px;
			min-width: 80px;
			color: var(--el-text-color-regular);
			font-size: 14px;
			line-height: 32px;
			margin-right: 8px;
			text-align: right;
		}
	}

	.uploadWrapper {
		flex: 1;
		min-width: 0;
		margin-top: 2px;

		.tipWrapper {
			width: 100%;
		}

		.templateDownload {
			margin-top: 8px;

			.el-button {
				font-size: 13px;
				padding: 0;
			}
		}

		.el-upload__tip {
			margin-top: 6px;
			font-size: 12px;
			color: var(--el-text-color-secondary);
			line-height: 18px;
		}

		:deep(.el-upload-list) {
			margin-top: 8px;
		}

		/* 已选文件条：圆角浅底 + 内容垂直居中 */
		:deep(.el-upload-list__item) {
			display: flex;
			align-items: center;
			height: 36px;
			padding: 0 10px;
			border-radius: 6px;
			background-color: var(--el-fill-color-light);

			&:hover {
				background-color: var(--el-fill-color);
			}
		}
	}
}
</style>
