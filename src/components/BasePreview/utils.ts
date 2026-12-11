/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/utils.ts
 * @Description  : BasePreview 工具方法（文件类型判定与运行环境判定）
 *
 */

/** 可在线预览的图片扩展名 */
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'jfif', 'bmp', 'dpg']

/**
 * 取文件扩展名（小写）
 * @param url 文件名或文件地址
 * @returns 扩展名；无扩展名返回空串
 */
export function getFileExtension(url: string): string {
	if (!url) return ''
	// 先剔除查询串与哈希，避免 ?v=1.2 之类被当成扩展名
	const path = url.split(/[?#]/)[0]
	const name = path.split('/').pop() || ''
	const dotIndex = name.lastIndexOf('.')
	return dotIndex > -1 ? name.slice(dotIndex + 1).toLowerCase() : ''
}

/**
 * 是否图片文件（入参可以是文件名、地址或裸扩展名）
 * @param value 文件名/地址/扩展名
 */
export function isImage(value: string): boolean {
	if (!value) return false
	const extension = /[./]/.test(value) ? getFileExtension(value) : value.toLowerCase()
	return IMAGE_EXTENSIONS.includes(extension)
}

/** 是否浏览器环境（SSR 下不执行预览逻辑） */
export const isClient = typeof window !== 'undefined'
