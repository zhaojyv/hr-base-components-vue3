/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 14:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 14:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseBatchImport/utils.ts
 * @Description  : 批量导入纯逻辑（文件校验、模板文件名解析与兜底），供 index.vue 复用
 */

/** 导入明细行（成功行与失败行均会返回） */
export interface ImportDetailItem {
	/** 行号 */
	rowNum?: number
	/** 导入内容 */
	importContent?: string
	/** 是否成功 */
	success?: boolean
	/** 失败原因 */
	failReason?: string
}

/** 导入接口返回的统计结果 */
export interface ImportResultData {
	/** 总条数 */
	totalCount?: number
	/** 成功条数 */
	successCount?: number
	/** 失败条数 */
	failCount?: number
	/** 逐行明细 */
	detailList?: ImportDetailItem[]
}

/** 导入接口返回结构（后端约定 status=0 表示业务成功） */
export interface ImportResponse {
	status?: number
	message?: string
	data?: ImportResultData | null
}

/** 模板下载接口返回结构（axios 响应或直接返回 Blob） */
export interface TemplateFileResponse {
	data?: unknown
	headers?: Record<string, string>
}

/** 文件大小换算常量：1MB 的字节数 */
export const BYTES_PER_MB = 1024 * 1024
/** 文件大小限制默认值（MB） */
export const DEFAULT_LIMIT_SIZE = 10
/** 模板下载兜底文件名（响应头未携带有效文件名时使用） */
export const DEFAULT_TEMPLATE_FILENAME = '批量导入模板.xlsx'

/**
 * 解析生效的文件大小限制：非数字 / 非有限值 / <= 0 时回落默认值
 * @param limitSize 调用方传入的限制（MB）
 * @returns 以 MB 为单位的有效限制
 */
export function resolveLimitSize(limitSize?: number): number {
	const size = Number(limitSize)
	return Number.isFinite(size) && size > 0 ? size : DEFAULT_LIMIT_SIZE
}

/**
 * 判断文件是否超过大小限制
 * @param file 上传文件对象
 * @param limitSize 限制（MB），非法值回落默认值
 * @returns 是否超限
 */
export function isFileOversize(file: { size?: number }, limitSize?: number): boolean {
	return (file.size || 0) > resolveLimitSize(limitSize) * BYTES_PER_MB
}

/**
 * accept 声明中的扩展名规则（忽略 MIME 规则）
 * @param accept accept 属性字符串
 * @returns 小写扩展名数组（如 .xlsx）
 */
export function getAcceptExtensions(accept?: string): string[] {
	return (accept || '')
		.split(',')
		.map((rule) => rule.trim().toLowerCase())
		.filter((rule) => rule.startsWith('.'))
}

/**
 * 按 accept 声明校验文件类型（支持扩展名如 .xlsx、MIME 如 application/vnd.ms-excel、通配 MIME 如 image/*）
 * @param file 上传文件对象（取 name 与 type）
 * @param accept accept 属性字符串
 * @returns 是否命中白名单；accept 未声明时不做限制，始终返回 true
 */
export function isFileAccepted(file: { name?: string; type?: string }, accept?: string): boolean {
	const rules = (accept || '')
		.split(',')
		.map((rule) => rule.trim().toLowerCase())
		.filter(Boolean)
	if (!rules.length) return true
	const name = (file.name || '').toLowerCase()
	const type = (file.type || '').toLowerCase()
	return rules.some((rule) => {
		if (rule.startsWith('.')) return name.endsWith(rule)
		if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
		return type === rule
	})
}

/**
 * 过滤文件名中的路径分隔符与控制字符（换行等），避免下载时被浏览器改写或截断
 * @param name 原始文件名
 * @returns 处理后的文件名（可能为空串）
 */
export function sanitizeFilename(name?: string): string {
	if (!name) return ''
	// C0 控制字符（含 \r \n \t）与删除符、路径分隔符 / \ 一律去掉
	return name.replace(/[\u0000-\u001f\u007f/\\]/g, '').trim()
}

/**
 * 文件名扩展名是否与 accept 声明的扩展名一致
 * @param filename 文件名
 * @param accept accept 属性字符串
 * @returns 无扩展名或 accept 未声明扩展名时返回 true
 */
export function isFilenameAccepted(filename: string, accept?: string): boolean {
	const extensions = getAcceptExtensions(accept)
	if (!extensions.length) return true
	const match = /\.([^.]+)$/.exec(filename)
	// 没有扩展名时不做限制（后端可能直接返回无后缀文件名）
	if (!match) return true
	return extensions.includes(`.${match[1].toLowerCase()}`)
}

/**
 * 从响应头 Content-Disposition 中解析文件名
 * @param headers 响应头
 * @returns 解析出的文件名，未命中返回空串
 */
export function parseFilenameFromHeaders(headers?: Record<string, string>): string {
	const disposition = (headers && (headers['content-disposition'] || headers['Content-Disposition'])) || ''
	if (!disposition) return ''
	// filename*=UTF-8''xxx
	const utf8Match = /filename\*=(?:UTF-8'')?([^;\n]*)/i.exec(disposition)
	if (utf8Match && utf8Match[1]) {
		try {
			return decodeURIComponent(utf8Match[1].replace(/['"]/g, ''))
		} catch {
			return utf8Match[1].replace(/['"]/g, '')
		}
	}
	// filename="xxx" 或 filename=xxx
	const match = /filename=((['"]).*?\2|[^;\n]*)/i.exec(disposition)
	if (match && match[1]) {
		try {
			return decodeURIComponent(match[1].replace(/['"]/g, ''))
		} catch {
			return match[1].replace(/['"]/g, '')
		}
	}
	return ''
}

/** 模板文件名解析参数 */
export interface TemplateFilenameOptions {
	/** props 显式指定的文件名（优先级最高） */
	templateName?: string
	/** accept 声明：文件扩展名与之不符时回退默认文件名 */
	accept?: string
}

/**
 * 解析模板下载文件名：props 指定 > 响应头解析 > 默认文件名；
 * 过滤路径分隔与控制字符，扩展名与 accept 声明不符时回退默认文件名
 * @param headers 响应头
 * @param options 显式文件名与 accept 声明
 * @returns 可安全用于下载的文件名
 */
export function resolveTemplateFilename(
	headers?: Record<string, string>,
	options: TemplateFilenameOptions = {}
): string {
	const candidate = sanitizeFilename(options.templateName) || sanitizeFilename(parseFilenameFromHeaders(headers))
	if (!candidate) return DEFAULT_TEMPLATE_FILENAME
	// 扩展名与 accept 不符（如后端返回 .json 错误体被当作文件名）：回退默认文件名
	if (!isFilenameAccepted(candidate, options.accept)) return DEFAULT_TEMPLATE_FILENAME
	return candidate
}
