<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-30 15:35:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/excel.vue
 * @Description  : Excel（xlsx / xls）预览（@js-preview/excel 渲染；exceljs 转写按 numFmt 格式化的显示文本，样式完整保留）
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
import { ElMessage } from 'element-plus'
import jsPreviewExcel from '@js-preview/excel'
import '@js-preview/excel/lib/index.css'
import ExcelJS from 'exceljs'
import SSF from 'ssf'
import * as XLSX from '@e965/xlsx'
import PreviewShell from './PreviewShell.vue'
import { runPreview, type JsPreviewer } from '../utils'

defineOptions({ name: 'ExcelPreview' })

const props = defineProps({
	/** Excel 文件地址（xlsx / xls） */
	url: {
		type: String,
		default: ''
	}
})

/** 转写后交给渲染器的 xlsx MIME 类型 */
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const loading = ref(false)
/** 渲染容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const excelRef = ref<HTMLElement | null>(null)
let excelPreviewer: JsPreviewer | null = null
/** 当前初始化任务序号：切换文件或卸载时递增，旧任务按序号丢弃 */
let initSeq = 0
/** 已创建但尚未释放的临时 blob 地址 */
let pendingBlobUrl = ''

/** 释放预览器：组件卸载时释放解析资源 */
const destroyPreviewer = (): void => {
	excelPreviewer?.destroy()
	excelPreviewer = null
}

/** 释放已创建的临时 blob 地址 */
const revokePendingBlobUrl = (): void => {
	if (!pendingBlobUrl) return
	URL.revokeObjectURL(pendingBlobUrl)
	pendingBlobUrl = ''
}

/**
 * 把带数字格式的单元格值替换为按 numFmt 计算出的显示文本。
 * @js-preview/excel 只渲染原始值（如 0.0094），不应用 numFmt（Excel 显示 0.94%），
 * 导致预览与 Excel 显示不一致。此处用 SSF 按单元格格式算出显示文本（Excel 同款口径），
 * 以 exceljs 转写回 xlsx —— exceljs 完整保留填充/字体/边框等样式，观感不丢失。
 * @param workbook exceljs 工作簿
 */
const applyNumberFormats = (workbook: ExcelJS.Workbook): void => {
	workbook.eachSheet((sheet) => {
		sheet.eachRow((row) => {
			row.eachCell((cell) => {
				const { type } = cell
				// 数值/日期：按单元格格式转显示文本
				if (type === ExcelJS.ValueType.Number || type === ExcelJS.ValueType.Date) {
					const numFmt = cell.numFmt
					// 无格式或 General：显示与原始值一致，无需转写
					if (!numFmt || numFmt === 'General') return
					cell.value = SSF.format(numFmt, cell.value as number | Date)
					return
				}
				if (type === ExcelJS.ValueType.Formula) {
					// 公式单元格一律以缓存结果转写为字符串：共享公式克隆的缓存结果可能是 0 等假值，
					// cell.value 的拷贝会丢失假值，改用公开的 cell.result 读取；全量转写避免共享公式组
					// 主格已转写、克隆残留导致写回时主从失配
					const result = cell.result
					if (typeof result === 'number' || result instanceof Date) {
						cell.value = SSF.format(cell.numFmt || 'General', result)
					}
				}
			})
		})
	})
}

/**
 * 拉取文件字节（blob: / http(s) / data: 地址均可 fetch）
 * @param url 文件地址
 */
const loadFileData = async (url: string): Promise<ArrayBuffer> => {
	const res = await fetch(url)
	if (!res.ok) throw new Error(`文件加载失败（${res.status}）`)
	return res.arrayBuffer()
}

/**
 * 是否 zip 结构的 xlsx：按文件魔数 PK（0x50 0x4B）判定，不依赖扩展名（存在 .xls 实为 xlsx 的文件）
 * @param data 文件字节
 */
const isZipXlsx = (data: ArrayBuffer): boolean => {
	const bytes = new Uint8Array(data, 0, Math.min(4, data.byteLength))
	return bytes[0] === 0x50 && bytes[1] === 0x4b
}

/**
 * Excel 预览：exceljs 解析（xls / xlsx 统一处理）并按 numFmt 转显示文本后，
 * 输出 xlsx 交给 @js-preview/excel 渲染
 * @param url 文件地址
 */
const init = async (url: string): Promise<void> => {
	if (!excelRef.value) return
	const seq = ++initSeq
	revokePendingBlobUrl()
	destroyPreviewer()
	loading.value = true
	const isCancelled = (): boolean => seq !== initSeq
	const previewer = jsPreviewExcel.init(excelRef.value) as JsPreviewer
	excelPreviewer = previewer
	try {
		const data = await loadFileData(url)
		if (isCancelled()) return
		// 真实 BIFF8 .xls（OLE 复合文档）exceljs 读不了，先经 SheetJS 转 xlsx（样式缺失与历史行为一致）；
		// zip 结构（含扩展名伪装成 .xls 的 xlsx）直接走 exceljs，样式完整保留
		const source = isZipXlsx(data)
			? data
			: XLSX.write(XLSX.read(data, { type: 'array' }), { type: 'array', bookType: 'xlsx' })
		const workbook = new ExcelJS.Workbook()
		await workbook.xlsx.load(source)
		if (isCancelled()) return
		applyNumberFormats(workbook)
		const output = await workbook.xlsx.writeBuffer()
		if (isCancelled()) return
		const blobUrl = URL.createObjectURL(new Blob([output], { type: XLSX_MIME }))
		pendingBlobUrl = blobUrl
		// preview 返回 Promise：失败有提示，成功/失败都复位 loading 并释放临时地址
		runPreview(previewer, blobUrl, {
			errorMessage: 'Excel 文件解析失败',
			isCancelled,
			onSettled: () => {
				if (pendingBlobUrl === blobUrl) pendingBlobUrl = ''
				URL.revokeObjectURL(blobUrl)
				if (!isCancelled()) loading.value = false
			}
		})
	} catch (error) {
		if (isCancelled()) return
		console.error('[BasePreview] Excel 文件解析失败', error)
		ElMessage.error('Excel 文件解析失败')
		loading.value = false
	}
}

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		// 容器渲染完成后才能初始化，需等一次 DOM 更新
		await nextTick()
		void init(newVal)
	},
	{
		immediate: true
	}
)

onBeforeUnmount(() => {
	initSeq += 1
	revokePendingBlobUrl()
	destroyPreviewer()
})
</script>

<style scoped lang="scss">
.previewContainer {
	width: 100%;
	height: 100%;
}
</style>
