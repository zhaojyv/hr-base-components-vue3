<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-30 17:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/excel.vue
 * @Description  : Excel（xlsx / xls）预览（@js-preview/excel 渲染；xls 先补写 BIFF8 样式，beforeTransformData 再按 numFmt 转写显示文本）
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
import type ExcelJS from 'exceljs'
import SSF from 'ssf'
import PreviewShell from './PreviewShell.vue'
import { enhanceXlsWorkbook, loadXlsWorkbook } from './xls-style'
import { getFileExtension, runPreview, type JsPreviewer } from '../utils'

defineOptions({ name: 'ExcelPreview' })

const props = defineProps({
	/** Excel 文件地址（xlsx / xls） */
	url: {
		type: String,
		default: ''
	},
	/** 文件名（含扩展名，用于判定是否按 xls 转换） */
	name: {
		type: String,
		default: ''
	}
})

/** ExcelJS.ValueType 数值：仅类型引用 exceljs，避免把整包重复打进预览 chunk（运行时复用 @js-preview/excel 内置实现） */
const CELL_TYPE_NUMBER = 2
const CELL_TYPE_DATE = 4
const CELL_TYPE_FORMULA = 6

const loading = ref(false)
/** 渲染容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const excelRef = ref<HTMLElement | null>(null)
let excelPreviewer: JsPreviewer | null = null
/** 当前初始化任务序号：切换文件或卸载时递增，旧任务按序号忽略回调 */
let initSeq = 0

/** 释放预览器：组件卸载时释放解析资源 */
const destroyPreviewer = (): void => {
	excelPreviewer?.destroy()
	excelPreviewer = null
}

/**
 * 把带数字格式的单元格值替换为按 numFmt 计算出的显示文本。
 * @js-preview/excel 通过 beforeTransformData 暴露 ExcelJS 工作簿，但渲染时只取原始值
 * （如 0.0094），不应用 numFmt（Excel 显示 0.94%）；此处用 SSF 按单元格格式算出显示文本
 * （Excel 同款口径）后原地转写，样式保持不变，同时避免手工二次解析与 xlsx 重写。
 * @param workbook exceljs 工作簿
 * @returns 转写后的工作簿（beforeTransformData 需返回该对象）
 */
const applyNumberFormats = (workbook: ExcelJS.Workbook): ExcelJS.Workbook => {
	workbook.eachSheet((sheet) => {
		sheet.eachRow((row) => {
			row.eachCell((cell) => {
				const { type } = cell
				// 数值/日期：按单元格格式转显示文本
				if (type === CELL_TYPE_NUMBER || type === CELL_TYPE_DATE) {
					const numFmt = cell.numFmt
					// 无格式或 General：显示与原始值一致，无需转写
					if (!numFmt || numFmt === 'General') return
					cell.value = SSF.format(numFmt, cell.value as number | Date)
					return
				}
				if (type === CELL_TYPE_FORMULA) {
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
	return workbook
}

/**
 * 构建预览参数：@js-preview/excel 运行时支持 xls 转换选项与 beforeTransformData 钩子，类型声明未覆盖。
 * xls 文件先补写 BIFF8 样式（填充/列宽/行高/数字格式文本），再统一转写 numFmt 显示文本。
 * @param url 文件地址
 * @param xls xls 样式解析结果（xlsx 文件为 null）
 */
const buildOptions = (
	url: string,
	xls: Awaited<ReturnType<typeof loadXlsWorkbook>>
): Parameters<typeof jsPreviewExcel.init>[1] =>
	({
		xls: getFileExtension(props.name || url) === 'xls',
		beforeTransformData: (workbook: ExcelJS.Workbook) => {
			if (xls) {
				try {
					enhanceXlsWorkbook(workbook, xls)
				} catch (error) {
					console.error('[BasePreview] xls 样式增强失败，已降级为无样式预览', error)
				}
			}
			return applyNumberFormats(workbook)
		}
	}) as unknown as Parameters<typeof jsPreviewExcel.init>[1]

/**
 * Excel 预览初始化
 * @param url 文件地址
 */
const init = async (url: string): Promise<void> => {
	if (!excelRef.value) return
	const seq = ++initSeq
	destroyPreviewer()
	loading.value = true
	// xls 先拉取并解析样式（fetch 期间保持 loading），失败按无样式渲染兜底
	const xls = getFileExtension(props.name || url) === 'xls' ? await loadXlsWorkbook(url) : null
	if (seq !== initSeq) return
	const previewer = jsPreviewExcel.init(excelRef.value, buildOptions(url, xls)) as JsPreviewer
	excelPreviewer = previewer
	// preview 返回 Promise：失败有提示，成功/失败都复位 loading，避免遮罩卡死或出现未捕获拒绝
	runPreview(previewer, url, {
		errorMessage: 'Excel 文件解析失败',
		isCancelled: () => seq !== initSeq,
		onSettled: () => {
			if (seq === initSeq) loading.value = false
		}
	})
}

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		// 容器渲染完成后才能初始化，需等一次 DOM 更新
		await nextTick()
		await init(newVal)
	},
	{
		immediate: true
	}
)

onBeforeUnmount(() => {
	initSeq += 1
	destroyPreviewer()
})
</script>

<style scoped lang="scss">
.previewContainer {
	width: 100%;
	height: 100%;
}
</style>
