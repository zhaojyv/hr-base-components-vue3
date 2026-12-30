/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-30 17:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/xls-style.ts
 * @Description  : .xls 预览样式增强（SheetJS cellStyles 读 BIFF8 填充色/列宽/行高/数字格式，补写进 @js-preview/excel 转出的工作簿）
 *
 */
import type ExcelJS from 'exceljs'

/** SheetJS 读 BIFF8（cellStyles）得到的单元格样式（运行时形态，与官方 OOXML 类型声明不同） */
interface XlsCellStyle {
	patternType?: string
	fgColor?: { rgb?: string; theme?: number; tint?: number }
	bgColor?: { indexed?: number }
}
/** SheetJS 单元格（运行时形态） */
interface XlsCell {
	t?: string
	v?: unknown
	/** cellNF 开启时按数字格式算好的显示文本 */
	w?: string
	/** cellNF 开启时为格式字符串（如 0.00%） */
	z?: string
	s?: XlsCellStyle
}
/** SheetJS 工作表 */
interface XlsSheet {
	[key: string]: unknown
	'!merges'?: { s: { r: number; c: number }; e: { r: number; c: number } }[]
	'!cols'?: { width?: number; hidden?: boolean }[]
	'!rows'?: { hpt?: number; hpx?: number; hidden?: boolean }[]
}
/** SheetJS 工作簿 */
interface XlsWorkbook {
	SheetNames: string[]
	Sheets: Record<string, XlsSheet>
}

/** 最近一个 .xls 文件的解析缓存（同文件内嵌 + 全屏预览复用，避免重复 fetch 与解析） */
let cachedKey = ''
let cachedPromise: Promise<XlsWorkbook | null> | null = null

/** 清理 xls 解析缓存（预览关闭/卸载时调用，释放大型工作簿内存） */
export function clearXlsCache(): void {
	cachedKey = ''
	cachedPromise = null
}

/**
 * 拉取并解析 .xls 文件（cellStyles 恢复填充色、列宽、行高，cellNF 生成格式化文本）
 * @param url 文件地址（blob / http）
 * @returns 解析结果；失败返回 null（预览退回无样式渲染，不阻塞）
 */
export function loadXlsWorkbook(url: string): Promise<XlsWorkbook | null> {
	if (url === cachedKey && cachedPromise) return cachedPromise
	cachedKey = url
	const promise = (async (): Promise<XlsWorkbook | null> => {
		try {
			const res = await fetch(url)
			if (!res.ok) return null
			const buffer = await res.arrayBuffer()
			const XLSX = await import('@e965/xlsx')
			return XLSX.read(buffer, { type: 'array', cellStyles: true, cellNF: true }) as unknown as XlsWorkbook
		} catch (error) {
			console.error('[BasePreview] xls 样式解析失败，预览样式可能不完整', error)
			return null
		}
	})()
	cachedPromise = promise
	void promise.then((workbook) => {
		if (!workbook && cachedPromise === promise) clearXlsCache()
	})
	return promise
}

/**
 * 把 SheetJS 读出的 xls 样式补写进 @js-preview/excel 转出的工作簿。
 * 库内 SheetJS 转换不解析 BIFF8 样式（填充色/列宽/行高全丢、数值无格式文本），
 * 此处按同源二次解析结果补齐缺失项，不覆盖已有样式；合并单元格库内转换已保留，无需处理。
 * @param workbook @js-preview/excel 转出的 exceljs 工作簿
 * @param xls cellStyles 解析结果
 */
export function enhanceXlsWorkbook(workbook: ExcelJS.Workbook, xls: XlsWorkbook): void {
	// worksheets 数组索引与 SheetNames 对齐（eachSheet 回调的 worksheet.id 为 1-based，不可作索引）
	workbook.worksheets.forEach((sheet, sheetIndex) => {
		const src = xls.Sheets[xls.SheetNames[sheetIndex]]
		if (!src) return
		const cols = src['!cols']
		if (cols) {
			cols.forEach((col, index) => {
				if (!col) return
				const column = sheet.getColumn(index + 1)
				if (col.width != null) column.width = col.width
				if (col.hidden) column.hidden = true
			})
		}
		const rows = src['!rows']
		if (rows) {
			rows.forEach((rowInfo, index) => {
				if (!rowInfo) return
				const row = sheet.getRow(index + 1)
				if (rowInfo.hidden || rowInfo.hpx === 0) {
					row.hidden = true
				} else if (rowInfo.hpt) {
					row.height = rowInfo.hpt
				}
			})
		}
		for (const addr of Object.keys(src)) {
			if (addr[0] === '!') continue
			const cell = src[addr] as XlsCell
			if (!cell) continue
			const fillRgb = cell.s?.fgColor?.rgb
			const hasFormatText =
				(cell.t === 'n' || cell.t === 'd') && cell.w !== undefined && !!cell.z && cell.z !== 'General'
			if (!fillRgb && !hasFormatText) continue
			const target = sheet.getCell(addr)
			const hasFill = !!target.fill && 'fgColor' in target.fill
			if (fillRgb && !hasFill) {
				target.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${fillRgb}` } }
			}
			if (cell.z && cell.z !== 'General' && !target.numFmt) target.numFmt = cell.z
			if (hasFormatText) target.value = cell.w
		}
	})
}
