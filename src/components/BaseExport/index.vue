<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-05-16 15:52:20
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 11:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseExport/index.vue
 * @Description  : 自定义导出组件（Vue3 script setup）
 *
-->

<template>
	<el-button
		:type="type"
		plain
		:loading="loading"
		v-bind="$attrs"
		@click="handleExport"
		class="BaseExport"
	>
		{{ text }}
	</el-button>
</template>

<script setup lang="ts">
import { ref, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { isFunc } from '../../utils/is'
import dayjs from 'dayjs'

defineOptions({ name: 'BaseExport', inheritAttrs: false })

const props = defineProps({
	type: {
		type: String as PropType<'primary' | 'success' | 'warning' | 'info' | 'danger' | 'text' | 'default'>,
		default: 'primary'
	},
	text: {
		type: String,
		default: '导出'
	},
	api: {
		type: Function as PropType<(params?: Record<string, unknown>) => Promise<unknown>>,
		required: true
	},
	name: {
		type: String,
		required: true,
		default: ''
	},
	/** 下载文件的 MIME 类型；留空保持原有下载行为，由业务页按需指定。 */
	mimeType: {
		type: String,
		default: ''
	},
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 导出前置校验：入参为 params，返回 false 时中断导出且不进入 loading，提示由调用方负责 */
	beforeExport: {
		type: Function as PropType<((params: Record<string, unknown>) => boolean) | null>,
		default: null
	},
	callback: {
		type: Function,
		default: () => () => ({})
	},
	dataPath: {
		type: String,
		default: ''
	}
})

const loading = ref(false)

/** 可下载的数据形态（Blob 构造入参；避免在 ESLint 中出现仅类型存在的 DOM 类型名） */
type BlobLike = string | ArrayBuffer | Blob

/** JSON 探测大小阈值：错误提示通常很小，≥1MB 的 Blob 直接视为导出文件，避免全量 readAsText（与 utils/download.ts 策略一致） */
const JSON_PROBE_MAX_SIZE = 1024 * 1024

/** 判断响应是导出文件还是后端返回的错误 JSON */
function checkUploadFile(data: unknown): Promise<{ success: boolean; data?: unknown }> {
	return new Promise((resolve, reject) => {
		if (data instanceof Blob) {
			// 空文件视为无数据，避免下载 0 字节文件并误报成功（与 utils/download.ts 策略一致）
			if (data.size === 0) {
				resolve({ success: false, data: null })
				return
			}
			// 大文件跳过文本探测，直接按导出文件处理
			if (data.size >= JSON_PROBE_MAX_SIZE) {
				resolve({ success: true, data })
				return
			}
			const reader = new FileReader()
			reader.onload = (e) => {
				try {
					const responseText = String(e.target?.result ?? '')
					const jsonResponse = JSON.parse(responseText)
					const hasSuccessFlag = typeof jsonResponse.success === 'boolean'
					const hasStatusFlag = typeof jsonResponse.status === 'number'
					// 非业务响应结构，按正常文件处理
					if (!hasSuccessFlag && !hasStatusFlag) {
						resolve({ success: true, data })
						return
					}
					const isSuccess = hasSuccessFlag ? jsonResponse.success !== false : jsonResponse.status === 0
					resolve(isSuccess ? { success: true, data } : { success: false, data: jsonResponse })
				} catch {
					resolve({ success: true, data })
				}
			}
			reader.onerror = (error) => {
				reject(error)
			}
			reader.readAsText(data)
		} else {
			resolve({ success: false, data })
		}
	})
}

/** 触发浏览器下载 */
function downloadFile(data: BlobLike | null | undefined, filename: string): boolean {
	if (!data) {
		console.error('下载数据为空')
		return false
	}

	try {
		const blob = new Blob([data], { type: props.mimeType })
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		Object.assign(a, {
			href: url,
			download: filename,
			style: 'display: none'
		})
		document.body.appendChild(a)
		a.click()
		document.body.removeChild(a)
		// 立即释放可能导致部分浏览器下载中断，延迟到本次任务结束后再回收
		setTimeout(() => URL.revokeObjectURL(url), 0)
		return true
	} catch (error) {
		console.error('文件下载失败:', error)
		return false
	}
}

function handleExport(): void {
	if (loading.value) return
	if (!props.api) {
		ElMessage.warning('请传入导出接口')
		return
	}
	// 前置校验不通过直接拦截，避免进入 loading 或触发 catch 的「导出失败」提示
	if (props.beforeExport && !props.beforeExport(props.params)) return
	loading.value = true
	let request: Promise<unknown>
	try {
		request = props.api({ ...props.params })
	} catch (error) {
		// 接口同步抛错（非 Promise 拒绝）：复位加载态并提示，避免按钮一直 loading
		console.error('[BaseExport] 导出失败', error)
		ElMessage.error((error as { message?: string })?.message || '导出失败')
		loading.value = false
		return
	}
	request
		.then(async (res) => {
			const response = res as Record<string, unknown>
			const result = await checkUploadFile(props.dataPath ? response[props.dataPath] : res)
			if (result.success) {
				ElMessage.success('下载成功')
				downloadFile(result.data as BlobLike, props.name || `导出文件-${dayjs().format('YYYYMMDDHHmmss')}.xls`)
				props.callback && isFunc(props.callback) && props.callback()
			} else {
				const errorData = result.data as
					{ message?: string; msg?: string; data?: { message?: string } } | undefined
				ElMessage.error(errorData?.message || errorData?.msg || errorData?.data?.message || '下载失败')
			}
		})
		.catch((error: { message?: string }) => {
			ElMessage.error(error.message || '导出失败')
		})
		.finally(() => {
			loading.value = false
		})
}

/** 暴露给测试与特殊调用方（页面正常使用无需 ref 调用） */
defineExpose({ handleExport, downloadFile })
</script>
